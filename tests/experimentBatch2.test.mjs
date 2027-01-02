import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as t,analyzeExperiment,buildExperimentReport,newExperimentDraft,experimentTable} from "../src/utils/experimentReports.ts";
const d=(p,rows)=>({parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const a=(id,p,rows)=>analyzeExperiment(t[id],d(p,rows));
const m=(r,name)=>Number(r.metrics.find(x=>x[0]===name)?.[1]);
const near=(actual,want)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-want)<=Math.max(Math.abs(want)*1e-5,1e-8),actual+" != "+want);
test("magnetic focusing recovers known e/m from a synthetic first-turn pair",()=>{
 const L=.2,B=.001,k=1.75882e11,V=k*B**2*L**2/(8*Math.PI**2);
 near(m(a("PHYS5012-05",[L*100],[[V,B*1000]]),"Mean specific charge (C/kg)"),k);
 assert.ok(a("PHYS5012-05",[20],[[100,0]]).issue);
});
test("Brewster angle gives index relative to air",()=>{
 const theta=Math.atan(1.5)*180/Math.PI;
 near(m(a("PHYS6012-08",[],[[theta],[theta]]),"Mean relative refractive index"),1.5);
 assert.ok(a("PHYS6012-08",[],[[90]]).issue);
});
test("ultrasonic spacing correctly uses half-wave intervals and MHz",()=>{
 near(m(a("PHYS3012-03",[2],[[3.75,10]]),"Mean ultrasonic velocity (m/s)"),1500);
 assert.ok(a("PHYS3012-03",[2],[[3.75,0]]).issue);
});
test("normal incidence grating uses half opposite-order separation and line density",()=>{
 const theta=Math.asin(589e-6*600)*180/Math.PI;
 near(m(a("PHYS3012-09",[600],[[1,theta*2]]),"Mean wavelength (nm)"),589);
 assert.ok(a("PHYS3012-09",[600],[[0,theta*2]]).issue);
});
test("torsional method uses radius to fourth power and periods difference",()=>{
 const eta=8e10,L=.5,r=.0005,dI=.001,T1=2,T2=Math.sqrt(T1*T1+8*Math.PI*L*dI/(eta*r**4));
 near(m(a("PHYS2011-05",[L*100,r*1000,dI],[[T1,T2]]),"Mean rigidity modulus (Pa)"),eta);
 assert.ok(a("PHYS2011-05",[50,.5,.001],[[2,1]]).issue);
});
test("bar or reversible pendulum uses common period and equivalent length",()=>{
 near(m(a("PHYS2011-07",[],[[100,2*Math.PI/Math.sqrt(9.81)]]),"Mean gravitational acceleration (m/s²)"),9.81);
 assert.ok(a("PHYS2011-07",[],[[100,0]]).issue);
});
test("Zener reverse region estimates incremental resistance in ohms",()=>{
 const r=a("PHYS5013-02",[],[[2,5.02],[4,5.04],[6,5.06]]);
 near(m(r,"Incremental resistance (Ω)"),10);
 assert.ok(a("PHYS5013-02",[],[[2,5],[4,4],[6,3]]).issue);
});
test("solar max sampled power converts mW and active area to efficiency",()=>{
 const r=a("PHYS5013-03",[1000,10],[[0,100],[2,50],[4,0]]);
 near(m(r,"Maximum observed power (mW)"),100);near(m(r,"Observed efficiency (%)"),10);
 assert.ok(a("PHYS5013-03",[1,1],[[0,100],[2,50],[4,0]]).issue);
});
test("single slit minimum angular relation returns width in micrometres",()=>{
 const width=100,lambda=600,L=100,m0=1,theta=Math.asin(m0*lambda*.001/width),x=Math.tan(theta)*L*10;
 near(m(a("PHYS3012-08",[lambda,L],[[m0,x]]),"Mean slit width (µm)"),width);
 assert.ok(a("PHYS3012-08",[lambda,L],[[0,x]]).issue);
});
test("static Hooke slope converts N/mm to N/m; no claim about g or rigidity",()=>{
 const r=a("PHYS2011-01",[9.8],[[0,0],[100,9.8],[200,19.6]]);
 near(m(r,"Spring constant (N/m)"),100);
 assert.match(t["PHYS2011-01"].assumption,/remain manual/);
 assert.ok(a("PHYS2011-01",[9.8],[[0,2],[100,1],[200,0]]).issue);
});
test("new reports start empty, retain constants and include computed columns",()=>{
 const template=t["PHYS3012-03"],draft=d([2],[[3.75,10]]);
 assert.equal(analyzeExperiment(template,newExperimentDraft(template)).metrics.length,0);
 const analysis=analyzeExperiment(template,draft);
 assert.deepEqual(experimentTable(template,analysis).rows,[["3.75","10","0.75"]]);
 assert.match(buildExperimentReport(template,draft,analysis).observations,/Frequency f \(MHz\) = 2/);
});
