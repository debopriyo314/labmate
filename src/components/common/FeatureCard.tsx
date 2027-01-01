import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

type FeatureCardProps = { title: string; description: string; icon: ReactNode; path: string };
const tones: Record<string, string> = {
  "/tools": "bg-blue-50 text-blue-700",
  "/formula-book": "bg-violet-50 text-violet-700",
  "/materials": "bg-teal-50 text-teal-700",
  "/records": "bg-amber-50 text-amber-700",
};

export default function FeatureCard({ title, description, icon, path }: FeatureCardProps) {
  return (
    <Link to={path} className="labmate-card group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
      <div className="mb-6 flex items-center justify-between">
        <div className={"flex size-12 items-center justify-center rounded-xl " + (tones[path] || "bg-blue-50 text-blue-700")}>{icon}</div>
        <ArrowUpRight size={20} aria-hidden="true" className="text-slate-400 transition group-hover:text-blue-600" />
      </div>
      <h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
    </Link>
  );
}
