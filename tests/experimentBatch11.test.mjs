import {test} from "node:test";
import assert from "node:assert/strict";
import {experimentTemplates as templates,analyzeExperiment,newExperimentDraft,buildExperimentReport} from "../src/utils/experimentReports.ts";
import {practicals} from "../src/data/practicals.ts";
import {PLANCK_ID} from "../src/utils/planck.ts";
const a=(id,p,rows)=>analyzeExperiment(templates[id],{parameters:p.map(String),rows:rows.map(r=>r.map(String)),notes:""});
const m=(r,k)=>{assert.equal(r.issue,undefined);return r.metrics.find(([x])=>x===k)?.[1];};
const near=(x,y,t=1e-5)=>assert.ok(Math.abs(Number(x)-y)<=Math.max(Math.abs(y)*t,1e-9),x+" != "+y);
test("series voltage step covers under-, critical and overdamping",()=>{
 for(const [R,regime] of [[10,"Underdamped"],[200,"Critical"],[400,"Overdamped"]]){const r=a("PHYS5011-02",[R,100,10,5],[[0],[10000]]);assert.equal(m(r,"Damping regime"),regime);near(m(r,"Last charge (µC)"),50);near(m(r,"Last current (mA)"),0);}
 const start=a("PHYS5011-02",[10,100,10,5],[[0]]);near(m(start,"Last charge (µC)"),0);near(m(start,"Last current (mA)"),0);
});
test("free series LCR preserves initial charge and current; LC free oscillation",()=>{
 const r=a("PHYS5011-04",[0,100,10,10,2],[[0]]);near(m(r,"Last charge (µC)"),10);near(m(r,"Last current (mA)"),2);
 const q=a("PHYS5011-04",[0,100,10,10,0],[[0],[Math.PI]]);near(m(q,"Last charge (µC)"),-10);near(m(q,"Last current (mA)"),0);
});
test("Jacobi inertia eigenpairs and physical constraints",()=>{
 const r=a("PHYS5011-08",[],[[3,3,4,1,0,0]]);near(m(r,"Last principal moment 1 (kg·m²)"),2);near(m(r,"Last principal moment 2 (kg·m²)"),4);near(m(r,"Last principal moment 3 (kg·m²)"),4);near(m(r,"Relative eigenpair residual"),0);
 assert.ok(a("PHYS5011-08",[],[[1,1,10,0,0,0]]).issue);
});
test("finite commutator approaches continuum on resolved Gaussian",()=>{
 const r=a("PHYS5011-09",[10,1],[[40],[100],[200]]);assert.ok(r.graph.points[2].y<r.graph.points[1].y&&r.graph.points[1].y<r.graph.points[0].y);assert.equal(m(r,"Finite matrix commutator trace"),"0");
});
test("variational hydrogenic family samples minimum",()=>{const r=a("PHYS5011-10",[1],[[.5],[1],[1.5]]);near(m(r,"Best sampled energy (Hartree)"),-.5);near(m(r,"Best sampled exponent (bohr⁻¹)"),1);});
test("Euclidean and spherical geodesic distances; ambiguous antipodes",()=>{
 near(m(a("PHYS5011-11",[0,1],[[0,0,3,4]]),"Last geodesic distance"),5);
 near(m(a("PHYS5011-11",[1,2],[[0,0,0,90]]),"Last geodesic distance"),Math.PI);
 assert.ok(a("PHYS5011-11",[1,1],[[0,0,0,180]]).issue);
});
test("hydrogen numerical ground and first excited energies and excited node",()=>{
 const r=a("PHYS6011-01",[20,600,2],[[0],[1],[2]]),K=1973**2/(2*511e3),E=-(3.795**4)/(4*K);
 near(m(r,"Ground energy (eV)"),E,1e-3);near(m(r,"First excited energy (eV)"),E/4,1e-3);
 const sign=r.graph.points.filter(p=>Math.abs(p.y)>1e-5).map(p=>Math.sign(p.y));assert.equal(sign.filter((s,i)=>i&&s!==sign[i-1]).length,1);
 assert.ok(Number(m(r,"Ground grid-refinement change (eV)"))>0);
});
test("Coulomb ground state, boundary conditions and grid refinement",()=>{
 const r=a("PHYS6011-02",[20,600],[[0],[1],[20]]),q=a("PHYS6011-02",[20,300],[[0],[1],[20]]);
 near(m(r,"Ground energy (eV)"),-13.6,.002);assert.equal(r.graph.points[0].y,0);assert.equal(r.graph.points.at(-1).y,0);
 assert.ok(Number(m(r,"Ground grid-refinement change (eV)"))<Number(m(q,"Ground grid-refinement change (eV)")));
 assert.ok(a("PHYS6011-02",[20,600],[[21]]).issue);
});
test("screened Coulomb grounds less negative than unscreened, longer screening increases binding",()=>{
 const x=a("PHYS6011-03",[20,600,3],[[0],[1]]),y=a("PHYS6011-03",[20,600,7],[[0],[1]]);
 assert.ok(Number(m(x,"Ground energy (eV)"))>Number(m(y,"Ground energy (eV)")));assert.ok(Number(m(y,"Ground energy (eV)"))> -13.6);
});
test("Morse conventions are explicit; conversion and refinement",()=>{
 const p=[2,600,.755501,1.44,.131349],r=a("PHYS6011-04",[...p,1],[[0],[.2]]),s=a("PHYS6011-04",[...p,2],[[0],[.2]]);
 near(Number(m(r,"Ground energy (eV)"))/1e6,Number(m(r,"Ground energy (MeV)")),1e-5);
 assert.ok(Number(m(s,"Ground energy (eV)"))<Number(m(r,"Ground energy (eV)")));assert.equal(m(r,"Potential convention B"),"1");
});
test("every one of 106 catalogue entries has a template or dedicated Planck report",()=>{
 assert.equal(practicals.length,106);assert.equal(Object.keys(templates).length,105);assert.equal(templates[PLANCK_ID],undefined);
 assert.deepEqual(new Set([...Object.keys(templates),PLANCK_ID]),new Set(practicals.map(p=>p.id)));
 for(const p of practicals.filter(p=>p.kind==="computational")){const t=templates[p.id];assert.ok(t.algorithm,p.id);assert.match(buildExperimentReport(t,newExperimentDraft(t)).procedure,/pseudocode/);}
});
