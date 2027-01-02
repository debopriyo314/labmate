import type { Practical } from "../data/practicals";

export const reportFields = ["aim","apparatus","theory","formula","procedure","observations","calculations","result","precautions"] as const;
export type Field = typeof reportFields[number];
export type Report = Record<Field, string>;
const storagePrefix = "labmate.practical-report.v1.";
export function blankReport(practical: Practical): Report {
  return {aim:practical.title,apparatus:"",theory:"",formula:"",procedure:"",observations:"",calculations:"",result:"",precautions:""};
}
export function fieldLabel(field: Field, practical: Practical) {
  if (practical.kind === "computational") {
    if (field === "apparatus") return "Software / requirements";
    if (field === "procedure") return "Algorithm / program";
    if (field === "observations") return "Inputs / output";
  }
  return ({aim:"Aim",apparatus:"Apparatus",theory:"Theory",formula:"Working formula",procedure:"Procedure (supervised lab notes)",observations:"Observations",calculations:"Calculations and error analysis",result:"Result",precautions:"Precautions / limitations"})[field];
}
export function readReport(practical: Practical, storage: Pick<Storage,"getItem">): Report {
  const raw = storage.getItem(storagePrefix + practical.id);
  if (!raw) return blankReport(practical);
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || !reportFields.every(k => typeof (value as Record<string,unknown>)[k] === "string")) throw new Error("Saved draft could not be read.");
  return Object.fromEntries(reportFields.map(k => [k,(value as Report)[k]])) as Report;
}
export function saveReport(practical: Practical, report: Report, storage: Pick<Storage,"setItem">) {
  storage.setItem(storagePrefix + practical.id, JSON.stringify(report));
}
export function reportText(practical: Practical, report: Report) {
  return [practical.title, "Semester " + practical.semester + " · " + practical.paper + " · " + practical.paperTitle,
    "University of Burdwan · Major Physics · syllabus pages " + practical.pages,
    ...reportFields.map(field => fieldLabel(field,practical) + "\n" + (report[field].trim() || "[Not completed]"))
  ].join("\n\n");
}
