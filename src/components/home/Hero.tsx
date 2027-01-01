import { ArrowRight, ChartLine } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useRef } from "react";
import SearchBar from "../common/SearchBar";
import FeatureCard from "../common/FeatureCard";
import { features } from "../../data/features";
import { drawGraph } from "../../utils/drawGraph";

const sample = [
  {x: 0.1, y: 0.94, dx: 0, dy: 0},
  {x: 0.2, y: 2.13, dx: 0, dy: 0},
  {x: 0.3, y: 2.84, dx: 0, dy: 0},
  {x: 0.4, y: 4.12, dx: 0, dy: 0},
  {x: 0.5, y: 5.02, dx: 0, dy: 0},
];

export default function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) drawGraph(canvas.current, sample, "Ohm’s law · Example", "Current (A)", "Voltage (V)", "fit");
  }, []);
  return (
    <section className="mx-auto max-w-7xl px-4 pt-7 pb-12 sm:px-6 sm:pt-10">
      <div className="labmate-hero grid items-center gap-8 rounded-3xl p-6 text-white shadow-xl shadow-slate-900/10 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.84fr)] lg:gap-10 lg:p-12">
        <div className="min-w-0">
          <h1 className="max-w-xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            Your physics lab.<br/><span className="text-sky-300">Simplified.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-300 sm:text-lg">Calculate experimental readings, plot scientific graphs, explore formulas and access your study materials in one place.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/tools" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Explore lab tools <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/formula-book" className="rounded-xl border border-slate-500 px-5 py-3 font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Formula book</Link>
          </div>
          <SearchBar />
        </div>
        <Link to="/tools/graph-plotter" className="group min-w-0 rounded-2xl border border-white/15 bg-white/10 p-3 text-left transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2"><ChartLine size={23} className="shrink-0 text-sky-300" aria-hidden="true"/><h2 className="text-base font-semibold sm:text-lg">Automatic Graph Plotter</h2></div>
            <ArrowRight className="shrink-0 text-sky-300 transition group-hover:translate-x-1" size={20} aria-hidden="true"/>
          </div>
          <canvas ref={canvas} width={1200} height={750} className="block h-auto w-full rounded-xl bg-white" role="img" aria-label="Example voltage against current graph showing an approximately linear relationship." />
          <p className="px-1 pt-3 text-sm text-slate-300">Plot your own readings · Calculate slope · Export graph</p>
        </Link>
      </div>
      <div className="mb-4 mt-9 flex items-center justify-between gap-2 sm:mt-12">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Your workspace</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(feature => <FeatureCard key={feature.path} title={feature.title} description={feature.description} icon={<feature.icon size={26}/>} path={feature.path}/>)}
      </div>
    </section>
  );
}
