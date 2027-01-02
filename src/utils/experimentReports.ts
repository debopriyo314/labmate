import { batch11Templates } from "./experimentBatch11.ts";
import { batch10Templates } from "./experimentBatch10.ts";
import { batch9Templates } from "./experimentBatch9.ts";
import { batch8Templates } from "./experimentBatch8.ts";
import { batch7Templates } from "./experimentBatch7.ts";
import { batch6Templates } from "./experimentBatch6.ts";
import { batch5Templates } from "./experimentBatch5.ts";
import { batch4Templates } from "./experimentBatch4.ts";
import { batch3Templates } from "./experimentBatch3.ts";
import { batch2Templates } from "./experimentBatch2.ts";
import { linearFit, formatNumber } from "./graph.ts";
import type { Reading } from "./graph.ts";
import type { Report } from "./practicalReports.ts";

type Input = {label:string; min:number; max:number; exclusiveMin?:boolean; integer?:boolean};
export type ExperimentDraft = {parameters:string[]; rows:string[][]; notes:string};
export type Graph = {title:string; xLabel:string; yLabel:string; points:Reading[]; mode:"fit"|"connect"|"scatter"};
type Result = {metrics:[string,string][]; calculation:string; result:string; graph?:Graph; issue?:string};
export type Template = {
  id:string; title:string; assumption:string; aim:string; apparatus:string; theory:string; formula:string; precautions:string;
  parameters:Input[]; columns:Input[]; computed:string[]; derive:(row:number[])=>number[];
  algorithm?:string; minRows:number; analyze:(rows:number[][],parameters:number[])=>Result;
};
const f = formatNumber;
const deg = (angle:number)=>angle*Math.PI/180;
const val=(label:string,min:number,max:number,exclusiveMin=false,integer=false):Input=>({label,min,max,exclusiveMin,integer});
const point=(x:number,y:number):Reading=>({x,y,dx:0,dy:0});
function graph(title:string,xLabel:string,yLabel:string,points:Reading[],mode:Graph["mode"]="fit"):Graph{return {title,xLabel,yLabel,points,mode};}
function incomplete(issue:string,g?:Graph):Result{return {metrics:[],calculation:issue,result:"Not determined from the entered readings.",issue,graph:g};}
function fitText(fit:NonNullable<ReturnType<typeof linearFit>>){return "Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";}
const common="Use actual measured data and consistent units. Unweighted fitting and spread of repeated readings do not establish full measurement uncertainty. Follow your instructor’s approved method.";
const templates:Template[] = [
{
  id:"PHYS2011-08",title:"Young’s modulus by flexure — central loading",
  assumption:"Only for a simply supported rectangular beam with a central load and central deflection. If your apparatus uses another arrangement, use the manual draft.",
  aim:"Determine Young’s modulus of a rectangular beam from its central deflection under a central load.",
  apparatus:"Rectangular beam, supports, load and displacement measurement arrangement (confirm the actual setup with your instructor).",
  theory:"For small elastic bending of a simply supported beam, the central displacement δ is proportional to the central force F. Its second moment of area is I = bd³/12, where b is the width and d is the vertical thickness. The ideal beam relation is δ = FL³/(48YI).",
  formula:"F = mg, with mass converted from g to kg; g is entered explicitly. Fit δ (mm) versus F (N), giving slope s in mm/N. Y = L³/[4bd³(s × 10⁻³)] in Pa, with L, b and d in metres.",
  precautions:"Use deflection relative to the same unloaded baseline; the model assumes small elastic deflection and a central load on simple supports. "+common,
  parameters:[val("Support separation L (mm)",0,1e5,true),val("Beam width b (mm)",0,1e4,true),val("Vertical thickness d (mm)",0,1e4,true),val("Local g (m/s²)",0,100,true)],
  columns:[val("Added mass (g)",0,1e7),val("Central deflection δ (mm)",0,1e5)],
  computed:[],derive:()=>[],minRows:3,
  analyze(rows,p){
    const [L,b,d,g]=p;const points=rows.map(([mass,delta])=>point(mass/1000*g,delta));
    const plot=graph("Central deflection versus load","Added force F (N)","Central deflection δ (mm)",points);
    const fit=linearFit(points);
    if(new Set(points.map(v=>v.x)).size<3||!fit||fit.slope<=0)return incomplete("Three distinct loads and a positive deflection slope are required.",plot);
    const Y=(L*1e-3)**3/(4*(b*1e-3)*(d*1e-3)**3*(fit.slope*1e-3));
    return {metrics:[["Young’s modulus (Pa)",f(Y)],["Compliance (mm/N)",f(fit.slope)],["R²",f(fit.r2??0)]],calculation:fitText(fit)+"\nY = "+f(Y)+" Pa ("+f(Y/1e9)+" GPa).",result:"Experimental Young’s modulus = "+f(Y)+" Pa.",graph:plot};
  }
},
{
  id:"PHYS3011-03",title:"Series LCR resonance — measured frequency sweep",
  assumption:"Use an already measured series-circuit sweep with the same applied RMS voltage across the circuit at every frequency. This analyzes data; it does not control equipment.",
  aim:"Estimate resonant frequency, impedance at resonance, bandwidth and quality factor from the frequency-current response of a series LCR circuit.",
  apparatus:"Series LCR apparatus and recorded AC voltage, frequency and current measurements from the supervised lab.",
  theory:"For an ideal series LCR circuit Z = √[R² + (ωL − 1/(ωC))²]. Current is maximal at resonance for a fixed applied voltage. The half-power current is Imax/√2; the bandwidth is the separation between the two half-power frequencies.",
  formula:"f₀ ≈ frequency of the largest sampled RMS current. Z₀ ≈ V_rms/Imax (convert mA to A). I_half = Imax/√2. Estimate f₁ and f₂ by linear interpolation between adjacent observations bracketing I_half. Δf = f₂ − f₁; Q = f₀/Δf.",
  precautions:"This estimates resonance from the sampled peak, not a fitted circuit model. Both sides must bracket the half-power current. The sweep must have constant applied RMS voltage; input current in mA. "+common,
  parameters:[val("Applied RMS voltage (V)",0,1e5,true)],
  columns:[val("Frequency (Hz)",0,1e9,true),val("RMS current (mA)",0,1e8)],computed:[],derive:()=>[],minRows:5,
  analyze(rows,p){
    const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([x,y])=>point(x,y));
    const plot=graph("Series LCR frequency response","Frequency (Hz)","RMS current (mA)",pts,"connect");
    if(new Set(sorted.map(r=>r[0])).size!==sorted.length)return incomplete("Use a single reading per frequency (average replicate readings beforehand).",plot);
    const peak=sorted.reduce((best,r,i)=>r[1]>sorted[best][1]?i:best,0),[f0,I]=sorted[peak];
    if(I<=0||peak===0||peak===sorted.length-1||sorted.filter(r=>r[1]===I).length>1)return incomplete("A unique interior current maximum is required; the largest reading cannot be at the sweep boundary.",plot);
    const half=I/Math.sqrt(2);
    function crossing(a:number[],b:number[]){return a[0]+(half-a[1])*(b[0]-a[0])/(b[1]-a[1]);}
    let low:number|undefined,high:number|undefined;
    for(let i=peak-1;i>=0;i--)if(sorted[i][1]<=half&&sorted[i+1][1]>half){low=crossing(sorted[i],sorted[i+1]);break;}
    for(let i=peak;i<sorted.length-1;i++)if(sorted[i][1]>half&&sorted[i+1][1]<=half){high=crossing(sorted[i],sorted[i+1]);break;}
    if(low===undefined||high===undefined||high<=low)return incomplete("The supplied observations do not bracket the half-power current on both sides of the peak.",plot);
    const bw=high-low,Q=f0/bw,Z=p[0]/(I/1000);
    return {metrics:[["Resonance estimate (Hz)",f(f0)],["Impedance estimate (Ω)",f(Z)],["Bandwidth (Hz)",f(bw)],["Quality factor",f(Q)]],calculation:"Imax = "+f(I)+" mA; I_half = "+f(half)+" mA.\nInterpolated f₁ = "+f(low)+" Hz; f₂ = "+f(high)+" Hz.\nΔf = "+f(bw)+" Hz; Q = "+f(Q)+"; Z₀ ≈ "+f(Z)+" Ω.",result:"Sampled resonance ≈ "+f(f0)+" Hz; impedance ≈ "+f(Z)+" Ω; bandwidth ≈ "+f(bw)+" Hz; Q ≈ "+f(Q)+".",graph:plot};
  }
},
{
  id:"PHYS3012-04",title:"Prism refractive index — minimum deviation",
  assumption:"Use the prism angle A and actual minimum-deviation angle Dₘ for the same spectral line, expressed in decimal degrees.",
  aim:"Determine the refractive index of a prism for sodium light using the minimum deviation method.",
  apparatus:"Prism, spectrometer and sodium-light observations from the laboratory.",
  theory:"At minimum deviation the light path is symmetric: the two internal refraction angles equal A/2. The angle of incidence equals (A + Dₘ)/2; applying Snell’s law yields the relative refractive index.",
  formula:"n = sin[(A + Dₘ)/2] / sin(A/2). Angles are in degrees and converted to radians for trigonometry. Report the arithmetic mean of the individual index estimates.",
  precautions:"Use minimum deviation rather than an arbitrary deviation. This gives refractive index relative to the surrounding medium, approximately air. "+common,
  parameters:[],columns:[val("Prism angle A (°)",0,180,true),val("Minimum deviation Dₘ (°)",0,180)],computed:["Refractive index n"],
  derive:([A,D])=>[A+D<180?Math.sin(deg((A+D)/2))/Math.sin(deg(A/2)):NaN],minRows:1,
  analyze(rows){const ns=rows.map(r=>r[2]);const mean=ns.reduce((a,b)=>a+b,0)/ns.length;
    const spread=ns.length>1?Math.sqrt(ns.reduce((s,n)=>s+(n-mean)**2,0)/(ns.length-1)):null;
    return {metrics:[["Mean refractive index",f(mean)],["Trials",String(ns.length)],...(spread===null?[]:[["Sample standard deviation",f(spread)] as [string,string]])],calculation:"Mean n = Σn / "+ns.length+" = "+f(mean)+(spread===null?".":"; sample standard deviation = "+f(spread)+"."),result:"Mean refractive index relative to the surrounding medium = "+f(mean)+"."};}
},
{
  id:"PHYS3012-07",title:"Newton’s rings — sodium wavelength",
  assumption:"For dark rings in reflected light from a lens over a plate with an air film. Enter measured diameters (not radii) and independently measured radius of curvature.",
  aim:"Determine the wavelength of sodium light from dark-ring diameters in Newton’s rings.",
  apparatus:"Newton’s rings apparatus, diameter readings and independently measured radius of curvature of the lens.",
  theory:"Interference of reflected light from a thin air film gives dark rings. Under the small-thickness approximation, Dₙ² = 4Rλn for ideal contact; a fitted intercept can accommodate a constant offset. The slope of the squared diameter against ring order is 4Rλ.",
  formula:"Fit D² (mm²) versus dark-ring order n. λ = (slope × 10⁻⁶)/(4R) in metres, with R converted from cm to m. Convert the result to nm by multiplying by 10⁹.",
  precautions:"Use diameter, not radius; keep the ring numbering consistent. The formula assumes an air film and the specified reflected dark rings. "+common,
  parameters:[val("Lens radius of curvature R (cm)",0,1e6,true)],
  columns:[val("Dark-ring order n",0,100000,false,true),val("Measured diameter D (mm)",0,1e5,true)],computed:["D² (mm²)"],derive:([,D])=>[D**2],minRows:3,
  analyze(rows,p){const points=rows.map(([n,,d2])=>point(n,d2));const plot=graph("Newton’s rings","Dark-ring order n","Squared diameter D² (mm²)",points);const fit=linearFit(points);
    if(new Set(points.map(v=>v.x)).size<3||!fit||fit.slope<=0)return incomplete("Enter at least three distinct ring orders with a positive squared-diameter slope.",plot);
    const nm=fit.slope*1e-6/(4*p[0]*1e-2)*1e9;
    return {metrics:[["Wavelength (nm)",f(nm)],["Slope (mm²/order)",f(fit.slope)],["R²",f(fit.r2??0)]],calculation:fitText(fit)+"\nλ = ("+f(fit.slope)+" × 10⁻⁶)/(4 × "+f(p[0]*1e-2)+") m = "+f(nm)+" nm.",result:"Experimental wavelength = "+f(nm)+" nm.",graph:plot};}
},
{
  id:"PHYS6012-01",title:"Malus’s law — intensity versus cos²θ",
  assumption:"The incident light is linearly polarized; angles are measured relative to the transmission axes. Enter intensity readings in one consistent unit.",
  aim:"Investigate the agreement of measured transmitted intensity with Malus’s law.",
  apparatus:"Polarizer, analyzer and recorded relative light intensity measurements.",
  theory:"The transmitted field amplitude is proportional to cos θ, so the ideal intensity varies as I = I₀ cos² θ. A linear plot of measured intensity against cos²θ should have a positive slope; an intercept can indicate background or systematic effects.",
  formula:"x = cos²(θ), where θ is in degrees. Fit I = mx + c by unweighted least squares. Report m, c and R²; a high R² alone does not establish verification.",
  precautions:"Use the relative angle between transmission axes. Record intensity in a consistent unit and do not treat the fit intercept as necessarily physical. "+common,
  parameters:[],columns:[val("Relative angle θ (°)",0,360),val("Intensity (relative units)",0,1e9)],computed:["cos² θ"],derive:([angle])=>[Math.cos(deg(angle))**2],minRows:3,
  analyze(rows){const points=rows.map(([,I,x])=>point(x,I));const plot=graph("Malus’s law","cos² θ","Intensity (relative units)",points);const fit=linearFit(points);
    if(new Set(points.map(v=>v.x.toFixed(9))).size<3||!fit||fit.slope<=0)return incomplete("At least three different cos²θ values and a positive fitted slope are required.",plot);
    return {metrics:[["Fitted slope",f(fit.slope)],["Intercept",f(fit.intercept)],["R²",f(fit.r2??0)]],calculation:fitText(fit)+"\nCompare the linear trend and intercept with the ideal model, considering instrument background and uncertainty.",result:"The fitted intensity–cos²θ slope is "+f(fit.slope)+", with intercept "+f(fit.intercept)+" and R² = "+f(fit.r2??0)+".",graph:plot};}
}
];
export const experimentTemplates=Object.fromEntries([...templates,...batch2Templates,...batch3Templates,...batch4Templates,...batch5Templates,...batch6Templates,...batch7Templates,...batch8Templates,...batch9Templates,...batch10Templates,...batch11Templates].map(t=>[t.id,t])) as Record<string,Template|undefined>;
export const MAX_EXPERIMENT_ROWS=60;
export function newExperimentDraft(t:Template):ExperimentDraft{return {parameters:t.parameters.map(()=>""),rows:Array.from({length:Math.max(4,t.minRows)},()=>t.columns.map(()=>"")),notes:""};}
function parse(input:string,field:Input){
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input.trim()))return NaN;
  const n=Number(input);
  if(!Number.isFinite(n)||n<field.min||n>field.max||(field.exclusiveMin&&n===field.min)||(field.integer&&!Number.isInteger(n))||(n!==0&&Math.abs(n)<1e-12))return NaN;
  return n;
}
export function analyzeExperiment(t:Template,draft:ExperimentDraft){
  const errors:string[]=[];
  const parameters=t.parameters.map((field,i)=>{const n=parse(draft.parameters[i]??"",field);if(!Number.isFinite(n))errors.push("Check "+field.label+". Enter a valid value within the allowed range.");return n;});
  const rows:number[][]=[];
  draft.rows.forEach((row,i)=>{
    if(row.every(v=>!v.trim()))return;
    const nums=t.columns.map((field,j)=>parse(row[j]??"",field));
    if(!nums.every(Number.isFinite)){errors.push("Row "+(i+1)+": check all "+(t.algorithm?"input values.":"measurements and units."));return;}
    const derived=t.derive(nums);
    if(!derived.every(Number.isFinite)){errors.push("Row "+(i+1)+": measurements are incompatible with this model.");return;}
    rows.push([...nums,...derived]);
  });
  let result:Result;
  if(errors.length)result=incomplete("Correct all invalid or missing inputs before calculating.");
  else if(rows.length<t.minRows)result=incomplete("Enter at least "+t.minRows+" complete "+(t.algorithm?(t.minRows===1?"input row":"input rows"):"observation"+(t.minRows===1?"":"s"))+".");
  else result=t.analyze(rows,parameters);
  return {rows,parameters,errors,...result};
}
export type ExperimentAnalysis=ReturnType<typeof analyzeExperiment>;
export function experimentTable(t:Template,a:ExperimentAnalysis){return {headers:[...t.columns.map(c=>c.label),...t.computed],rows:a.rows.map(r=>r.map(t.algorithm?x=>Number.isSafeInteger(x)?String(x):String(Number(x.toPrecision(12))):f))};}
export function buildExperimentReport(t:Template,draft:ExperimentDraft,a=analyzeExperiment(t,draft)):Report{
  const table=experimentTable(t,a);
  const constants=t.parameters.map((p,i)=>p.label+" = "+(draft.parameters[i]||"[Not entered]")).join("\n");
  return {aim:t.aim,apparatus:t.apparatus,theory:t.theory,formula:t.formula,procedure:t.algorithm?"Reference algorithm (pseudocode):\n"+t.algorithm+(draft.notes.trim()?"\nStudent notes / implementation:\n"+draft.notes.trim():"\nAdd your own implementation and verified output if required."):"Model: "+t.assumption+"\nData analysis: enter recorded observations, calculate derived quantities using the stated model and review the result. "+(draft.notes.trim()?"\nSupervised lab notes:\n"+draft.notes.trim():"\nAdd your instructor-approved apparatus-specific method."),
    observations:(constants?constants+"\n\n":"")+[table.headers.join("\t"),...table.rows.map(r=>r.join("\t"))].join("\n"),calculations:a.calculation,result:a.result,precautions:t.precautions};
}
const storageKey=(t:Template)=>"labmate.automated-report.v1."+t.id;
export function readExperimentDraft(t:Template,storage:Pick<Storage,"getItem">):ExperimentDraft{
  const raw=storage.getItem(storageKey(t));if(!raw)return newExperimentDraft(t);
  const d=JSON.parse(raw) as ExperimentDraft;
  const valid=(x:unknown)=>typeof x==="string"&&x.length<=60;
  if(!d||!Array.isArray(d.parameters)||d.parameters.length!==t.parameters.length||!d.parameters.every(valid)||!Array.isArray(d.rows)||!d.rows.length||d.rows.length>MAX_EXPERIMENT_ROWS||!d.rows.every(r=>Array.isArray(r)&&r.length===t.columns.length&&r.every(valid))||typeof d.notes!=="string"||d.notes.length>24000)throw new Error("Unable to read draft.");
  return d;
}
export function saveExperimentDraft(t:Template,d:ExperimentDraft,storage:Pick<Storage,"setItem">){storage.setItem(storageKey(t),JSON.stringify(d));}
