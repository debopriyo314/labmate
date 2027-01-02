import { linearFit } from "./graph.ts";
import type { Reading } from "./graph.ts";
import type { Report } from "./practicalReports.ts";

export const PLANCK_ID = "PHYS5012-02";
export const C = 299792458;
export const E = 1.602176634e-19;
export const H_REFERENCE = 6.62607015e-34;
export const FREQUENCY_SCALE = 1e14;
export const MAX_PLANCK_ROWS = 12;
export type PlanckRow = { colour: string; wavelength: string; voltage: string };
export type PlanckDraft = { rows: PlanckRow[]; notes: string };
export const emptyPlanckRow = (colour = ""): PlanckRow => ({colour,wavelength:"",voltage:""});
export const newPlanckDraft = (): PlanckDraft => ({rows:["Red","Yellow","Green","Blue"].map(emptyPlanckRow),notes:""});

const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function number(input: string) {
  const value = input.trim();
  const n = Number(value);
  return numberPattern.test(value) && Number.isFinite(n) ? n : NaN;
}
export function frequencyFromWavelength(input:string) {
  const wavelength=number(input);
  return wavelength>=1 && wavelength<=1e7 ? C/(wavelength*1e-9) : null;
}
export function analyzePlanck(rows: PlanckRow[]) {
  const observations: {colour:string; wavelength:number; voltage:number; frequency:number}[] = [];
  const errors: string[] = [];
  rows.forEach((row,i) => {
    if (!row.wavelength.trim() && !row.voltage.trim()) return;
    const wavelength = number(row.wavelength), voltage = number(row.voltage);
    const frequency=frequencyFromWavelength(row.wavelength);
    // Broad numeric bounds keep graph arithmetic well conditioned; these are not expected experimental values.
    if (!row.colour.trim() || frequency===null || !(voltage >= 0 && voltage <= 1e6)) {
      errors.push("Row "+(i+1)+": enter a colour, wavelength in nm (1–10,000,000), and nonnegative stopping-potential magnitude in V (up to 1,000,000).");
      return;
    }
    observations.push({colour:row.colour.trim(), wavelength, voltage, frequency});
  });
  const points: Reading[] = observations.map(o=>({x:o.frequency/FREQUENCY_SCALE,y:o.voltage,dx:0,dy:0}));
  const distinctColours = new Set(observations.map(o=>o.colour.toLowerCase())).size;
  const distinctFrequencies = new Set(observations.map(o=>o.frequency)).size;
  const complete = !errors.length && distinctColours >= 4 && distinctFrequencies >= 4;
  const fit = complete ? linearFit(points) : null;
  let issue = "";
  if (errors.length) issue = "Correct incomplete or invalid rows before calculating.";
  else if (!complete) issue = "Enter measured stopping potentials and wavelengths for at least four different colours and wavelengths.";
  else if (!fit || !Number.isFinite(fit.slope) || fit.slope <= 0) issue = "The fitted slope is not positive. Review the measured values, units and stopping-potential convention; no Planck constant is reported.";
  const slope = fit ? fit.slope/FREQUENCY_SCALE : null;
  const candidate = slope === null ? NaN : E*slope;
  const h = !issue && Number.isFinite(candidate) && candidate > 0 ? candidate : null;
  const percentError = h === null ? null : Math.abs(h-H_REFERENCE)/H_REFERENCE*100;
  const workFunction = h !== null && fit && fit.intercept <= 0 ? -fit.intercept : null;
  return {observations,points,errors,complete,fit,slope,h,percentError,workFunction,issue};
}
export type PlanckAnalysis = ReturnType<typeof analyzePlanck>;
export const scientific = (value:number) => value.toExponential(5);
const short = (value:number) => Number(value.toPrecision(6)).toString();
export const planckTableHeaders = ["LED colour","Wavelength λ (nm)","Frequency ν (Hz)","Stopping potential V₀ (V)"];
export function planckTable(analysis:PlanckAnalysis) {
  return analysis.observations.map(o=>[o.colour,short(o.wavelength),scientific(o.frequency),short(o.voltage)]);
}
export function buildPlanckReport(draft:PlanckDraft, analysis=analyzePlanck(draft.rows)):Report {
  const {h,fit,slope,percentError,workFunction,issue} = analysis;
  const valid=h!==null && fit!==null && slope!==null && percentError!==null;
  return {
    aim:"Determine Planck’s constant from a plot of photocell stopping potential V₀ against incident light frequency ν using at least four different LED colours.",
    apparatus:"Photocell apparatus, adjustable-frequency light source (at least four LED colours), and voltage measurement arrangement approved by the laboratory. Confirm the actual apparatus with your instructor.",
    theory:"The photoelectric effect transfers energy hν from a photon to an electron. The maximum kinetic energy of an emitted electron is hν − φ, where φ is the photocathode work function. The magnitude of the stopping potential satisfies eV₀ = hν − φ. A plot of V₀ versus ν is linear in the ideal model and its slope is h/e. The intercept is −φ/e.",
    formula:"ν = c/λ (convert nm to m)\nV₀ = (h/e)ν − φ/e\nGraph scale: x = ν/(10¹⁴ Hz). The fitted slope mₓ in V per scaled unit gives h = e × mₓ/10¹⁴.\ne = 1.602176634 × 10⁻¹⁹ C; c = 299792458 m/s.\nPercentage error = |h − h_ref|/h_ref × 100%, with h_ref = 6.62607015 × 10⁻³⁴ J·s.",
    procedure:"Data analysis: use the actual recorded photocell stopping-potential magnitudes and corresponding wavelengths. Convert wavelengths to frequencies, plot V₀ against frequency and perform an unweighted linear regression. Calculate h from the slope and compare it with the defined SI value."+(draft.notes.trim()?"\n\nSupervised lab notes:\n"+draft.notes.trim():"\n\nApparatus-specific procedure: add your instructor-approved lab notes."),
    observations:[planckTableHeaders.join("\t"),...planckTable(analysis).map(row=>row.join("\t"))].join("\n")+(analysis.errors.length?"\nInvalid/incomplete rows excluded; correct them before calculating.":""),
    calculations: valid ? [
      "Fit: V₀ = "+short(fit.slope)+" × [ν/(10¹⁴ Hz)] "+(fit.intercept<0?"− ":"+ ")+short(Math.abs(fit.intercept)),
      "Slope (SI) = "+scientific(slope)+" V·s",
      "h = (1.602176634 × 10⁻¹⁹ C) × ("+scientific(slope)+" V·s) = "+scientific(h)+" J·s",
      "R² = "+(fit.r2===null?"undefined":short(fit.r2)),
      "Percentage error = "+short(percentError)+"%",
      workFunction===null?"Positive fitted intercept: the ideal-model work function is not physically positive. Review systematic effects.":"Work function from intercept (ideal model) = "+short(workFunction)+" eV."
    ].join("\n") : issue || "No valid positive slope is available.",
    result:valid?"Experimental Planck constant h = "+scientific(h)+" J·s; percentage error = "+short(percentError)+"%.":"Not determined from the entered readings.",
    precautions:"Use photocell stopping potentials, not LED forward voltages; these are different measurements. Enter wavelength in nm and stopping-potential magnitude in volts. Use only real measured readings. The fit is unweighted; percentage error is not measurement uncertainty. LED spectral width, calibration and systematic effects may influence the result. Follow the approved laboratory method and safety guidance."
  };
}
const key = "labmate.automated-report.v1."+PLANCK_ID;
export function readPlanckDraft(storage:Pick<Storage,"getItem">):PlanckDraft {
  const raw=storage.getItem(key);
  if (!raw) return newPlanckDraft();
  const d=JSON.parse(raw) as PlanckDraft;
  if (!d || typeof d.notes!=="string" || d.notes.length>24000 || !Array.isArray(d.rows) || d.rows.length<4 || d.rows.length>MAX_PLANCK_ROWS || d.rows.some(r=>!r || typeof r.colour!=="string" || r.colour.length>60 || typeof r.wavelength!=="string" || r.wavelength.length>60 || typeof r.voltage!=="string" || r.voltage.length>60)) throw new Error("Saved automated report could not be read.");
  return d;
}
export function savePlanckDraft(draft:PlanckDraft, storage:Pick<Storage,"setItem">) {
  storage.setItem(key,JSON.stringify(draft));
}
