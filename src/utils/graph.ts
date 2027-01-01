export type Reading = { x: number; y: number; dx: number; dy: number };
export type InputReading = { x: string; y: string; dx: string; dy: string };
export const emptyReading = (): InputReading => ({ x: "", y: "", dx: "", dy: "" });
export const fields = ["x", "y", "dx", "dy"] as const;
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function readNumber(value: string) {
  if (!numeric.test(value.trim())) return NaN;
  const n = Number(value);
  if (n === 0 && /[1-9]/.test(value.trim().split(/e/i)[0])) return NaN;
  return Number.isFinite(n) && Math.abs(n) <= 1e100 && (n === 0 || Math.abs(n) >= 1e-100) ? n : NaN;
}

export function parseReadings(rows: InputReading[]) {
  const points: Reading[] = [];
  const invalid: number[] = [];
  rows.forEach((row, index) => {
    if (fields.every((field) => !row[field].trim())) return;
    const x = readNumber(row.x), y = readNumber(row.y);
    const dx = row.dx.trim() ? readNumber(row.dx) : 0;
    const dy = row.dy.trim() ? readNumber(row.dy) : 0;
    if (![x, y, dx, dy].every(Number.isFinite) || dx < 0 || dy < 0) invalid.push(index + 1);
    else points.push({ x, y, dx, dy });
  });
  return { points, invalid };
}

export function linearFit(points: Reading[]) {
  if (points.length < 2) return null;
  const n = points.length;
  const meanX = points.reduce((sum, p) => sum + p.x / n, 0);
  const meanY = points.reduce((sum, p) => sum + p.y / n, 0);
  const sx = Math.max(...points.map(p => Math.abs(p.x - meanX)));
  const sy = Math.max(...points.map(p => Math.abs(p.y - meanY))) || 1;
  if (!sx || !points.some(p => p.x !== points[0].x)) return null;
  let xx = 0, xy = 0, yy = 0;
  for (const p of points) {
    const x = (p.x - meanX) / sx, y = (p.y - meanY) / sy;
    xx += x * x; xy += x * y; yy += y * y;
  }
  const normalizedSlope = xy / xx;
  const slope = normalizedSlope * (sy / sx);
  const predict = (x: number) => meanY + normalizedSlope * ((x - meanX) / sx) * sy;
  const intercept = predict(0);
  const r2 = yy > 0 && points.some(p => p.y !== points[0].y) ? Math.min(1, Math.max(0, xy * xy / (xx * yy))) : null;
  return { slope, intercept, r2, predict };
}

export function axisRange(values: number[]) {
  let low = Math.min(...values), high = Math.max(...values);
  if (low === high) {
    const delta = Math.abs(low) * 0.2 || 1;
    low -= delta; high += delta;
  } else {
    const padding = Math.max((high - low) * 0.08, Math.max(Math.abs(low), Math.abs(high)) * 1e-9);
    low -= padding; high += padding;
  }
  const rough = (high - low) / 6;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find(v => v * base >= rough) ?? 10) * base;
  const min = Math.floor(low / step) * step, max = Math.ceil(high / step) * step;
  const count = Math.round((max - min) / step);
  return { min, max, ticks: Array.from({ length: count + 1 }, (_, i) => (Math.round(min / step) + i) * step) };
}

export function formatNumber(n: number) {
  if (n === 0) return "0";
  return Number(n.toPrecision(6)).toString();
}

export function parsePasted(text: string): InputReading[] {
  const lines = text.trim().split(/\r?\n/).filter(line => line.trim());
  if (!lines.length || lines.length > 500) throw new Error("Paste between 1 and 500 rows.");
  return lines.map((line, index) => {
    const parts = (line.includes("\t") ? line.split("\t") : line.includes(",") ? line.split(",") : line.trim().split(/\s+/)).map(v => v.trim());
    if (parts.length < 2 || parts.length > 4) throw new Error("Row " + (index + 1) + " needs 2–4 columns: x, y, ±x, ±y.");
    const [x, y, dx = "", dy = ""] = parts;
    const row = { x, y, dx, dy };
    if (parseReadings([row]).points.length !== 1) throw new Error("Check the numbers in row " + (index + 1) + ".");
    return row;
  });
}
