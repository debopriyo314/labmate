import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft} from "../src/utils/experimentReports.ts";
const a=(id,p,rows)=>analyzeExperiment(templates[id],{parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const m=(r,name)=>{assert.equal(r.issue,undefined);return Number(r.metrics.find(row=>row[0]===name)?.[1]);};
const near=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=Math.max(Math.abs(y)*1e-5,1e-10),x+" != "+y);
const dev=(n,A)=>2*Math.asin(n*Math.sin(A*Math.PI/360))*180/Math.PI-A;
test("regular body subtracts empty torsion fixture inertia",()=>{
 const r=a("PHYS2011-02",[2,1],[[Math.sqrt(1+4*Math.PI**2*.2/2)]]);
 near(m(r,"Mean moment of inertia (kg·m²)"),.2);assert.ok(a("PHYS2011-02",[2,1],[[.5]]).issue);
});
test("ballistic calibration charge slope and reciprocal",()=>{
 const r=a("PHYS3011-06",[2],[[1,4],[2,8],[3,12]]);
 near(m(r,"Charge constant (µC/division)"),.5);near(m(r,"Charge sensitivity (division/µC)"),2);
 assert.ok(a("PHYS3011-06",[2],[[1,4],[2,4],[3,4]]).issue);
});
test("coil comparison ratio and nominal resistance",()=>near(m(a("PHYS3011-07",[2],[[.49],[.51]]),"Mean coil resistance (Ω)"),1));
test("Cauchy fit and reference wavelengths",()=>{
 const n=l=>1.5+.004/(l/1000)**2,rows=[450,550,650].map(l=>[l,dev(n(l),60)]);
 const r=a("PHYS3012-05",[60,650,550,450],rows);
 near(m(r,"Cauchy a"),1.5);near(m(r,"Cauchy b (µm²)"),.004);near(m(r,"Estimated dispersive power"),(n(450)-n(650))/(n(550)-1));
 assert.ok(a("PHYS3012-05",[60,700,550,450],rows).issue);
});
test("PRT alpha and interpolation; reject extrapolation",()=>{
 const rows=[[0,100],[50,119.5],[100,139],[120,146.8]];
 const r=a("PHYS4011-05",[139],rows);near(m(r,"Temperature coefficient (°C⁻¹)"),.0039);near(m(r,"Estimated boiling temperature (°C)"),100);
 assert.ok(a("PHYS4011-05",[150],rows).issue);
});
test("thermocouple both method slopes and RMS difference",()=>{
 const r=a("PHYS4011-06",[],[[0,0,.1],[10,.4,.5],[20,.8,.9]]);
 near(m(r,"Null sensitivity (µV/K)"),40);near(m(r,"Direct sensitivity (µV/K)"),40);near(m(r,"RMS method difference (mV)"),.1);
});
test("Franck Hertz fit allows correctly indexed skipped features",()=>{
 const r=a("PHYS5012-04",[],[[1,8],[2,12.9],[4,22.7]]);
 near(m(r,"Excitation potential (V)"),4.9);assert.ok(a("PHYS5012-04",[],[[1,8],[1,12.9],[4,22.7]]).issue);
});
test("op amp ideal sinusoidal magnitudes and both deviations",()=>{
 const rows=[100,200,400].map(f=>[f,1,1/(2*Math.PI*f*.001),1,2*Math.PI*f*.001]);
 const r=a("PHYS5013-09",[100,10,100,10],rows);
 near(m(r,"Integrator RMS gain error"),0);near(m(r,"Differentiator RMS gain error"),0);
});
test("Stefan total emission recovers exponent and sigma",()=>{
 const s=5.670374419e-8,r=a("PHYS6012-04",[.8,100],[300,400,500].map(T=>[T,.8*.01*s*T**4]));
 near(m(r,"Measured power-law exponent"),4);near(m(r,"Stefan–Boltzmann constant assuming exponent 4 (W/m²·K⁴)")/s,1);
});
test("principal crystal indices and signed birefringence",()=>{
 const r=a("PHYS6014-01",[60],[[dev(1.6,60),dev(1.5,60)]]);
 near(m(r,"Ordinary refractive index"),1.6);near(m(r,"Principal extraordinary refractive index"),1.5);near(m(r,"Signed birefringence"),-.1);
 assert.ok(a("PHYS6014-01",[60],[[130,30]]).issue);
});
test("batch 6 blank drafts generate no calculated measurements",()=>{
 for(const id of ["PHYS2011-02","PHYS3011-06","PHYS3011-07","PHYS3012-05","PHYS4011-05","PHYS4011-06","PHYS5012-04","PHYS5013-09","PHYS6012-04","PHYS6014-01"]){const t=templates[id],r=analyzeExperiment(t,newExperimentDraft(t));assert.equal(r.rows.length,0);assert.equal(r.metrics.length,0);assert.ok(r.issue);}
});
