import { ArrowUpRight, FolderOpen, LibraryBig } from "lucide-react";

const driveRoot = "https://drive.google.com/drive/folders/";
const allMaterials = `${driveRoot}1PlR-aDZtJ_NqvAGCHNdX21iyNNKse11n`;
const semesters = [
  "1IcYEnSksODfdaDylr5cyEXCWCqa8dvgJ",
  "1tRVYQLU7Xgt3TVjgiQne-m8TfAhYZWMY",
  "1LFJksp1u-Gc01Y1LdDceAt4zVmRXiZFk",
  "1TjIfg43EMyQV5LZydATQsbglW12FVuFh",
  "1QiRzEzo5hOMc0BDDrcVxdVw8THqIR5_1",
  "1pC-_oK_cMu9lfVSx2-hte14T8Hm-DPyf",
  "153xYImjW8gnvurYYs8Rtkv6ccdiP5YQA",
  "1uadgOrdyQMUUJBWAGr14e_XgXsHbG4kJ",
];

export default function Materials() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Materials</h1>
          <p className="mt-3 text-lg text-slate-600">
            Browse physics practicals and study resources by semester.
          </p>
        </div>
        <a
          href={allMaterials}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <LibraryBig size={20} aria-hidden="true" /> All materials
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {semesters.map((id, index) => (
          <a
            key={id}
            href={`${driveRoot}${id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            aria-label={`Open Semester ${index + 1} materials in Google Drive (new tab)`}
          >
            <div className="mb-5 inline-flex rounded-xl bg-blue-100 p-3 text-blue-600">
              <FolderOpen size={30} aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Semester {index + 1}</h2>
            <span className="mt-5 inline-flex items-center gap-2 font-medium text-blue-600">
              Open folder <ArrowUpRight size={18} aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
      <p className="mt-6 text-sm text-slate-500">Folders open in Google Drive in a new tab.</p>
    </section>
  );
}

