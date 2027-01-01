import assert from "node:assert/strict";
import { test } from "node:test";
import { linearFit, parseReadings, parsePasted, axisRange } from "../src/utils/graph.ts";

const point = (x, y) => ({ x, y, dx: 0, dy: 0 });
const near = (a, b, tolerance = 1e-10) => assert.ok(Math.abs(a - b) <= tolerance * Math.max(Math.abs(b), 1e-100), `${a} != ${b}`);
test("linear fit recovers known slope and intercept", () => {
  const fit = linearFit([point(1, 5), point(2, 8), point(3, 11)]);
  near(fit.slope, 3); near(fit.intercept, 2); near(fit.r2, 1); near(fit.predict(4), 14);
});
test("scientific-scale fit", () => {
  const fit = linearFit([point(4e14, 1), point(5e14, 1.4), point(6e14, 1.8)]);
  near(fit.slope, 4e-15); near(fit.intercept, -0.6);
});
test("negative, horizontal and vertical data", () => {
  near(linearFit([point(1, 4), point(3, 0)]).slope, -2);
  const flat = linearFit([point(1, 2), point(2, 2)]);
  assert.equal(flat.slope, 0); assert.equal(flat.r2, null);
  assert.equal(linearFit([point(1, 2), point(1, 3)]), null);
  assert.equal(linearFit([point(1, 2)]), null);
});
test("blank and malformed rows do not become zero measurements", () => {
  const { points, invalid } = parseReadings([
    {x:"",y:"",dx:"",dy:""}, {x:"0",y:"2e-3",dx:"",dy:"0.1"},
    {x:"2",y:"",dx:"",dy:""}, {x:"1",y:"2",dx:"-1",dy:""},
    {x:"NaN",y:"2",dx:"",dy:""}]);
  assert.deepEqual(points, [{ x: 0, y: 0.002, dx: 0, dy: 0.1 }]);
  assert.deepEqual(invalid, [3,4,5]);
});
test("paste imports CSV and tab-separated observations, rejects incomplete rows", () => {
  assert.equal(parsePasted("1,2\n3,4,0.1,0.2").length, 2);
  assert.deepEqual(parsePasted("1\t2\t\t.1")[0], {x:"1",y:"2",dx:"",dy:".1"});
  assert.throws(() => parsePasted("1,\n3,4"));
});
test("axes enclose negative, constant and scientific-scale data", () => {
  for (const values of [[-4, -2], [0,0], [3,3], [1e-50,3e-50], [4e14,6e14]]) {
    const range = axisRange(values);
    assert.ok(range.min <= Math.min(...values) && range.max >= Math.max(...values));
    assert.ok(range.max > range.min && range.ticks.length >= 2 && range.ticks.length <= 12);
  }
});
