import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft,experimentTable} from "../src/utils/experimentReports.ts";
const d=(p,rows)=>({parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const a=(id,p,rows)=>analyzeExperiment(templates[id],d(p,rows));
const m=(r,name)=>Number(r.metrics.find(row=>row[0]===name)?.[1]);
const near=(actual,expected,tol=1e-5)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=Math.max(Math.abs(expected)*tol,1e-10),actual+" != "+expected);
test("Searle heat balance converts dimensions and mass flow",()=>{
 const d0=.02,L=.1,c=4180,flow=.001,k=400,rod=20,water=k*Math.PI*(d0/2)**2*rod/(L*flow*c);
 near(m(a("PHYS4011-01",[d0*1000,L*100,c],[[flow*1000,water,rod]]),"Mean thermal conductivity (W/(m·K))"),k);
 assert.ok(a("PHYS4011-01",[20,10,c],[[1,2,0]]).issue);
});
test("Lee disc uses corrected per-minute cooling rate and effective heat capacity",()=>{
 const d0=.1,x=.003,C=100,delta=40,k=.2,s=k*Math.PI*(d0/2)**2*delta/(C*x);
 near(m(a("PHYS4011-02",[x*1000,d0*1000,C],[[delta,s*60]]),"Mean thermal conductivity (W/(m·K))"),k);
 assert.ok(a("PHYS4011-02",[3,100,100],[[40,0]]).issue);
});
test("Carey Foster resistance coefficient referenced to 0°C",()=>{
 const r=a("PHYS4011-08",[],[0,20,40].map(T=>[T,100*(1+.004*T)]));
 near(m(r,"Temperature coefficient (K⁻¹)"),.004);near(m(r,"Fitted R₀ (Ω)"),100);
 near(m(a("PHYS4011-08",[],[[0,100],[10,99],[20,98]]),"Temperature coefficient (K⁻¹)"),-.001);
});
test("diode forward static resistance is V over I and graph is measured curve",()=>{
 const r=a("PHYS5013-01",[],[[.2,0],[.5,1],[.7,10]]);
 near(m(r,"Static resistance at that point (Ω)"),70);assert.equal(r.graph.mode,"connect");
 assert.ok(a("PHYS5013-01",[],[[0,0],[.5,0],[.7,0]]).issue);
});
test("BJT DC current ratio handles microamp to milliamp conversion",()=>{
 const r=a("PHYS5013-04",[20],[[1,2],[2,2.1],[3,1.9]]);
 near(m(r,"Mean DC current gain"),100);assert.ok(a("PHYS5013-04",[0],[[1,2],[2,2.1],[3,1.9]]).issue);
});
test("op-amp selects both configurations, signed gain and offset",()=>{
 const rows=[[-1,2.1],[0,.1],[1,-1.9]];
 const r=a("PHYS5013-07",[1,20,10],rows);near(m(r,"Measured voltage gain"),-2);near(m(r,"Ideal voltage gain"),-2);near(m(r,"Fitted output offset (V)"),.1);
 near(m(a("PHYS5013-07",[2,20,10],[[-1,-3],[0,0],[1,3]]),"Measured voltage gain"),3);
 assert.ok(a("PHYS5013-07",[2,20,10],rows).issue);assert.ok(a("PHYS5013-07",[3,20,10],rows).issue);
});
test("hydrogen H-alpha grating and reciprocal wavelength",()=>{
 const N=600,l=656.28,theta=Math.asin(l*N/1e6)*180/Math.PI;
 const r=a("PHYS5012-03",[N],[[1,2*theta]]);
 near(m(r,"Mean H-alpha wavelength (nm)"),l);near(m(r,"Mean wavenumber (m⁻¹)"),1e9/l);
});
test("Balmer fit recovers hydrogen Rydberg constant in inverse metres",()=>{
 const R=1.09678e7,rows=[3,4,5,6].map(n=>[n,1e9/(R*(.25-1/n**2))]);
 near(m(a("PHYS6014-04",[],rows),"Hydrogen Rydberg constant (m⁻¹)"),R);
 assert.ok(a("PHYS6014-04",[],[[3,650],[3,660],[3,670]]).issue);
});
test("laser wavelength data model uses half of symmetric-order separation",()=>{
 const N=500,l=633,theta=Math.asin(l*N/1e6)*180/Math.PI;
 near(m(a("PHYS6014-05",[N],[[1,2*theta]]),"Mean wavelength (nm)"),l);
 assert.ok(a("PHYS6014-05",[N],[[0,2*theta]]).issue);
});
test("Boltzmann diode fit includes independent ideality and kelvin temperature",()=>{
 const k=1.380649e-23,T=300,eta=1.8,s=1.602176634e-19/(eta*T*k);
 const rows=[.3,.35,.4,.45].map(V=>[V,Math.exp(s*V)*1e-7]);
 near(m(a("PHYS6012-06",[eta,T],rows),"Boltzmann constant (J/K)")/k,1);
 assert.ok(a("PHYS6012-06",[eta,T],[[.3,1],[.4,0],[.5,2]]).issue);
});
test("new reports have empty observations; derived Cauchy-like columns are consistent",()=>{
 const t=templates["PHYS6014-04"],input=d([],[[3,650],[4,480],[5,430]]);
 assert.equal(analyzeExperiment(t,newExperimentDraft(t)).metrics.length,0);
 assert.equal(experimentTable(t,analyzeExperiment(t,input)).headers.length,4);
});
