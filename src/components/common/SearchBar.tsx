import { useMemo, useState } from "react";
import { Search, Calculator, FileText, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { searchData } from "../../data/searchData";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return searchData.filter(item => item.title.toLowerCase().includes(q) || item.keywords.some(keyword => keyword.toLowerCase().includes(q)));
  }, [query]);
  function open(path: string) {
    navigate(path); setQuery("");
  }
  return (
    <div className="relative z-10 mt-7 w-full text-left text-slate-900">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm focus-within:ring-2 focus-within:ring-sky-400">
        <Search size={21} className="shrink-0 text-slate-500" aria-hidden="true" />
        <input type="search" aria-label="Search LabMate" value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === "Escape") setQuery(""); if (e.key === "Enter" && results[0]) open(results[0].path); }}
          placeholder="Search tools, formulas, materials..." className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500 sm:text-base [&::-webkit-search-cancel-button]:hidden"/>
        {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={17}/></button>}
      </div>
      {query.trim() && <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        {results.length ? results.slice(0, 8).map(item => {
          const Icon = item.type === "calculator" ? Calculator : FileText;
          return <button key={item.id} onClick={() => open(item.path)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-blue-50 last:border-b-0 focus-visible:bg-blue-50"><Icon size={18} className="shrink-0 text-blue-600" aria-hidden="true"/><div><p className="font-medium text-slate-800">{item.title}</p><p className="text-xs capitalize text-slate-500">{item.type}</p></div></button>;
        }) : <p className="px-4 py-3 text-sm text-slate-600">No results found.</p>}
      </div>}
    </div>
  );
}
