import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as t,analyzeExperiment,newExperimentDraft,readExperimentDraft,saveExperimentDraft,buildExperimentReport} from "../src/utils/experimentReports.ts";
import {practicals} from "../src/data/practicals.ts";
const close=(a,b,r=1e-5)=>assert.ok(Math.abs(Number(a)-b)<=Math.abs(b)*r, a+" != "+b);
const draft=(parameters,rows)=>({parameters:parameters.map(String),rows:rows.map(row=>row.map(String)),notes:""});
const metric=(analysis,name)=>analysis.metrics.find(x=>x[0]===name)?.[1];
test("five supported catalogue entries; empty readings never yield a result",()=>{
 assert.equal(Object.keys(t).length,5);
 for(const [id,template] of Object.entries(t)){
  assert.ok(practicals.some(p=>p.id===id));
  const a=analyzeExperiment(template,newExperimentDraft(template));assert.equal(a.metrics.length,0);assert.ok(a.issue);
 }
});
test("central-loaded rectangular beam returns known modulus and derives compliance",()=>{
 const E=2e11,L=.5,b=.03,d=.004,g=9.8;
 const rows=[0,50,100,150].map(m=>[m,(m/1000*g*L**3/(4*E*b*d**3))*1e3]);
 const a=analyzeExperiment(t["PHYS2011-08"],draft([L*1e3,b*1e3,d*1e3,g],rows));
 close(metric(a,"Young’s modulus (Pa)"),E);
 assert.equal(a.graph.mode,"fit");
 assert.ok(analyzeExperiment(t["PHYS2011-08"],draft([500,30,0,9.8],rows)).issue);
});
test("series LCR sampled maximum, half-power bandwidth, Q and impedance",()=>{
 const half=10/Math.sqrt(2);
 const a=analyzeExperiment(t["PHYS3011-03"],draft([2],[[60,1],[130,half],[100,10],[70,half],[140,1]]));
 close(metric(a,"Resonance estimate (Hz)"),100);close(metric(a,"Bandwidth (Hz)"),60);close(metric(a,"Quality factor"),100/60);close(metric(a,"Impedance estimate (Ω)"),200);
 assert.deepEqual(a.graph.points.map(p=>p.x),[60,70,100,130,140]);
 assert.ok(analyzeExperiment(t["PHYS3011-03"],draft([2],[[60,8],[70,9],[100,10],[130,9],[140,8]])).issue);
 assert.ok(analyzeExperiment(t["PHYS3011-03"],draft([2],[[60,1],[70,1],[100,10],[100,8],[140,1]])).issue);
});
test("prism index is calculated in degrees and invalid geometry rejected",()=>{
 const a=analyzeExperiment(t["PHYS3012-04"],draft([],[[60,40],[60,40]]));
 close(metric(a,"Mean refractive index"),Math.sin(50*Math.PI/180)/Math.sin(Math.PI/6));
 assert.ok(analyzeExperiment(t["PHYS3012-04"],draft([],[[60,130]])).issue);
});
test("Newton rings returns known wavelength and rejects decreasing slope",()=>{
 const R=.9,lambda=589e-9;const rows=[2,4,6,8].map(n=>[n,Math.sqrt(4*R*lambda*n)*1e3]);
 const a=analyzeExperiment(t["PHYS3012-07"],draft([R*100],rows));close(metric(a,"Wavelength (nm)"),589);
 assert.ok(analyzeExperiment(t["PHYS3012-07"],draft([90],[[1,3],[2,2],[3,1]])).issue);
 assert.ok(analyzeExperiment(t["PHYS3012-07"],draft([90],[[1.5,2],[2,3],[3,4]])).issue);
});
test("Malus regression extracts slope and offset; repeated cos² values insufficient",()=>{
 const rows=[0,30,45,60,90].map(a=>[a,100*Math.cos(a*Math.PI/180)**2+5]);
 const a=analyzeExperiment(t["PHYS6012-01"],draft([],rows));close(metric(a,"Fitted slope"),100);close(metric(a,"Intercept"),5);close(metric(a,"R²"),1);
 assert.ok(analyzeExperiment(t["PHYS6012-01"],draft([],[[0,1],[180,1],[360,1]])).issue);
});
test("draft storage isolates templates, preserves input, includes report parameters",()=>{
 const m=new Map(),store={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 const template=t["PHYS3012-07"],d=draft([90],[[1,2],[2,3],[3,4]]);
 saveExperimentDraft(template,d,store);assert.deepEqual(readExperimentDraft(template,store),d);
 assert.equal(readExperimentDraft(t["PHYS2011-08"],store).parameters[0],"");
 assert.match(buildExperimentReport(template,d).observations,/Lens radius of curvature R \(cm\) = 90/);
 assert.ok(analyzeExperiment(template,draft([90],[[1,2],[2,""],[3,4]])).issue);
});
