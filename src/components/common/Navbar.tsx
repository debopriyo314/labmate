import { Link, NavLink } from "react-router-dom";
import PwaControls from "./PwaControls";

const links = [
  { path: "/", name: "Home" },
  { path: "/tools", name: "Lab Tools" },
  { path: "/materials", name: "Materials" },
  { path: "/formula-book", name: "Formula Book" },
  { path: "/records", name: "Records" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/90 bg-white/95 shadow-sm backdrop-blur-md">
      <nav aria-label="Main navigation" className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6 lg:flex lg:justify-between">
        <Link to="/" className="flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
          <img src="/icons/labmate-192.png" width="40" height="40" alt="" className="size-10 rounded-xl shadow-sm" />
          <span className="text-xl font-bold tracking-tight text-slate-900">Lab<span className="text-blue-600">Mate</span></span>
        </Link>
        <div className="order-3 col-span-2 flex items-center gap-1 overflow-x-auto pb-0.5 lg:order-none lg:overflow-visible lg:pb-0">
          {links.map(({ path, name }) => (
            <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) =>
              "shrink-0 rounded-lg px-2 py-2 text-xs font-medium sm:px-3 sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 " +
              (isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")
            }>{name}</NavLink>
          ))}
        </div>
        <div className="flex min-w-0 justify-end"><PwaControls /></div>
      </nav>
    </header>
  );
}
