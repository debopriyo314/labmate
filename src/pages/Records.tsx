import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Archive, ChartLine, Calculator, Download, Upload, Search, Trash2, Pencil, ArrowUpRight } from "lucide-react";
import { clearRecords, deleteRecord, exportRecords, importRecords, readRecords, renameRecord, toolNames, MAX_RECORDS, STORAGE_KEY } from "../utils/records";
import type { LabRecord } from "../utils/records";

const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
function initial() {
  try { return { records: readRecords(), message: "", error: false }; }
  catch (error) { return { records: [] as LabRecord[], message: error instanceof Error ? error.message : "Unable to read records.", error: true }; }
}
function downloadJson(records: LabRecord[]) {
  const url = URL.createObjectURL(new Blob([exportRecords(records)], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = "labmate-records.json"; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Records() {
  const [state, setState] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) setState(initial());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const { records, message, error } = state;
  const visible = records.filter(record => (filter === "all" || record.kind === filter) &&
    [record.title, toolNames[record.tool], record.detail, record.result].some(value => value.toLowerCase().includes(query.trim().toLowerCase())));
  const graphs = records.filter(record => record.kind === "graph").length;

  function mutate(action: () => LabRecord[], success: string) {
    try { setState({ records: action(), message: success, error: false }); }
    catch (err) { setState(previous => ({ ...previous, error: true, message: err instanceof Error ? err.message : "Something went wrong." })); }
  }
  async function upload(selected: File | undefined) {
    if (!selected) return;
    try {
      if (selected.size > 5 * 1024 * 1024) throw new Error("Choose a LabMate backup smaller than 5 MB.");
      const result = importRecords(await selected.text());
      setState({ records: result.records, message: "Imported " + result.added + " records; skipped " + result.skipped + " existing IDs.", error: false });
    } catch (err) { setState(previous => ({ ...previous, error: true, message: err instanceof Error ? err.message : "Unable to import records." })); }
    finally { if (file.current) file.current.value = ""; }
  }
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">My Records</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Review calculations and reopen saved experimental graphs. Records stay on this browser and device.</p>
        </div>
        <Link to="/tools" className={primary}>Open lab tools <ArrowUpRight size={17}/></Link>
      </header>
      <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
        {[["Total records", records.length], ["Calculations", records.length - graphs], ["Saved graphs", graphs]].map(([label, count]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5"><p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{count}</p></div>)}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex w-full max-w-sm items-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 focus-within:ring-2 focus-within:ring-blue-200">
            <Search size={18} className="shrink-0 text-slate-500" aria-hidden="true"/><span className="sr-only">Search records</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} className="w-full min-w-0 text-sm outline-none" placeholder="Search records..."/>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => downloadJson(records)} disabled={!records.length}><Download size={16}/>Export backup</button>
            <button className={button} onClick={() => file.current?.click()}><Upload size={16}/>Import backup</button>
            <input type="file" ref={file} accept=".json,application/json" className="sr-only" aria-label="Import LabMate backup" onChange={e => void upload(e.target.files?.[0])}/>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter records">
          {[["all", "All records"], ["calculation", "Calculations"], ["graph", "Graphs"]].map(([value, label]) => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)} className={"rounded-full border px-4 py-2 text-sm font-medium " + (filter === value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:bg-slate-50")}>{label}</button>)}
        </div>
        {message && <p role={error ? "alert" : "status"} className={"mt-4 rounded-lg p-3 text-sm " + (error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700")}>{message}</p>}
        <div className="mt-4 divide-y divide-slate-100">
          {visible.map(record => (
            <article key={record.id} className="py-4">
              <div className="flex items-start gap-3">
                <div className={"mt-0.5 shrink-0 rounded-xl p-2.5 " + (record.kind === "graph" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600")}>{record.kind === "graph" ? <ChartLine size={22}/> : <Calculator size={22}/>}</div>
                <div className="min-w-0 flex-1">
                  {editing === record.id ? <form className="flex flex-wrap items-center gap-2" onSubmit={e => { e.preventDefault(); mutate(() => renameRecord(record.id, title), "Record renamed."); setEditing(null); }}>
                    <input aria-label="Record name" maxLength={100} value={title} onChange={e => setTitle(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-blue-500" required autoFocus/>
                    <button className={primary} disabled={!title.trim()}>Save name</button><button type="button" className={button} onClick={() => setEditing(null)}>Cancel</button>
                  </form> : <h2 className="break-words text-base font-semibold text-slate-900">{record.title}</h2>}
                  <p className="mt-1 text-xs text-slate-500">{toolNames[record.tool]} · {new Date(record.createdAt).toLocaleString()}</p>
                  <p className="mt-2 break-words text-lg font-semibold text-blue-700">{record.result}</p>
                  {record.kind === "graph" && record.graph.isExample && <p className="mt-1 text-xs font-semibold text-amber-700">Sample data — demonstration only</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className={button} aria-expanded={expanded === record.id} onClick={() => setExpanded(previous => previous === record.id ? null : record.id)}>{expanded === record.id ? "Hide details" : "View details"}</button>
                    {record.kind === "graph" ? <Link className={button} to={"/tools/graph-plotter?record=" + encodeURIComponent(record.id)}>Reopen graph <ArrowUpRight size={15}/></Link> : <Link className={button} to={"/tools/" + record.tool}>Open calculator <ArrowUpRight size={15}/></Link>}
                    <button className={button} onClick={() => { setEditing(record.id); setTitle(record.title); }}><Pencil size={15}/>Rename</button>
                    <button className={button + " !text-red-700"} onClick={() => { if (window.confirm("Delete this saved record?")) mutate(() => deleteRecord(record.id), "Record deleted."); }}><Trash2 size={15}/>Delete</button>
                  </div>
                  {expanded === record.id && <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
                    <p className="whitespace-pre-wrap break-words">{record.detail}</p>
                    {record.kind === "graph" && <p className="mt-2 text-slate-500">Reopen the graph to see and edit every original observation and uncertainty.</p>}
                  </div>}
                </div>
              </div>
            </article>
          ))}
        </div>
        {!visible.length && <div className="py-10 text-center"><Archive size={40} aria-hidden="true" className="mx-auto mb-3 text-slate-400"/><h2 className="font-semibold text-slate-900">{records.length ? "No matching records" : "No saved records yet"}</h2><p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{records.length ? "Try a different search or filter." : "Calculate a result to save it automatically, or use Save to My Records in the Graph Plotter and Unit Converter."}</p>{!records.length && <Link to="/tools" className={primary + " mt-4"}>Explore lab tools</Link>}</div>}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <p>Local storage · {records.length}/{MAX_RECORDS} records. Export a backup before clearing browser data or changing devices.</p>
        <button className={button + " !text-red-700"} disabled={!records.length} onClick={() => { if (window.confirm("Delete all saved LabMate records? This cannot be undone.")) mutate(() => clearRecords(), "All records deleted."); }}><Trash2 size={16}/>Clear all records</button>
      </div>
    </section>
  );
}
