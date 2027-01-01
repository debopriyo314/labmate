import assert from "node:assert/strict";
import test from "node:test";
import { addRecord, readRecords, renameRecord, deleteRecord, clearRecords, exportRecords, importRecords, STORAGE_KEY, MAX_RECORDS } from "../src/utils/records.ts";
const memory = () => {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
};
const calc = { kind: "calculation", tool: "vernier", title: "Vernier Calculator", detail: "MSR: 5 mm; VSR: 2", result: "5.02 mm" };
const graph = {kind:"graph",tool:"graph-plotter",title:"Ohm's law",detail:"2 observations",result:"Slope: 2",graph:{rows:[{x:"1",y:"2",dx:"0.1",dy:"0.2"},{x:"2",y:"4",dx:"",dy:""}],title:"Ohm's law",xLabel:"Current (A)",yLabel:"Voltage (V)",mode:"fit",isExample:false}};
test("save and reload calculator and graph records without changing observation strings", () => {
  const storage = memory();
  const a = addRecord(calc, storage), b = addRecord(graph, storage);
  assert.equal(readRecords(storage)[0].id,b.id);
  assert.deepEqual(readRecords(storage)[0].graph, graph.graph);
  assert.notEqual(a.id,b.id);
});
test("rename, delete, and clear", () => {
  const storage = memory(), saved=addRecord(calc, storage);
  assert.equal(renameRecord(saved.id," Trial 1 ",storage)[0].title,"Trial 1");
  assert.throws(()=>renameRecord(saved.id," ",storage));
  assert.deepEqual(deleteRecord(saved.id,storage),[]);
  addRecord(graph,storage); clearRecords(storage); assert.deepEqual(readRecords(storage),[]);
});
test("backup restore merges without overwriting or duplicating existing records", () => {
  const source=memory(), target=memory(); const saved=addRecord(graph,source);
  const backup=exportRecords(readRecords(source));
  assert.equal(importRecords(backup,target).added,1);
  renameRecord(saved.id,"Renamed",target);
  assert.equal(importRecords(backup,target).skipped,1);
  assert.equal(readRecords(target)[0].title,"Renamed");
});
test("invalid and corrupt data are rejected without overwriting storage", () => {
  const storage=memory();
  assert.throws(()=>importRecords("{}",storage)); assert.throws(()=>addRecord({...graph,graph:{...graph.graph,rows:[{x:"1",y:"no",dx:"",dy:""}]}},storage));
  assert.deepEqual(readRecords(storage),[]);
  storage.setItem(STORAGE_KEY,"not-json"); assert.throws(()=>addRecord(calc,storage)); assert.equal(storage.getItem(STORAGE_KEY),"not-json");
});
test("full storage rejects save without evicting old entries", () => {
  const storage=memory(); const saved=addRecord(calc,storage);
  storage.setItem(STORAGE_KEY,JSON.stringify(Array.from({length:MAX_RECORDS},(_,i)=>({...saved,id:String(i)}))));
  assert.throws(()=>addRecord(calc,storage),/limit/); assert.equal(readRecords(storage).length,MAX_RECORDS);
});
test("storage write failure is reported", () => {
  const storage={getItem:()=>null,setItem:()=>{throw new Error("quota")}};
  assert.throws(()=>addRecord(calc,storage),/Unable to save/);
});
