import { useState } from "react";
import { Search } from "lucide-react";
import ToolCard from "../components/tools/ToolCard";
import { tools } from "../data/tools";

export default function Tools() {
  const [query, setQuery] = useState("");
  const filtered = tools.filter(tool => (tool.title + " " + tool.description).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Lab Tools</h1>
          <p className="mt-2 text-slate-600">Choose an instrument or calculation tool for your practical.</p>
        </div>
        <label className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 shadow-sm focus-within:ring-2 focus-within:ring-blue-200">
          <Search size={20} className="shrink-0 text-slate-500" aria-hidden="true" />
          <span className="sr-only">Filter lab tools</span>
          <input type="search" className="w-full min-w-0 text-sm text-slate-900 outline-none" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a lab tool..." />
        </label>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(tool => <ToolCard key={tool.path} title={tool.title} description={tool.description} icon={<tool.icon size={26}/>} path={tool.path}/>)}
      </div>
      {!filtered.length && <p role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">No tools match your search.</p>}
    </section>
  );
}
