import {useEffect,useRef,useState} from "react";
import {ChevronLeft,Download,Printer,Save,Plus,Trash2} from "lucide-react";
import type {Practical} from "../../data/practicals";
import {analyzeExperiment,buildExperimentReport,experimentTable,MAX_EXPERIMENT_ROWS,newExperimentDraft,readExperimentDraft,saveExperimentDraft} from "../../utils/experimentReports";
import type {Template} from "../../utils/experimentReports";
import {drawGraph} from "../../utils/drawGraph";
import {printPractical} from "../../utils/printPractical";
import {reportText} from "../../utils/practicalReports";

const control="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-blue-500";
const button="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40";
const primary="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700";
const panel="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6";
export default function ExperimentReport({practical,template:t,onBack,onManual}:{practical:Practical;template:Template;onBack:()=>void;onManual:()=>void}){
  const [initial]=useState(()=>{try{return {draft:readExperimentDraft(t,localStorage),message:""};}catch{return {draft:newExperimentDraft(t),message:"Unable to read the saved draft. Original data has not been changed."};}});
  const [draft,setDraft]=useState(initial.draft);
  const [status,setStatus]=useState(initial.message);
  const [dirty,setDirty]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const analysis=analyzeExperiment(t,draft),report=buildExperimentReport(t,draft,analysis),table=experimentTable(t,analysis);
  const ready=analysis.metrics.length>0&&!analysis.issue;
  useEffect(()=>{const a=analyzeExperiment(t,draft);if(a.graph&&canvas.current)drawGraph(canvas.current,a.graph.points,a.graph.title,a.graph.xLabel,a.graph.yLabel,a.graph.mode);},[t,draft]);
  useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
  function edit(){setDirty(true);setStatus("");}
  function leave(action:()=>void){if(!dirty||window.confirm("Leave this report? Unsaved changes will be lost."))action();}
  function save(){try{saveExperimentDraft(t,draft,localStorage);setDirty(false);setStatus("Automatic draft saved on this device.");}catch{setStatus("Could not save the draft. Export your report to keep a copy.");}}
  function textDownload(){const url=URL.createObjectURL(new Blob([reportText(practical,report)],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=t.id+"-report.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function graphDownload(){if(!canvas.current)return;const a=document.createElement("a");a.href=canvas.current.toDataURL("image/png");a.download=t.id+"-graph.png";a.click();}
  async function print(){try{await printPractical(practical,report,{...table,details:t.parameters.map((p,i)=>p.label+" = "+draft.parameters[i]).join("\n"),graph:analysis.graph?canvas.current?.toDataURL("image/png"):undefined,graphAlt:analysis.graph?.title});}catch(e){setStatus(e instanceof Error?e.message:"Unable to print.");}}
  return <>
    <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>leave(onBack)}><ChevronLeft size={17}/>Catalogue</button><button className={button} onClick={()=>leave(onManual)}>Open manual draft</button></div>
    <header className="my-5"><p className="text-sm font-semibold text-blue-700">{practical.paper} · Semester {practical.semester}</p><h2 className="mt-1 text-2xl font-bold text-slate-900">{t.title}</h2><p className="mt-2 text-sm text-slate-600">{t.algorithm?"Enter test input values to calculate outputs.":"Use your recorded readings. No measurements are prefilled."}</p></header>
    <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{t.assumption}</p>
    {t.parameters.length>0&&<section className={panel+" mb-5"}><h3 className="font-semibold">{t.algorithm?"Parameters":"Experiment constants"}</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{t.parameters.map((p,i)=><label key={p.label} className="text-sm font-medium">{p.label}<input className={control+" mt-1"} aria-label={p.label} inputMode="decimal" maxLength={60} value={draft.parameters[i]} onChange={e=>{setDraft(old=>({...old,parameters:old.parameters.map((v,j)=>j===i?e.target.value:v)}));edit();}}/></label>)}</div></section>}
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className={panel}><h3 className="text-lg font-semibold">{t.algorithm?"Test inputs":"Observations"}</h3><p className="mt-1 text-sm text-slate-500">{t.algorithm?"Enter your own test values in each row.":"Enter each measurement in the displayed unit. Use decimal degrees for angles."}</p>
        <div className="relative mt-4 overflow-x-auto"><table className="w-full table-fixed text-sm" style={{minWidth:Math.max(270,t.columns.length*100+40)}}><thead><tr>{t.columns.map(c=><th key={c.label} className="px-1 pb-2 text-left text-xs text-slate-600">{c.label}</th>)}<th className="w-10" aria-label="Remove"/></tr></thead>
          <tbody>{draft.rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j} className="px-1 py-1"><input aria-label={t.columns[j].label+" row "+(i+1)} className={control} value={v} inputMode="decimal" maxLength={60} onChange={e=>{setDraft(old=>({...old,rows:old.rows.map((r,k)=>k===i?r.map((x,l)=>l===j?e.target.value:x):r)}));edit();}}/></td>)}<td><button aria-label={"Remove row "+(i+1)} className="rounded p-2 text-slate-500 hover:bg-red-50 disabled:opacity-30" disabled={draft.rows.length===1} onClick={()=>{setDraft(old=>({...old,rows:old.rows.filter((_,j)=>j!==i)}));edit();}}><Trash2 size={16}/></button></td></tr>)}</tbody>
        </table></div>
        <button className={button+" mt-3"} disabled={draft.rows.length>=MAX_EXPERIMENT_ROWS} onClick={()=>{setDraft(old=>({...old,rows:[...old.rows,t.columns.map(()=>"")]}));edit();}}><Plus size={16}/> {t.algorithm?"Add input":"Add reading"}</button>
        {analysis.errors.length>0&&<ul className="mt-3 space-y-1 text-sm text-red-700" role="alert">{analysis.errors.map((e,i)=><li key={i}>{e}</li>)}</ul>}
        <label className="mt-5 block text-sm font-medium">{t.algorithm?"Implementation notes":"Supervised lab notes"}<textarea aria-label={t.algorithm?"Implementation notes":"Supervised lab notes"} className={control+" mt-1 resize-y"} value={draft.notes} rows={4} maxLength={24000} onChange={e=>{setDraft(old=>({...old,notes:e.target.value}));edit();}} placeholder={t.algorithm?"Add your own program or verification notes.":"Add your actual method and notes."}/></label>
      </section>
      <section className={panel}><h3 className="text-lg font-semibold">Calculated result</h3>
        {ready?<><div className="mt-3 grid grid-cols-2 gap-3">{analysis.metrics.map(([label,v])=><div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words text-lg font-semibold tabular-nums">{v}</p></div>)}</div><p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-700">{analysis.calculation}</p></>:<p className="mt-3 text-sm text-slate-600">{analysis.issue}</p>}
        {analysis.graph&&<><canvas ref={canvas} width={1600} height={1000} className="mt-4 h-auto w-full rounded-lg border border-slate-200" role="img" aria-label={analysis.graph.title}/><button className={button+" mt-3"} onClick={graphDownload}><Download size={16}/> Download graph PNG</button></>}
      </section>
    </div>
    <section className={panel+" mt-5"}><h3 className="text-lg font-semibold">{t.algorithm?"Report input/output table":"Report observation table"}</h3><div className="relative mt-3 overflow-x-auto"><table className="w-full border-collapse text-sm" style={{minWidth:Math.max(280,table.headers.length*100)}}><thead><tr>{table.headers.map(h=><th key={h} className="border border-slate-200 bg-slate-50 p-2 text-left">{h}</th>)}</tr></thead><tbody>{table.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j} className="border border-slate-200 p-2 tabular-nums">{v}</td>)}</tr>)}</tbody></table></div>{!table.rows.length&&<p className="mt-2 text-sm text-slate-500">{t.algorithm?"No complete valid inputs yet.":"No complete valid readings yet."}</p>}</section>
    <details open className={panel+" mt-5"}><summary className="cursor-pointer text-lg font-semibold">Generated report content</summary><div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">{(["aim","apparatus","theory","formula","procedure","precautions"] as const).map(field=><div key={field}><h4 className="mb-1 font-semibold capitalize text-slate-900">{field}</h4><p className="whitespace-pre-wrap break-words">{report[field]}</p></div>)}</div></details>
    <div className="mt-5 flex flex-wrap gap-2"><button className={primary} onClick={save}><Save size={17}/>Save draft</button><button className={button} disabled={!ready} onClick={()=>void print()}><Printer size={17}/>Print / Save PDF</button><button className={button} onClick={textDownload}><Download size={17}/>Download report text</button></div><p role="status" className="mt-3 text-sm text-slate-600">{status||(dirty?"Unsaved changes.":"Automatic drafts are stored separately from manual drafts and My Records.")}</p>
  </>;
}
