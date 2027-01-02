import { test } from "node:test";
import assert from "node:assert/strict";
import { practicals } from "../src/data/practicals.ts";
import { blankReport, reportFields, fieldLabel, readReport, saveReport, reportText } from "../src/utils/practicalReports.ts";

test("catalogue includes 106 unique major entries in 13 papers", () => {
  assert.equal(practicals.length, 106);
  assert.equal(new Set(practicals.map(p => p.id)).size,106);
  assert.equal(new Set(practicals.map(p => p.paper)).size,13);
  assert.deepEqual([1,2,3,4,5,6].map(n=>practicals.filter(p=>p.semester===n).length),[11,8,20,14,26,27]);
  assert.equal(practicals.filter(p=>p.kind==="computational").length,30);
  assert.ok(practicals.every(p=>p.paper.startsWith("PHYS") && p.pages && p.title));
});
test("drafts are isolated, start without fabricated readings, and reopen",()=>{
  const map=new Map();
  const storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};
  const p=practicals[0], q=practicals[1];
  let r=readReport(p,storage);
  assert.deepEqual(r,blankReport(p));
  assert.equal(r.observations,"");
  assert.equal(r.result,"");
  r.observations="My input and output";
  saveReport(p,r,storage);
  assert.deepEqual(readReport(p,storage),r);
  assert.equal(readReport(q,storage).observations,"");
  assert.ok(reportText(p,r).includes("My input and output"));
  assert.ok(reportText(p,r).includes("[Not completed]"));
  assert.equal(fieldLabel("procedure",p),"Algorithm / program");
  assert.equal(reportFields.length,9);
  assert.throws(()=>readReport(p,{getItem:()=>"{broken"}));
});
