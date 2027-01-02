import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzePlanck, buildPlanckReport, newPlanckDraft, readPlanckDraft, savePlanckDraft, C, E, H_REFERENCE } from "../src/utils/planck.ts";

const close = (actual,expected,relative=1e-10) => assert.ok(Math.abs(actual-expected)<=Math.abs(expected)*relative,actual+" != "+expected);
// Synthetic fixture for tests only; no sample observations ship in the UI.
const synthetic = ["Red","Yellow","Green","Blue"].map((colour,i)=>{
  const wavelength=[650,590,530,460][i];
  const voltage=(H_REFERENCE/E)*C/(wavelength*1e-9)-0.8;
  return {colour,wavelength:String(wavelength),voltage:String(voltage)};
});
test("recovers h from wavelength/stopping potential pairs with scaled frequency",()=>{
  const a=analyzePlanck(synthetic);
  assert.equal(a.complete,true);assert.equal(a.errors.length,0);
  close(a.h,H_REFERENCE);close(a.slope,H_REFERENCE/E);
  close(a.workFunction,0.8);close(a.fit.r2,1);
  assert.ok(a.percentError<1e-9);
  close(a.observations[0].frequency,C/(650e-9));
  const report=buildPlanckReport({rows:synthetic,notes:"Instructor notes"},a);
  assert.match(report.result,/6\.62607e-34/);
  assert.match(report.procedure,/Instructor notes/);
  assert.match(report.observations,/Red\t650/);
});
test("blank, insufficient, duplicate or invalid readings cannot generate a result",()=>{
  assert.equal(analyzePlanck(newPlanckDraft().rows).h,null);
  assert.equal(analyzePlanck(synthetic.slice(0,3)).h,null);
  assert.equal(analyzePlanck(synthetic.map(r=>({...r,colour:"Red"}))).h,null);
  assert.equal(analyzePlanck(synthetic.map(r=>({...r,wavelength:"650"}))).h,null);
  for(const value of ["","-5","Infinity","0x12","abc"]){
    const rows=synthetic.map((r,i)=>i===0?{...r,wavelength:value}:r);
    const a=analyzePlanck(rows);assert.equal(a.h,null);assert.ok(a.errors.length);
  }
  const extra=[...synthetic,{colour:"Violet",wavelength:"400",voltage:""}];
  assert.equal(analyzePlanck(extra).h,null);
  assert.equal(analyzePlanck([...synthetic,{colour:"Violet",wavelength:"",voltage:""}]).complete,true);
});
test("negative, flat or nonphysical trends do not yield h; positive intercept flagged",()=>{
  assert.equal(analyzePlanck(synthetic.map((r,i)=>({...r,voltage:String(4-i)}))).h,null);
  assert.equal(analyzePlanck(synthetic.map(r=>({...r,voltage:"1"}))).h,null);
  const positiveIntercept=analyzePlanck(synthetic.map(r=>({...r,voltage:String(Number(r.voltage)+1)})));
  close(positiveIntercept.h,H_REFERENCE);assert.equal(positiveIntercept.workFunction,null);
});
test("automatic drafts persist raw values separately from manual entries",()=>{
  const map=new Map(), storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  assert.equal(readPlanckDraft(storage).rows[0].voltage,"");
  const draft={rows:synthetic,notes:"Measured in lab"};
  savePlanckDraft(draft,storage);assert.deepEqual(readPlanckDraft(storage),draft);
  assert.ok(!map.has("labmate.practical-report.v1.PHYS5012-02"));
  assert.throws(()=>readPlanckDraft({getItem:()=>JSON.stringify({rows:[],notes:""})}));
});
