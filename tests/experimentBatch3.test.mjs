import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft,buildExperimentReport,experimentTable} from "../src/utils/experimentReports.ts";
const d=(p,rows)=>({parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const a=(id,p,rows)=>analyzeExperiment(templates[id],d(p,rows));
const m=(r,name)=>Number(r.metrics.find(row=>row[0]===name)?.[1]);
const near=(actual,expected,tol=1e-5)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=Math.max(Math.abs(expected)*tol,1e-9),actual+" != "+expected);
test("free fall fit recovers gravity and speed with a constant position offset",()=>{
 const g=9.81,rows=[.1,.2,.3,.4].map(t=>[t,(.01+.5*g*t*t)*100]);
 const r=a("PHYS2011-03",[],rows);near(m(r,"Gravitational acceleration (m/s²)"),g);near(m(r,"Speed at longest time (m/s)"),g*.4);
 assert.ok(a("PHYS2011-03",[],[[.1,4],[.2,3],[.3,2]]).issue);
});
test("stress strain units yield Young modulus with diameter squared",()=>{
 const Y=2e11,L=1.2,dia=.001,g=9.81,area=Math.PI*(dia/2)**2;
 const rows=[0,100,200,300].map(m=>[m,((m*.001*g/area)/Y)*L*1000]);
 near(m(a("PHYS2011-04",[L*100,dia*1000,g],rows),"Young’s modulus (Pa)"),Y);
 assert.ok(a("PHYS2011-04",[120,0,g],rows).issue);
});
test("sonometer fits reciprocal length and identifies extrapolation",()=>{
 const rows=[20,30,40,50].map(L=>[12000/L,L]);
 near(m(a("PHYS3012-01",[25],rows),"Unknown frequency (Hz)"),480);
 assert.match(a("PHYS3012-01",[60],rows).result,/extrapolation/);
});
test("polarimetry handles left-handed rotation and rejects sign mismatch",()=>{
 const r=a("PHYS3012-10",[-50,2],[[-10],[-10]]);
 near(m(r,"Mean concentration (g/mL)"),.1);near(m(r,"Mean concentration (g/100 mL)"),10);
 assert.ok(a("PHYS3012-10",[-50,2],[[10]]).issue);assert.ok(a("PHYS3012-10",[0,2],[[10]]).issue);
 near(m(a("PHYS3012-10",[50,2],[[0]]),"Mean concentration (g/mL)"),0);
});
test("thermocouple uses signed EMF, sorted curve and secant sensitivity",()=>{
 const r=a("PHYS4011-04",[20],[[80,3],[20,0],[50,1.5]]);
 near(m(r,"Average sensitivity (mV/°C)"),.05);
 assert.deepEqual(r.graph.points.map(p=>p.x),[20,50,80]);
 assert.ok(a("PHYS4011-04",[20],[[20,0],[20,1],[50,2]]).issue);
});
test("travelling microscope slope yields coefficient and supports negative expansion",()=>{
 const r=a("PHYS4011-09",[500],[[0,0],[10,.06],[20,.12]]);
 near(m(r,"Linear expansion coefficient (K⁻¹)"),1.2e-5);
 near(m(a("PHYS4011-09",[500],[[0,0],[10,-.06],[20,-.12]]),"Linear expansion coefficient (K⁻¹)"),-1.2e-5);
});
test("constant-volume pressure coefficient uses slope/intercept",()=>{
 const r=a("PHYS4011-10",[],[0,20,40,60].map(t=>[t,101.3*(1+t/273.15)]));
 near(m(r,"Pressure coefficient (K⁻¹)"),1/273.15);near(m(r,"Fitted P₀ (kPa)"),101.3);
 assert.ok(a("PHYS4011-10",[],[[0,10],[10,9],[20,8]]).issue);
});
test("critical angle yields refractive index relative to known medium",()=>{
 const r=a("PHYS6012-05",[1],[[Math.asin(1/1.5)*180/Math.PI]]);
 near(m(r,"Mean sample refractive index"),1.5);assert.ok(a("PHYS6012-05",[1],[[90]]).issue);
});
test("Cauchy fit uses micrometres and yields two coefficients",()=>{
 const A=1.5,B=.004,rows=[450,500,550,650].map(l=>[l,A+B/(l*.001)**2]);
 const r=a("PHYS6012-07",[],rows);near(m(r,"Cauchy A"),A);near(m(r,"Cauchy B (µm²)"),B);
 assert.ok(a("PHYS6012-07",[],[[500,1.4],[500,1.5],[500,1.6]]).issue);
});
test("amplifier estimates −3.01 dB cutoff frequencies and bandwidth",()=>{
 const q=10/Math.SQRT2,rows=[[10,1,1],[100,1,q],[1000,1,10],[10000,1,q],[100000,1,1]];
 const r=a("PHYS5013-05",[],rows);near(m(r,"Maximum sampled voltage gain"),10);near(m(r,"Lower cutoff (Hz)"),100);near(m(r,"Upper cutoff (Hz)"),10000);near(m(r,"Bandwidth (Hz)"),9900);
 assert.ok(a("PHYS5013-05",[],[[10,1,8],[100,1,9],[1000,1,10],[10000,1,9],[100000,1,8]]).issue);
 assert.ok(a("PHYS5013-05",[],[[10,0,1],[100,1,q],[1000,1,10],[10000,1,q],[100000,1,1]]).issue);
});
test("new drafts do not generate results without readings; output table includes derived values",()=>{
 const t=templates["PHYS6012-07"],input=d([],[[500,1.516],[600,1.511],[700,1.508]]);
 assert.equal(analyzeExperiment(t,newExperimentDraft(t)).metrics.length,0);
 assert.deepEqual(experimentTable(t,analyzeExperiment(t,input)).rows[0],["500","1.516","4"]);
 assert.match(buildExperimentReport(t,input).formula,/µm/);
});
