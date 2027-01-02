import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Download, Printer, Save, Plus, Trash2 } from "lucide-react";
import type { Practical } from "../../data/practicals";
import { drawGraph } from "../../utils/drawGraph";
import { reportText } from "../../utils/practicalReports";
import { printPractical } from "../../utils/printPractical";
import { analyzePlanck, buildPlanckReport, emptyPlanckRow, frequencyFromWavelength, FREQUENCY_SCALE, MAX_PLANCK_ROWS, newPlanckDraft, planckTable, planckTableHeaders, readPlanckDraft, savePlanckDraft, scientific } from "../../utils/planck";
import type { PlanckRow } from "../../utils/planck";

const control="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:outline-2 focus:outline-blue-500";
const button="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40";
const primary="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40";
const panel="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6";

export default function PlanckReport({practical,onBack,onManual}:{practical:Practical;onBack:()=>void;onManual:()=>void}){
  const [initial]=useState(()=>{try{return {draft:readPlanckDraft(localStorage),message:""};}catch{return {draft:newPlanckDraft(),message:"Unable to read your saved automatic draft. It has not been changed."};}});
  const [draft,setDraft]=useState(initial.draft);
  const [status,setStatus]=useState(initial.message);
  const [dirty,setDirty]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const analysis=analyzePlanck(draft.rows);
  const report=buildPlanckReport(draft,analysis);
  const {fit,h,slope,percentError}=analysis;
  useEffect(()=>{
    const a=analyzePlanck(draft.rows);
    if(canvas.current)drawGraph(canvas.current,a.points,"Photoelectric effect","Frequency ν (10¹⁴ Hz)","Stopping potential V₀ (V)",a.complete?"fit":"scatter");
  },[draft.rows]);
  useEffect(()=>{
    if(!dirty)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};
    window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  function change(index:number,field:keyof PlanckRow,value:string){
    setDraft(old=>({...old,rows:old.rows.map((row,i)=>i===index?{...row,[field]:value}:row)}));setDirty(true);setStatus("");
  }
  function leave(action:()=>void){if(!dirty||window.confirm("Leave this report? Unsaved changes will be lost."))action();}
  function save(){try{savePlanckDraft(draft,localStorage);setDirty(false);setStatus("Automatic draft saved on this device.");}catch{setStatus("Could not save the draft. Download your report to keep a copy.");}}
  function downloadText(){const url=URL.createObjectURL(new Blob([reportText(practical,report)],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=practical.id+"-report.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function downloadGraph(){if(!canvas.current)return;const a=document.createElement("a");a.href=canvas.current.toDataURL("image/png");a.download="planck-stopping-potential.png";a.click();}
  async function print(){try{await printPractical(practical,report,{headers:planckTableHeaders,rows:planckTable(analysis),graph:analysis.points.length?canvas.current?.toDataURL("image/png"):undefined});}catch(e){setStatus(e instanceof Error?e.message:"Unable to print.");}}
  return <>
    <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>leave(onBack)}><ChevronLeft size={17}/> Catalogue</button><button className={button} onClick={()=>leave(onManual)}>Open manual draft</button></div>
    <header className="my-5"><p className="text-sm font-semibold text-blue-700">{practical.paper} · Semester {practical.semester}</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Planck’s constant — photoelectric method</h2><p className="mt-2 text-sm text-slate-600">Enter the wavelength and measured photocell stopping-potential magnitude for at least four distinct LED colours. No readings are prefilled.</p></header>
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>Important:</strong> V₀ is the photocell stopping potential, not the forward voltage across an LED.</div>
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className={panel}>
        <h3 className="text-lg font-semibold">Observation table</h3><p className="mt-1 text-sm text-slate-500">Frequency is calculated automatically from λ. Scientific notation is supported. Swipe the table horizontally on small screens.</p>
        <div className="relative mt-4 overflow-x-auto"><table className="w-full min-w-[420px] table-fixed text-left text-sm">
          <thead className="text-xs text-slate-600"><tr><th className="w-[24%] pb-2">LED colour</th><th className="w-[22%] pb-2">λ (nm)</th><th className="w-[20%] pb-2">V₀ (V)</th><th className="w-[24%] pb-2">ν (10¹⁴ Hz)</th><th aria-label="Remove" className="w-[10%]"></th></tr></thead>
          <tbody>{draft.rows.map((row,i)=>{
            const hz=frequencyFromWavelength(row.wavelength);const frequency=hz===null?null:hz/FREQUENCY_SCALE;
            return <tr key={i}>
              <td className="py-1 pr-1"><input className={control} aria-label={"Colour "+(i+1)} value={row.colour} maxLength={60} onChange={e=>change(i,"colour",e.target.value)}/></td>
              <td className="py-1 pr-1"><input className={control} aria-label={"Wavelength "+(i+1)} inputMode="decimal" value={row.wavelength} maxLength={60} placeholder="nm" onChange={e=>change(i,"wavelength",e.target.value)}/></td>
              <td className="py-1 pr-1"><input className={control} aria-label={"Stopping potential "+(i+1)} inputMode="decimal" value={row.voltage} maxLength={60} placeholder="V" onChange={e=>change(i,"voltage",e.target.value)}/></td>
              <td className="px-1 tabular-nums text-slate-700">{frequency===null?"—":Number(frequency.toPrecision(6))}</td>
              <td><button aria-label={"Remove row "+(i+1)} disabled={draft.rows.length<=4} className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-30" onClick={()=>{setDraft(old=>({...old,rows:old.rows.filter((_,j)=>i!==j)}));setDirty(true);setStatus("");}}><Trash2 size={16}/></button></td>
            </tr>;
          })}</tbody>
        </table></div>
        <button className={button+" mt-3"} disabled={draft.rows.length>=MAX_PLANCK_ROWS} onClick={()=>{setDraft(old=>({...old,rows:[...old.rows,emptyPlanckRow()]}));setDirty(true);setStatus("");}}><Plus size={16}/> Add reading</button>
        {analysis.errors.length>0&&<ul className="mt-3 space-y-1 text-sm text-red-700" role="alert">{analysis.errors.map(err=><li key={err}>{err}</li>)}</ul>}
        <label className="mt-5 block text-sm font-medium">Supervised lab notes (optional)<textarea className={control+" mt-2 resize-y"} rows={4} maxLength={24000} value={draft.notes} onChange={e=>{setDraft(old=>({...old,notes:e.target.value}));setDirty(true);setStatus("");}} placeholder="Add your apparatus-specific procedure and observations from the lab."/></label>
      </section>
      <section className={panel}><h3 className="text-lg font-semibold">Automatic graph</h3><p className="mt-1 text-sm text-slate-500">Stopping potential against frequency; unweighted least-squares fit after four distinct readings.</p><canvas ref={canvas} className="mt-3 h-auto w-full rounded-lg border border-slate-200" width={1600} height={1000} role="img" aria-label="Stopping potential versus frequency graph"/><button className={button+" mt-3"} disabled={!analysis.points.length} onClick={downloadGraph}><Download size={16}/> Download graph PNG</button></section>
    </div>
    <section className={panel+" mt-5"} aria-live="polite">
      <h3 className="text-lg font-semibold">Calculated result</h3>
      {h!==null&&slope!==null&&percentError!==null&&fit?<><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[["Planck constant (J·s)",scientific(h)],["Slope (V·s)",scientific(slope)],["Percentage error",Number(percentError.toPrecision(5))+"%"],["R²",fit.r2===null?"Undefined":Number(fit.r2.toPrecision(6)).toString()]].map(([name,value])=><div key={name} className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-medium text-slate-500">{name}</p><p className="mt-1 break-all text-lg font-semibold tabular-nums text-slate-900">{value}</p></div>)}
      </div><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{report.calculations}</p></>:<p className="mt-3 text-sm text-slate-600">{analysis.issue}</p>}
    </section>
    <details className={panel+" mt-5"} open><summary className="cursor-pointer text-lg font-semibold">Generated report content</summary><div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">{(["aim","apparatus","theory","formula","procedure","precautions"] as const).map(field=><div key={field}><h4 className="mb-1 font-semibold capitalize text-slate-900">{field}</h4><p className="whitespace-pre-wrap">{report[field]}</p></div>)}</div></details>
    <div className="mt-5 flex flex-wrap gap-2"><button className={primary} onClick={save}><Save size={17}/> Save draft</button><button className={button} disabled={h===null} onClick={()=>void print()}><Printer size={17}/> Print / Save PDF</button><button className={button} onClick={downloadText}><Download size={17}/> Download report text</button></div>
    <p role="status" className="mt-3 text-sm text-slate-600">{status||(dirty?"Unsaved changes.":"Automatic drafts are stored locally, separately from manual drafts and My Records.")}</p>
  </>;
}
