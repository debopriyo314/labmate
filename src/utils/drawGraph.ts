import { axisRange, formatNumber, linearFit } from "./graph";
import type { Reading } from "./graph";

export function drawGraph(canvas: HTMLCanvasElement, points: Reading[], title: string, xLabel: string, yLabel: string, mode: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = 1000, H = 625;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#0f172a"; ctx.textAlign = "center";
  ctx.font = "600 32px system-ui, sans-serif";
  ctx.fillText(title || "Experimental graph", W / 2, 46, W - 36);
  if (!points.length) {
    ctx.font = "24px system-ui, sans-serif"; ctx.fillStyle = "#64748b";
    ctx.fillText("Enter valid observations to plot a graph.", W / 2, H / 2);
    return;
  }
  const left = 138, right = W - 40, top = 88, bottom = H - 132;
  const fit = mode === "fit" ? linearFit(points) : null;
  const x = axisRange(points.flatMap(p => [p.x - p.dx, p.x + p.dx]));
  const xmin = Math.min(...points.map(p => p.x)), xmax = Math.max(...points.map(p => p.x));
  const yValues = points.flatMap(p => [p.y - p.dy, p.y + p.dy]);
  if (fit) yValues.push(fit.predict(xmin), fit.predict(xmax));
  const y = axisRange(yValues);
  const tickText = (v: number, range: ReturnType<typeof axisRange>) => {
    const relative = Math.abs(v) / (range.max - range.min);
    return Number(v.toPrecision(Math.min(15, Math.max(6, Math.ceil(Math.log10(relative || 1)) + 3)))).toString();
  };
  const px = (v: number) => left + (v - x.min) / (x.max - x.min) * (right - left);
  const py = (v: number) => bottom - (v - y.min) / (y.max - y.min) * (bottom - top);
  const line = (a: number, b: number, c: number, d: number) => {
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
  };
  ctx.lineWidth = 1; ctx.strokeStyle = "#e2e8f0";
  ctx.font = "20px system-ui, sans-serif"; ctx.fillStyle = "#334155";
  for (const v of x.ticks) {
    line(px(v), top, px(v), bottom);
    ctx.textAlign = "center"; ctx.fillText(tickText(v, x), px(v), bottom + 29, (right - left) / Math.max(1, x.ticks.length - 1) - 8);
  }
  for (const v of y.ticks) {
    line(left, py(v), right, py(v));
    ctx.textAlign = "right"; ctx.fillText(tickText(v, y), left - 12, py(v) + 7, 90);
  }
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.font = "600 24px system-ui, sans-serif"; ctx.fillStyle = "#0f172a"; ctx.textAlign = "center";
  ctx.fillText(xLabel || "X", (left + right) / 2, bottom + 69, right - left);
  ctx.save(); ctx.translate(24, (top + bottom) / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText(yLabel || "Y", 0, 0, bottom - top); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(left, top, right - left, bottom - top); ctx.clip();
  if (fit) {
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
    line(px(xmin), py(fit.predict(xmin)), px(xmax), py(fit.predict(xmax)));
  } else if (mode === "connect") {
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y)));
    ctx.stroke();
  }
  for (const p of points) {
    const a = px(p.x), b = py(p.y);
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2;
    if (p.dx) {
      const lo = px(p.x - p.dx), hi = px(p.x + p.dx);
      line(lo, b, hi, b); line(lo, b - 6, lo, b + 6); line(hi, b - 6, hi, b + 6);
    }
    if (p.dy) {
      const lo = py(p.y - p.dy), hi = py(p.y + p.dy);
      line(a, lo, a, hi); line(a - 6, lo, a + 6, lo); line(a - 6, hi, a + 6, hi);
    }
    ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.arc(a, b, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#334155"; ctx.font = "18px system-ui, sans-serif"; ctx.textAlign = "center";
  if (fit) {
    ctx.fillText("y = " + formatNumber(fit.slope) + "x " + (fit.intercept < 0 ? "− " : "+ ") + formatNumber(Math.abs(fit.intercept)) + "   |   R² = " + (fit.r2 === null ? "undefined" : formatNumber(fit.r2)), W / 2, H - 42, W - 40);
  }
  ctx.fillText(fit ? "Blue dots: observations  •  Red line: least-squares fit  •  Bars: ± uncertainty" : "Blue dots: observations  •  Bars: ± uncertainty", W / 2, H - 22, W - 40);
}
