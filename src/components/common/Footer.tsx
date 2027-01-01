import { Link } from "react-router-dom";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center">
        <Link to="/" className="flex items-center gap-3">
          <img src="/icons/labmate-192.png" width="36" height="36" className="size-9 rounded-lg" alt="" />
          <div><p className="font-bold text-slate-900">LabMate</p><p className="text-xs text-slate-500">Your physics companion</p></div>
        </Link>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-slate-600">
          <Link to="/tools" className="hover:text-blue-700">Lab Tools</Link>
          <Link to="/materials" className="hover:text-blue-700">Materials</Link>
          <Link to="/formula-book" className="hover:text-blue-700">Formula Book</Link>
        </div>
        <p className="text-sm text-slate-500">© {year} Debopriya Mandal</p>
      </div>
    </footer>
  );
}
