import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Save, Printer, Download, Search, ChevronLeft } from "lucide-react";
import { practicals } from "../data/practicals";
import type { Practical } from "../data/practicals";
import { blankReport, fieldLabel, readReport, reportFields, reportText, saveReport } from "../utils/practicalReports";

const control = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-2 focus:outline-blue-500";
const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700";
function Editor({ practical, onBack }: { practical: Practical; onBack: () => void }) {
  const [initial] = useState(() => {
    try { return { report: readReport(practical, localStorage), message: "" }; }
    catch { return { report: blankReport(practical), message: "Could not read the saved draft. Your original saved data has not been changed." }; }
  });
  const [report, setReport] = useState(initial.report);
  const [status, setStatus] = useState(initial.message);
  const [dirty,setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function back() {
    if (!dirty || window.confirm("Leave this report? Unsaved changes will be lost.")) onBack();
  }
  function save() {
    try { saveReport(practical, report, localStorage); setDirty(false); setStatus("Draft saved on this browser. Reopen this practical to continue."); }
    catch { setStatus("Could not save on this device. Download the text to keep your work."); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([reportText(practical, report)], {type:"text/plain;charset=utf-8"}));
    const a = document.createElement("a"); a.href=url; a.download=practical.id+"-report.txt"; a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  function print() {
    const win = window.open("", "_blank", "width=900,height=800");
    if (!win) { setStatus("Allow pop-ups to print or save as PDF."); return; }
    win.opener = null;
    win.document.title = practical.id + " Practical report";
    const css = win.document.createElement("style");
    css.textContent="@page{size:A4;margin:18mm}body{font:11pt system-ui,sans-serif;color:#172033;max-width:780px;margin:24px auto;padding:0 16px}h1{font-size:19pt}h2{font-size:12pt;margin-bottom:5px;break-after:avoid}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 14px;line-height:1.5}.meta{color:#475569;border-bottom:1px solid #cbd5e1;padding-bottom:12px}@media print{body{margin:0;padding:0}}";
    win.document.head.append(css);
    const append = (tag:string, value:string, className="") => { const node=win.document.createElement(tag); node.textContent=value; node.className=className; win.document.body.append(node); };
    append("h1",practical.title); append("p","Semester "+practical.semester+" · "+practical.paper+" · "+practical.paperTitle+"\nUniversity of Burdwan — Major Physics","meta");
    for (const field of reportFields) { append("h2",fieldLabel(field,practical)); append("p",report[field].trim() || "[Not completed]"); }
    win.focus(); win.print();
  }
  return <>
    <button className={button} onClick={back}><ChevronLeft size={17}/> Catalogue</button>
    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <p className="text-sm font-semibold text-blue-700">{practical.paper} · Semester {practical.semester}</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{practical.title}</h2>
      <p className="mt-2 text-sm text-slate-500">Editable report draft · Syllabus p. {practical.pages}</p>
      <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">Use your actual measured readings or computed outputs, and your instructor’s approved method. This is a blank report structure, not a verified experiment-specific guide.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {reportFields.map(field => <label key={field} className={"block text-sm font-medium text-slate-700 " + (["theory","procedure","observations","calculations"].includes(field) ? "sm:col-span-2" : "")}>
          {fieldLabel(field, practical)}
          <textarea aria-label={fieldLabel(field, practical)} rows={field==="observations"||field==="procedure" ? 5 : 3} className={control+" mt-1 resize-y"} value={report[field]} maxLength={24000} placeholder={field==="observations"?"Enter real readings / outputs and units…":"Add your notes…"} onChange={e=>{setReport(old=>({...old,[field]:e.target.value}));setDirty(true);setStatus("");}}/>
        </label>)}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button className={primary} onClick={save}><Save size={17}/> Save draft</button>
        <button className={button} onClick={print}><Printer size={17}/> Print / Save PDF</button>
        <button className={button} onClick={download}><Download size={17}/> Download text</button>
        <Link className={button} to="/tools/graph-plotter" target="_blank" rel="noopener noreferrer">Open graph plotter</Link>
      </div>
      <p role="status" className="mt-3 text-sm text-slate-600">{status || (dirty ? "Unsaved changes." : "Drafts are stored on this device, separately from My Records.")}</p>
    </div>
  </>;
}
export default function PracticalReports() {
  const [semester,setSemester]=useState("all");
  const [paper,setPaper]=useState("all");
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState<Practical|null>(null);
  const paperOptions = [...new Map(practicals.filter(p=>semester==="all"||String(p.semester)===semester).map(p=>[p.paper,p.paperTitle])).entries()];
  const visible = practicals.filter(p=>(semester==="all"||String(p.semester)===semester)&&(paper==="all"||p.paper===paper)&&[p.title,p.paper,p.paperTitle,p.kind].some(value=>value.toLowerCase().includes(query.trim().toLowerCase())));
  return <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
    <Link to="/tools" className="text-sm font-semibold text-blue-600 hover:underline">← Lab Tools</Link>
    <header className="my-5">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Practical Report Generator</h1>
      <p className="mt-2 text-slate-600">University of Burdwan · Major Physics · Semesters I–VI</p>
    </header>
    {selected ? <Editor key={selected.id} practical={selected} onBack={()=>setSelected(null)}/> : <>
      <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="text-sm font-medium text-slate-700">Semester<select aria-label="Semester" className={control+" mt-1"} value={semester} onChange={e=>{setSemester(e.target.value);setPaper("all");}}><option value="all">All semesters</option>{[1,2,3,4,5,6].map(n=><option value={n} key={n}>Semester {n}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Major paper<select aria-label="Major paper" className={control+" mt-1"} value={paper} onChange={e=>setPaper(e.target.value)}><option value="all">All papers</option>{paperOptions.map(([code,title])=><option key={code} value={code}>{code} · {title}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Search practicals<div className="relative mt-1"><Search className="absolute left-3 top-3 text-slate-400" size={17}/><input aria-label="Search practicals" className={control+" pl-9"} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. Newton’s rings"/></div></label>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-sm font-medium text-slate-600">{visible.length} of {practicals.length} practical entries</p><p className="text-xs text-slate-500">4 computational assignment groups counted as individual entries.</p></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(p=><button key={p.id} onClick={()=>setSelected(p)} className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-blue-400 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
          <FileText className="mt-1 shrink-0 text-blue-600" size={22}/><span className="min-w-0"><span className="block text-xs font-medium text-slate-500">Sem {p.semester} · {p.paper} · {p.kind}</span><span className="mt-1 block font-semibold leading-snug text-slate-900">{p.title}</span><span className="mt-2 block text-xs font-semibold text-blue-700">Open report →</span></span>
        </button>)}
      </div>
      {!visible.length && <p className="rounded-xl bg-white p-6 text-slate-600">No matching practicals. Try another filter.</p>}
      <p className="mt-6 text-xs leading-relaxed text-slate-500">Source: University of Burdwan CCFUP B.Sc. Physics syllabus, effective 2023–24, pages 9–73. Minor, SEC and multidisciplinary papers excluded. Experiment-specific calculators and verified theory will be added separately.</p>
    </>}
  </section>;
}
