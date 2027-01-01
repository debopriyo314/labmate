import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

type ToolCardProps = { title: string; description: string; icon: ReactNode; path: string };
export default function ToolCard({ title, description, icon, path }: ToolCardProps) {
  const featured = path === "/tools/graph-plotter";
  return (
    <Link to={path} className={"group flex h-full flex-col rounded-2xl border p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 sm:p-6 " + (featured ? "border-blue-200 bg-gradient-to-br from-blue-50 to-white" : "border-slate-200 bg-white")}>
      <div className="mb-5 flex items-center justify-between">
        <div className={"flex size-12 items-center justify-center rounded-xl " + (featured ? "bg-blue-600 text-white" : "bg-slate-100 text-blue-700")}>{icon}</div>
        <ArrowUpRight size={20} aria-hidden="true" className="text-slate-400 transition group-hover:text-blue-600"/>
      </div>
      <h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
    </Link>
  );
}
