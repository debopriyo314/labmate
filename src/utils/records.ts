import { parseReadings } from "./graph.ts";
import type { InputReading } from "./graph.ts";

export const STORAGE_KEY = "labmate.records.v1";
export const MAX_RECORDS = 300;
export const toolNames = {
  vernier: "Vernier Calculator",
  "screw-gauge": "Screw Gauge",
  dms: "DMS Calculator",
  "percentage-error": "Percentage Error",
  scientific: "Scientific Calculator",
  "unit-converter": "Unit Converter",
  "graph-plotter": "Graph Plotter",
} as const;
export type Tool = keyof typeof toolNames;
export type GraphSnapshot = { rows: InputReading[]; title: string; xLabel: string; yLabel: string; mode: "fit" | "scatter" | "connect"; isExample: boolean };
type Base = { id: string; title: string; createdAt: string; detail: string; result: string };
export type CalculationRecord = Base & { kind: "calculation"; tool: Exclude<Tool, "graph-plotter"> };
export type GraphRecord = Base & { kind: "graph"; tool: "graph-plotter"; graph: GraphSnapshot };
export type LabRecord = CalculationRecord | GraphRecord;
export type NewRecord = Omit<CalculationRecord, "id" | "createdAt"> | Omit<GraphRecord, "id" | "createdAt">;
type StorageLike = Pick<Storage, "getItem" | "setItem">;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const string = (v: unknown, max: number, nonempty = false): v is string => typeof v === "string" && v.length <= max && (!nonempty || !!v.trim());

function validGraph(value: unknown): value is GraphSnapshot {
  if (!isObject(value) || !string(value.title, 100) || !string(value.xLabel, 60) || !string(value.yLabel, 60) ||
      !["fit", "scatter", "connect"].includes(String(value.mode)) || typeof value.isExample !== "boolean" ||
      !Array.isArray(value.rows) || !value.rows.length || value.rows.length > 500) return false;
  if (!value.rows.every(row => isObject(row) && ["x", "y", "dx", "dy"].every(key => string(row[key], 256)))) return false;
  const data = parseReadings(value.rows as InputReading[]);
  return !!data.points.length && !data.invalid.length;
}

export function isLabRecord(value: unknown): value is LabRecord {
  if (!isObject(value) || !string(value.id, 100, true) || !string(value.title, 100, true) ||
      !string(value.createdAt, 40, true) || !Number.isFinite(Date.parse(value.createdAt)) ||
      !string(value.detail, 2000, true) || !string(value.result, 2000, true) ||
      typeof value.tool !== "string" || !Object.hasOwn(toolNames, value.tool)) return false;
  if (value.kind === "graph") return value.tool === "graph-plotter" && validGraph(value.graph);
  return value.kind === "calculation" && value.tool !== "graph-plotter";
}

export function validateRecords(value: unknown): LabRecord[] {
  if (!Array.isArray(value) || value.length > MAX_RECORDS || !value.every(isLabRecord)) throw new Error("The records data is invalid or exceeds the 300-record limit.");
  if (new Set(value.map(r => r.id)).size !== value.length) throw new Error("The records contain duplicate IDs.");
  return value;
}

export function readRecords(storage: StorageLike = window.localStorage): LabRecord[] {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return [];
  try { return validateRecords(JSON.parse(raw)); }
  catch { throw new Error("Saved records could not be read. Existing data has not been changed."); }
}

function writeRecords(records: LabRecord[], storage: StorageLike) {
  const checked = validateRecords(records);
  try { storage.setItem(STORAGE_KEY, JSON.stringify(checked)); }
  catch { throw new Error("Unable to save records. Browser storage may be full or disabled. Export or remove records and try again."); }
  return checked;
}

export function addRecord(record: NewRecord, storage: StorageLike = window.localStorage) {
  const records = readRecords(storage);
  if (records.length >= MAX_RECORDS) throw new Error("The 300-record limit has been reached. Export or delete records before saving more.");
  const entry: LabRecord = { ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  if (!isLabRecord(entry)) throw new Error("This result cannot be saved because its data is invalid or too long.");
  writeRecords([entry, ...records], storage);
  return entry;
}

export function renameRecord(id: string, title: string, storage: StorageLike = window.localStorage) {
  const name = title.trim();
  if (!name || name.length > 100) throw new Error("Enter a name from 1 to 100 characters.");
  const records = readRecords(storage);
  if (!records.some(record => record.id === id)) throw new Error("This record no longer exists.");
  return writeRecords(records.map(record => record.id === id ? { ...record, title: name } : record), storage);
}

export function deleteRecord(id: string, storage: StorageLike = window.localStorage) {
  return writeRecords(readRecords(storage).filter(record => record.id !== id), storage);
}

export function clearRecords(storage: StorageLike = window.localStorage) {
  return writeRecords([], storage);
}

export function exportRecords(records: LabRecord[]) {
  return JSON.stringify({ format: "labmate-records", version: 1, records: validateRecords(records) }, null, 2);
}

export function decodeBackup(text: string): LabRecord[] {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error("The file is not valid JSON."); }
  if (!isObject(parsed) || parsed.format !== "labmate-records" || parsed.version !== 1) throw new Error("Select a valid LabMate records backup.");
  return validateRecords(parsed.records);
}

export function importRecords(text: string, storage: StorageLike = window.localStorage) {
  const imported = decodeBackup(text);
  const existing = readRecords(storage);
  const existingIds = new Set(existing.map(record => record.id));
  const additions = imported.filter(record => !existingIds.has(record.id));
  const combined = [...existing, ...additions].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (combined.length > MAX_RECORDS) throw new Error("Import would exceed the 300-record limit. Nothing has changed.");
  return { records: writeRecords(combined, storage), added: additions.length, skipped: imported.length - additions.length };
}
