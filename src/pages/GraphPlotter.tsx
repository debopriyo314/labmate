import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { readRecords } from "../utils/records";
import type { GraphSnapshot } from "../utils/records";
import { useRecordSaver } from "../utils/useRecordSaver";
import RecordStatus from "../components/tools/RecordStatus";
import { emptyReading, fields, formatNumber, linearFit, parsePasted, parseReadings } from "../utils/graph";
import type { InputReading } from "../utils/graph";
import { drawGraph } from "../utils/drawGraph";

const inputClass = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
const buttonClass = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50";
const primaryClass = "rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
const blankRows = () => Array.from({ length: 5 }, emptyReading);
const example = [
  { x: "0.1", y: "1.03", dx: "0.005", dy: "0.04" },
  { x: "0.2", y: "1.98", dx: "0.005", dy: "0.04" },
  { x: "0.3", y: "3.04", dx: "0.005", dy: "0.04" },
  { x: "0.4", y: "4.01", dx: "0.005", dy: "0.04" },
  { x: "0.5", y: "4.96", dx: "0.005", dy: "0.04" },
];

export default function GraphPlotter() {
  const location = useLocation();
  const [restored] = useState(() => {
    const id = new URLSearchParams(location.search).get("record");
    if (!id) return { graph: null, error: "" };
    try {
      const record = readRecords().find(record => record.id === id && record.kind === "graph");
      if (record?.kind === "graph") return { graph: record.graph, error: "" };
    } catch { /* Keep the original data untouched. */ }
    return { graph: null, error: "The saved graph could not be loaded on this device." };
  });
  const records = useRecordSaver();
  const [rows, setRows] = useState<InputReading[]>(() => restored.graph?.rows ?? blankRows());
  const [title, setTitle] = useState(restored.graph?.title ?? "Experimental graph");
  const [xLabel, setXLabel] = useState(restored.graph?.xLabel ?? "X");
  const [yLabel, setYLabel] = useState(restored.graph?.yLabel ?? "Y");
  const [mode, setMode] = useState<GraphSnapshot["mode"]>(restored.graph?.mode ?? "fit");
  const [paste, setPaste] = useState("");
  const [message, setMessage] = useState("");
  const [isExample, setIsExample] = useState(restored.graph?.isExample ?? false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { points, invalid } = parseReadings(rows);
  const valid = points.length > 0 && invalid.length === 0;
  const fit = valid && mode === "fit" ? linearFit(points) : null;

  useEffect(() => {
    if (canvas.current) {
      const data = parseReadings(rows);
      drawGraph(canvas.current, data.invalid.length ? [] : data.points, title, xLabel, yLabel, mode);
    }
  }, [rows, title, xLabel, yLabel, mode]);

  function importData() {
    try {
      const imported = parsePasted(paste);
      if (rows.some(row => fields.some(field => row[field].trim())) && !window.confirm("Replace the current observations with the pasted data?")) return;
      records.clearStatus(); setRows(imported); setPaste(""); setMessage("Imported " + imported.length + " observations."); setIsExample(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to import data.");
    }
  }
  function changeRow(i: number, field: keyof InputReading, value: string) {
    records.clearStatus();
    setRows(previous => previous.map((row, index) => index === i ? { ...row, [field]: value } : row));
    setMessage("");
  }
  function loadExample() {
    if (rows.some(row => fields.some(field => row[field].trim())) && !window.confirm("Replace the current observations with sample data?")) return;
    records.clearStatus();
    setRows(example.map(row => ({ ...row }))); setTitle("Ohm's law — sample data");
    setXLabel("Current I (A)"); setYLabel("Voltage V (V)"); setMode("fit"); setIsExample(true); setMessage("");
  }
  function reset() {
    if (rows.some(row => fields.some(field => row[field].trim())) && !window.confirm("Clear the current observations and graph?")) return;
    records.clearStatus();
    setRows(blankRows()); setTitle("Experimental graph"); setXLabel("X"); setYLabel("Y"); setMode("fit");
    setMessage(""); setPaste(""); setIsExample(false);
  }
  function saveGraph() {
    if (!valid) return;
    const result = fit ? `Slope: ${formatNumber(fit.slope)} · R²: ${fit.r2 === null ? "undefined" : formatNumber(fit.r2)}` : `${points.length} observations`;
    records.save({ kind: "graph", tool: "graph-plotter", title: title.trim() || "Experimental graph", detail: `${yLabel || "Y"} vs ${xLabel || "X"} · ${points.length} observations · ${mode}` + (fit ? ` · Intercept: ${formatNumber(fit.intercept)}` : ""), result, graph: { rows, title, xLabel, yLabel, mode, isExample } });
  }
  function download() {
    if (!canvas.current || !valid) return;
    const anchor = document.createElement("a");
    anchor.href = canvas.current.toDataURL("image/png");
    anchor.download = "labmate-graph.png"; anchor.click();
  }
  function printGraph() {
    if (!canvas.current || !valid) return;
    const win = window.open("", "_blank", "width=1000,height=800");
    if (!win) { setMessage("Allow pop-ups to print or save the graph as PDF."); return; }
    win.opener = null;
    win.document.title = "LabMate graph";
    const style = win.document.createElement("style");
    style.textContent = "body{margin:16px;font:16px system-ui;color:#0f172a}img{width:100%;height:auto;display:block}p{margin:10px 0;text-align:center}@page{size:landscape;margin:12mm}";
    win.document.head.append(style);
    const img = win.document.createElement("img");
    img.alt = "Experimental graph";
    if (fit) {
      const info = win.document.createElement("p");
      info.textContent = "Slope = " + formatNumber(fit.slope) + "  |  Intercept = " + formatNumber(fit.intercept) + "  |  R² = " + (fit.r2 === null ? "undefined" : formatNumber(fit.r2));
      win.document.body.append(info);
    }
    img.onload = () => { win.focus(); win.print(); };
    win.document.body.prepend(img);
    img.src = canvas.current.toDataURL("image/png");
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <Link to="/tools" className="text-sm font-semibold text-blue-600 hover:underline">← Lab Tools</Link>
      <header className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Automatic Graph Plotter</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Plot your experimental observations, calculate a linear fit and export a lab-ready graph.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} onClick={loadExample}>Load sample</button>
          <button className={buttonClass} onClick={reset}>Reset</button>
        </div>
      </header>
      {restored.error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{restored.error}</p>}
      {isExample && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Sample data for demonstration only. Replace it with your measured readings before reporting an experiment.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-semibold text-slate-900">Observations</h2>
            <p className="mt-1 text-sm text-slate-500">Enter X and Y. Uncertainties (±X and ±Y) are optional, in the same units as the readings. Scientific notation is accepted.</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[300px] table-fixed border-collapse text-sm">
                <thead className="text-left text-slate-600">
                  <tr><th scope="col" className="w-7">#</th>{["X", "Y", "±X", "±Y"].map(name => <th scope="col" key={name} className="px-1 pb-2">{name}</th>)}<th scope="col" className="w-9"><span className="sr-only">Remove</span></th></tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className={invalid.includes(i + 1) ? "bg-red-50" : ""}>
                      <td className="text-xs text-slate-500">{i + 1}</td>
                      {fields.map(field => <td key={field} className="px-0.5 py-1"><input type="text" aria-label={"Row " + (i + 1) + " " + field} className={inputClass + " !px-1.5"} value={row[field]} onChange={e => changeRow(i, field, e.target.value)} placeholder={field.startsWith("d") ? "—" : "0"} /></td>)}
                      <td><button type="button" className="w-full rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-30" disabled={rows.length === 1} onClick={() => { records.clearStatus(); setRows(previous => previous.filter((_, index) => i !== index)); }} aria-label={"Remove row " + (i + 1)}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className={buttonClass + " mt-3"} disabled={rows.length >= 500} onClick={() => { records.clearStatus(); setRows(previous => [...previous, emptyReading()]); }}>+ Add row</button>
            {invalid.length > 0 && <p role="alert" className="mt-3 text-sm text-red-700">Check row(s) {invalid.join(", ")}. X and Y must both be numbers; uncertainty must be nonnegative. Supported magnitudes: 10⁻¹⁰⁰ to 10¹⁰⁰, or zero.</p>}
            <details className="mt-4 border-t border-slate-200 pt-4">
              <summary className="cursor-pointer font-medium text-blue-700">Paste readings from Excel or CSV</summary>
              <p className="my-2 text-xs text-slate-500">One reading per line, without a header: x, y, optional ±x, optional ±y.</p>
              <textarea rows={4} className={inputClass + " font-mono text-sm"} value={paste} onChange={e => setPaste(e.target.value)} placeholder={"1,2.1\n2,4.0\n3,6.1"} aria-label="Paste data" />
              <button className={buttonClass + " mt-2"} onClick={importData} disabled={!paste.trim()}>Import readings</button>
            </details>
            {message && <p role="status" className="mt-3 text-sm text-slate-700">{message}</p>}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">Graph settings</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Graph title<input className={inputClass + " mt-1"} value={title} maxLength={100} onChange={e => { setTitle(e.target.value); records.clearStatus(); }} /></label>
              <label className="block text-sm font-medium text-slate-700">X-axis (with unit)<input className={inputClass + " mt-1"} value={xLabel} maxLength={60} onChange={e => { setXLabel(e.target.value); records.clearStatus(); }} /></label>
              <label className="block text-sm font-medium text-slate-700">Y-axis (with unit)<input className={inputClass + " mt-1"} value={yLabel} maxLength={60} onChange={e => { setYLabel(e.target.value); records.clearStatus(); }} /></label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Plot type<select className={inputClass + " mt-1"} value={mode} onChange={e => { setMode(e.target.value as GraphSnapshot["mode"]); records.clearStatus(); }}><option value="fit">Scatter + linear best fit</option><option value="scatter">Scatter only</option><option value="connect">Connect points in input order</option></select></label>
            </div>
          </section>
        </div>
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">Graph preview</h2>
              <span className="text-sm text-slate-500">{invalid.length ? "Invalid observations" : points.length + " observations"}</span>
            </div>
            <div className="overflow-x-auto"><canvas ref={canvas} width={1600} height={1000} className="h-auto w-full rounded-lg border border-slate-200" role="img" aria-label={title + "; " + yLabel + " versus " + xLabel + "; " + (invalid.length ? "invalid observations" : points.length + " observations")} /></div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={primaryClass} onClick={saveGraph} disabled={!valid}>Save to My Records</button>
              <button className={buttonClass} onClick={download} disabled={!valid}>Download PNG</button>
              <button className={buttonClass} onClick={printGraph} disabled={!valid}>Print / Save PDF</button>
            </div>
            <RecordStatus status={records.status}/>
          </section>
          {mode === "fit" && <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-live="polite">
            <h2 className="text-lg font-semibold text-slate-900">Linear regression</h2>
            {fit ? <>
              <p className="my-3 rounded-lg bg-blue-50 p-3 text-center font-mono text-blue-900 break-words">y = {formatNumber(fit.slope)}x {fit.intercept < 0 ? "−" : "+"} {formatNumber(Math.abs(fit.intercept))}</p>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[["Slope (m)", formatNumber(fit.slope)], ["Y-intercept (c)", formatNumber(fit.intercept)], ["R²", fit.r2 === null ? "Undefined" : formatNumber(fit.r2)]].map(([label, value]) => <div key={label} className="min-w-0 rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-600">{label}</dt><dd className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900">{value}</dd></div>)}
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">Ordinary unweighted least squares. Error bars are displayed but not used as fit weights. A high R² alone does not establish experimental accuracy. Slope units are Y units divided by X units.</p>
            </> : <p className="mt-2 text-sm text-slate-500">Enter at least two valid observations with different X values to calculate the slope and intercept.</p>}
          </section>}
        </div>
      </div>
    </section>
  );
}
