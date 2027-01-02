import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft} from "../src/utils/experimentReports.ts";
const a=(id,p,rows)=>analyzeExperiment(templates[id],{parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const m=(r,k)=>{assert.equal(r.issue,undefined);return r.metrics.find(([x])=>x===k)?.[1];};
const near=(x,y,t=1e-5)=>assert.ok(Math.abs(Number(x)-y)<=Math.max(Math.abs(y)*t,1e-10),x+" != "+y);
test("wire elastic constants recover both stiffnesses and Poisson ratio",()=>{
 const Y=2e11,G=8e10,A=Math.PI*1e-6/4,J=Math.PI*1e-12/32;
 const rows=[1,2,3].map(F=>[F,F/(Y*A)*1000,F*.001,F*.001/(G*J)]);
 const r=a("PHYS2011-06",[100,1],rows);near(m(r,"Young’s modulus (Pa)"),Y);near(m(r,"Shear modulus (Pa)"),G);near(m(r,"Poisson ratio"),.25);
 assert.ok(a("PHYS2011-06",[100,1],rows.map(r=>[r[0],r[1],r[2],r[3]*10])).issue);
});
test("ballistic solenoid charge calibration includes total resistance",()=>{
 const r=a("PHYS3011-08",[2],[[4,4],[8,8],[12,12]]);near(m(r,"Charge constant (µC/division)"),.5);near(m(r,"Charge sensitivity (division/µC)"),2);
 assert.ok(a("PHYS3011-08",[2],[[4,4],[8,4],[12,4]]).issue);
});
test("sonometer excitation factor is explicit",()=>{
 near(m(a("PHYS3012-02",[1,2],[[50,10]]),"Mean estimated AC frequency (Hz)"),50);
 near(m(a("PHYS3012-02",[1,1],[[50,10]]),"Mean estimated AC frequency (Hz)"),100);
 assert.ok(a("PHYS3012-02",[1,3],[[50,10]]).issue);
});
test("static droplet charge incorporates buoyancy and assigned multiple",()=>{
 const q=1.602176634e-19,rho=850,g=9.81,r=1,n=2,E=4*Math.PI*(r*1e-6)**3*rho*g/(3*n*q)/1000;
 const result=a("PHYS5012-06",[rho,g],[[r,E,n]]);near(Number(m(result,"Estimated elementary charge (C)"))/q,1);
 assert.ok(a("PHYS5012-06",[rho,g],[[r,E,0]]).issue);
});
test("polarization ellipse handles circular and linear cases",()=>{
 const r=a("PHYS6012-02",[],[[1,90]]);near(m(r,"Last minor/major axis ratio"),1);assert.match(m(r,"Last major-axis orientation"),/undefined/);
 near(m(a("PHYS6012-02",[],[[2,0]]),"Last minor/major axis ratio"),0);
 near(m(a("PHYS6012-02",[],[[2,90]]),"Last minor/major axis ratio"),.5);
});
test("crystal classification resolves sign with uncertainty bound",()=>{
 assert.equal(m(a("PHYS6012-03",[.01],[[1.5,1.6]]),"Crystal classification"),"Positive uniaxial");
 assert.equal(m(a("PHYS6012-03",[.01],[[1.6,1.5]]),"Crystal classification"),"Negative uniaxial");
 assert.match(m(a("PHYS6012-03",[.02],[[1.5,1.51]]),"Crystal classification"),/Inconclusive/);
});
test("flip flop valid combinations for all four modes",()=>{
 for(let k=0;k<4;k++){const rows=[0,1].flatMap(q=>[0,1].flatMap(x=>[0,1].filter(y=>k===0?x+y>0:k===1||k===3?y===0:true).map(y=>[q,x,y,k===0?(x===0?1:y===0?0:q):k===1?x:k===2?(x===0?(y===0?q:0):y===0?1:1-q):q^x])));
 assert.equal(m(a("PHYS6013-05",[k],rows),"Matching observed fields"),rows.length+" / "+rows.length);}
 assert.ok(a("PHYS6013-05",[0],[[0,0,0,0],[0,0,1,1],[0,1,0,0],[0,1,1,0]]).issue);
});
test("master slave count and parity are distinct from level-sensitive repeats",()=>{
 const r=a("PHYS6013-06",[],[[0,1,1,3],[1,0,1,1]]);
 assert.equal(m(r,"Ideal master-slave trials"),"2 / 2");assert.equal(m(r,"Level-sensitive multiple-toggle trials"),"1 / 2");
 assert.ok(a("PHYS6013-06",[],[[0,0,1,3],[1,0,1,1]]).issue);
});
test("SISO shift direction and PIPO unused output",()=>{
 assert.equal(m(a("PHYS6013-07",[0],[[5,1,10,1],[10,0,5,0]]),"Matching observed fields"),"4 / 4");
 assert.equal(m(a("PHYS6013-07",[1],[[5,12,12,-1],[12,0,0,-1]]),"Matching observed fields"),"2 / 2");
 assert.ok(a("PHYS6013-07",[1],[[5,12,12,0],[12,0,0,-1]]).issue);
});
test("counter stable output wraps modulo sixteen and records mismatches",()=>{
 const r=a("PHYS6013-08",[],[[0,1,1],[15,0,1]]);assert.equal(m(r,"Matching observed fields"),"3 / 4");assert.equal(r.rows[1][3],0);
});
test("batch 9 blank drafts have no results",()=>{
 for(const id of ["PHYS2011-06","PHYS3011-08","PHYS3012-02","PHYS5012-06","PHYS6012-02","PHYS6012-03","PHYS6013-05","PHYS6013-06","PHYS6013-07","PHYS6013-08"]){const t=templates[id],r=analyzeExperiment(t,newExperimentDraft(t));assert.ok(r.issue);assert.equal(r.rows.length,0);assert.equal(r.metrics.length,0);}
});
