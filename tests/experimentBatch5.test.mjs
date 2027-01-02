import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft,experimentTable} from "../src/utils/experimentReports.ts";
const d=(p,rows)=>({parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const a=(id,p,rows)=>analyzeExperiment(templates[id],d(p,rows));
const m=(r,name)=>Number(r.metrics.find(row=>row[0]===name)?.[1]);
const near=(actual,expected,tol=1e-5)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=Math.max(Math.abs(expected)*tol,1e-10),actual+" != "+expected);
test("Thevenin Norton load regression returns equivalent and model maximum power",()=>{
 const V=10,R=1000,rows=[500,1000,2000,3000].map(RL=>[RL,V*RL/(R+RL)]);
 const r=a("PHYS3011-01",[],rows);near(m(r,"Thévenin voltage (V)"),10);near(m(r,"Thévenin resistance (Ω)"),1000);near(m(r,"Norton current (A)"),.01);near(m(r,"Predicted maximum load power (W)"),.025);
 assert.ok(a("PHYS3011-01",[],[[100,1],[100,2],[100,3]]).issue);
});
test("parallel LCR uses current minimum and impedance magnitude cutoff",()=>{
 const I=2,half=I*Math.SQRT2,r=a("PHYS3011-04",[1],[[60,5],[70,half],[100,I],[130,half],[140,5]]);
 near(m(r,"Sampled antiresonance (Hz)"),100);near(m(r,"Peak impedance (Ω)"),500);near(m(r,"Impedance bandwidth (Hz)"),60);near(m(r,"Estimated Q"),100/60);
 assert.ok(a("PHYS3011-04",[1],[[50,2.4],[70,2.1],[100,2],[130,2.1],[150,2.4]]).issue);
});
test("Fresnel biprism uses span divided by intervals and all length conversions",()=>{
 const r=a("PHYS3012-06",[.5,100],[[11.78,10]]);
 near(m(r,"Mean wavelength (nm)"),589);
 assert.ok(a("PHYS3012-06",[.5,100],[[11.78,0]]).issue);
});
test("resolving requirement is distinguished from ideal mN",()=>{
 const r=a("PHYS3012-11",[2,1000],[[589,589.6]]);
 near(m(r,"Highest observed resolving requirement"),589.3/.6);near(m(r,"Ideal grating resolving power"),2000);
 assert.ok(a("PHYS3012-11",[2,1000],[[589,589]]).issue);
 assert.match(a("PHYS3012-11",[1,100],[[589,589.6]]).result,/review/);
});
test("Stefan constant uses temperature fourth powers and emissivity/area normalization",()=>{
 const s=5.670374419e-8,e=.8,A=.01,Ta=300,rows=[350,400,450].map(T=>[T,Ta,e*s*A*(T**4-Ta**4)]);
 near(m(a("PHYS4011-03",[e,A*1e4],rows),"Stefan–Boltzmann constant (W/m²·K⁴)")/s,1);
 assert.ok(a("PHYS4011-03",[1.2,100],rows).issue);
});
test("optical-lever expansion uses calibrated length changes",()=>{
 near(m(a("PHYS4011-07",[500],[[0,0],[10,.06],[20,.12]]),"Linear expansion coefficient (K⁻¹)"),1.2e-5);
});
test("photoelectric charge uses h independently and work function from intercept",()=>{
 const h=6.62607015e-34,e=1.602176634e-19,phi=1.2,rows=[650,590,530,460].map(l=>[l,h/e*299792458/(l*1e-9)-phi]);
 const r=a("PHYS5012-01",[],rows);near(m(r,"Estimated elementary charge (C)")/e,1);near(m(r,"Work function (eV)"),phi);near(m(r,"Work function (J)")/(e*phi),1);
 assert.ok(a("PHYS5012-01",[],rows.slice(0,3)).issue);
});
test("summing amplifier predicts signed weighted sums and residual",()=>{
 const r=a("PHYS5013-08",[20,10,20],[[0,0,0],[1,1,-3],[2,1,-5]]);
 near(m(r,"Measured / ideal fitted slope"),1);near(m(r,"RMS deviation (V)"),0);
 assert.ok(a("PHYS5013-08",[20,10,20],[[1,1,-3],[1,1,-3],[1,1,-3]]).issue);
});
test("single slit inverse model gives laser wavelength with units",()=>{
 const width=100,L=100,lambda=633,rows=[1,2].map(n=>[n,Math.tan(Math.asin(n*lambda/(width*1000)))*L*10]);
 near(m(a("PHYS6014-06",[width,L],rows),"Mean wavelength (nm)"),lambda);
});
test("Wien equal-component model converts kiloohm and nanofarad",()=>{
 const f=1/(2*Math.PI*10000*10e-9),r=a("PHYS5013-06",[10,10],[[f],[f]]);
 near(m(r,"Ideal frequency (Hz)"),f);near(m(r,"Mean measured frequency (Hz)"),f);
 assert.ok(a("PHYS5013-06",[0,10],[[f]]).issue);
});
test("observations and derived columns remain empty until genuine input",()=>{
 const t=templates["PHYS5012-01"],draft=newExperimentDraft(t);assert.equal(analyzeExperiment(t,draft).metrics.length,0);
 assert.equal(experimentTable(t,analyzeExperiment(t,draft)).headers.length,3);
});
