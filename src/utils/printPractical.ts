import type { Practical } from "../data/practicals";
import { fieldLabel, reportFields } from "./practicalReports";
import type { Report } from "./practicalReports";

export type ReportVisuals = {headers:string[]; rows:string[][]; graph?:string; details?:string; graphAlt?:string};
export async function printPractical(practical:Practical, report:Report, visuals?:ReportVisuals) {
  const win=window.open("","_blank","width=900,height=800");
  if (!win) throw new Error("Allow pop-ups to print or save as PDF.");
  win.opener=null;
  win.document.title=practical.id+" Practical report";
  const css=win.document.createElement("style");
  css.textContent="@page{size:A4;margin:18mm}body{font:11pt system-ui,sans-serif;color:#172033;max-width:780px;margin:24px auto;padding:0 16px}h1{font-size:19pt}h2{font-size:12pt;margin-bottom:5px;break-after:avoid}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 14px;line-height:1.5}.meta{color:#475569;border-bottom:1px solid #cbd5e1;padding-bottom:12px}table{border-collapse:collapse;width:100%;font-size:10pt;margin-bottom:14px;table-layout:fixed}th,td{border:1px solid #94a3b8;padding:6px;text-align:left;overflow-wrap:anywhere}th{background:#eef2f7}tr{break-inside:avoid}thead{display:table-header-group}figure{margin:12px 0;break-inside:avoid}img{display:block;width:100%;height:auto}figcaption{font-size:9pt;color:#475569;margin-top:4px}@media print{body{margin:0;padding:0}}";
  win.document.head.append(css);
  const append=(tag:string,value:string,className="")=>{const node=win.document.createElement(tag);node.textContent=value;node.className=className;win.document.body.append(node);};
  append("h1",practical.title);append("p","Semester "+practical.semester+" · "+practical.paper+" · "+practical.paperTitle+"\nUniversity of Burdwan — Major Physics","meta");
  let img:HTMLImageElement|undefined;
  for(const field of reportFields){
    append("h2",fieldLabel(field,practical));
    if(field==="observations" && visuals){
      if(visuals.details)append("p",visuals.details);
      const table=win.document.createElement("table"), head=table.createTHead().insertRow(), body=table.createTBody();
      for(const header of visuals.headers){const th=win.document.createElement("th");th.textContent=header;head.append(th);}
      for(const row of visuals.rows){const tr=body.insertRow();for(const value of row)tr.insertCell().textContent=value;}
      win.document.body.append(table);
      if(!visuals.rows.length)append("p","[No observations entered]");
      if(visuals.graph){
        const figure=win.document.createElement("figure");img=win.document.createElement("img");img.alt=visuals.graphAlt||"Stopping potential versus frequency graph";img.src=visuals.graph;
        const caption=win.document.createElement("figcaption");caption.textContent=practical.kind==="computational"?"Computed values from entered test inputs.":"Measured observations and fitted trend (where available).";
        figure.append(img,caption);win.document.body.append(figure);
      }
    }else append("p",report[field].trim()||"[Not completed]");
  }
  if(img){try{await img.decode();}catch{win.close();throw new Error("Graph could not be included in the report. Try again.");}}
  win.focus();win.print();
}
