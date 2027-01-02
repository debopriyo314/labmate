import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft,buildExperimentReport} from "../src/utils/experimentReports.ts";
const a=(id,p,rows)=>analyzeExperiment(templates[id],{parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const m=(r,name)=>{assert.equal(r.issue,undefined);return r.metrics.find(([k])=>k===name)?.[1];};
const near=(x,y,tol=1e-9)=>assert.ok(Math.abs(Number(x)-y)<=tol*Math.max(1,Math.abs(y)),x+" != "+y);
test("midpoint pi quadrature converges and validates integer N",()=>{
 const r=a("PHYS1011-11",[],[[10],[100],[1000]]);assert.ok(r.rows[2][2]<r.rows[1][2]&&r.rows[1][2]<r.rows[0][2]);near(r.rows[2][1],Math.PI,1e-7);assert.ok(a("PHYS1011-11",[],[[0]]).issue);
});
test("DFT and FFT agree for nontrivial input, including impulse and rejection",()=>{
 const r=a("PHYS5011-01",[],[[1],[0],[0],[0]]);assert.deepEqual(r.graph.points.map(p=>p.y),[1,1,1,1]);
 const q=a("PHYS5011-01",[],[[1],[2],[4],[3],[6],[2],[4],[1]]);near(m(q,"Maximum complex DFT–FFT difference"),0);near(q.graph.points[0].y,23);
 assert.ok(a("PHYS5011-01",[],[[1],[2],[3]]).issue);
});
test("matrix product uses row-by-column order",()=>{
 const r=a("PHYS5011-05",[],[[1,2,3,2,0,0],[0,1,4,0,3,0],[5,6,0,0,0,4]]);
 assert.equal(r.result,"Product AB:\n2  6  12\n0  3  16\n10  18  0");assert.ok(a("PHYS5011-05",[],[[1,2,3,4,5,6],[1,2,3,4,5,6]]).issue);
});
test("matrix inverse partial pivot and singular detection",()=>{
 const r=a("PHYS5011-06",[],[[0,1,0],[2,0,0],[0,0,4]]);near(m(r,"Maximum identity residual"),0);assert.equal(r.result,"Inverse matrix:\n0  0.5  0\n1  0  0\n0  0  0.25");
 assert.ok(a("PHYS5011-06",[],[[1,2,3],[1,2,3],[0,0,1]]).issue);
});
test("Hermitian Pauli matrices have ±1 eigenvalues; general and degenerate cases",()=>{
 for(const row of [[0,1,0,0],[0,0,-1,0],[1,0,0,-1]]){const r=a("PHYS5011-07",[],[row]);near(m(r,"Last λ+"),1);near(m(r,"Last λ−"),-1);}
 const r=a("PHYS5011-07",[],[[3,1,2,1],[2,0,0,2]]);near(r.rows[0][4],2+Math.sqrt(6));near(m(r,"Last λ+"),2);near(m(r,"Last λ−"),2);
 assert.match(r.result,/v\+/);
});
test("discrete gate comparison includes observed mismatches and rejects duplicate pairs",()=>{
 const rows=[[0,0,0,0,1],[0,1,0,1,1],[1,0,0,1,0],[1,1,1,1,0]];
 assert.equal(m(a("PHYS6013-01",[],rows),"Matching observed outputs"),"12 / 12");rows[0][2]=1;assert.equal(m(a("PHYS6013-01",[],rows),"Matching observed outputs"),"11 / 12");assert.ok(a("PHYS6013-01",[],[rows[0],rows[0],rows[2],rows[3]]).issue);
});
test("logic IC XOR and NOT require applicable input coverage",()=>{
 assert.equal(m(a("PHYS6013-02",[5],[[0,0,0],[0,1,1],[1,0,1],[1,1,0]]),"Matching observed outputs"),"4 / 4");
 assert.equal(m(a("PHYS6013-02",[2],[[0,0,1],[1,0,0]]),"Matching observed outputs"),"2 / 2");
 assert.ok(a("PHYS6013-02",[2],[[0,1,1],[1,0,0]]).issue);
});
test("half/full add and subtract truth tables",()=>{
 for(let k=0;k<4;k++){const rows=[0,1].flatMap(a=>[0,1].flatMap(b=>(k%2?[0,1]:[0]).map(c=>[a,b,c,a^b^c,Number(k<2?a+b+c>=2:a-b-c<0)])));
 assert.equal(m(a("PHYS6013-03",[k],rows),"Matching observed outputs"),2*rows.length+" / "+2*rows.length);}
 assert.ok(a("PHYS6013-03",[1],[[0,0,0,0,0],[0,1,0,1,0],[1,0,0,1,0],[1,1,0,0,1]]).issue);
});
test("four bit arithmetic carry and no-borrow convention",()=>{
 const r=a("PHYS6013-04",[],[[15,1,0,0,1],[0,1,1,15,0],[7,7,1,0,1]]);assert.equal(m(r,"Matching observed outputs"),"6 / 6");
 assert.ok(a("PHYS6013-04",[],[[15,1,0,0,1],[1,1,0,2,0]]).issue);
});
test("555 timing calculation uses kΩ µF to milliseconds",()=>{
 const h=Math.log(2)*3,l=Math.log(2)*2,p=Math.log(3)*4;
 const r=a("PHYS6013-09",[1,2,1,4,1],[[h,l,p]]);near(m(r,"Mean measured frequency (Hz)"),1000/(h+l));near(m(r,"Ideal frequency (Hz)"),1000/(h+l));near(m(r,"Ideal monostable pulse (ms)"),p);
});
test("new reports start blank and computational reports include pseudocode",()=>{
 for(const id of ["PHYS1011-11","PHYS5011-01","PHYS5011-05","PHYS5011-06","PHYS5011-07","PHYS6013-01","PHYS6013-02","PHYS6013-03","PHYS6013-04","PHYS6013-09"]){const t=templates[id],d=newExperimentDraft(t);assert.equal(analyzeExperiment(t,d).metrics.length,0);if(t.algorithm)assert.match(buildExperimentReport(t,d).procedure,/pseudocode/);}
});
