import { Columns2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getCareerAsset } from '../data/visualAssets';
import type { CareerDomain } from '../types';
import { PageTransition } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function CareerComparisonPage({ careers }: { careers: CareerDomain[] }) {
  const [leftSlug, setLeftSlug] = useState(careers[0]?.slug || 'ai-ml-engineer');
  const [rightSlug, setRightSlug] = useState(careers[2]?.slug || 'software-developer');

  const left = careers.find((c) => c.slug === leftSlug) || careers[0];
  const right = careers.find((c) => c.slug === rightSlug) || careers[1];

  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <Columns2 className="w-6 h-6 text-sky-400" />
          Career Comparison Matrix
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Side-by-side comparison of package telemetry, CAGR growth, stream eligibility, entrance exams, and skills across all 12 careers.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <select
          aria-label="Select first career track to compare"
          value={leftSlug}
          onChange={(e) => setLeftSlug(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
        >
          {careers.map((c) => (
            <option key={c.slug} value={c.slug}>
              Track A: {c.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Select second career track to compare"
          value={rightSlug}
          onChange={(e) => setRightSlug(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
        >
          {careers.map((c) => (
            <option key={c.slug} value={c.slug}>
              Track B: {c.title}
            </option>
          ))}
        </select>
      </div>

      {left && right && (
        <div className="grid md:grid-cols-2 gap-6">
          {[left, right].map((c, idx) => {
            const art = getCareerAsset(c.slug);
            return (
            <div key={`${c.slug}-${idx}`} className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
              <SmartImage
                src={art.src}
                alt={art.alt}
                aspectClass="aspect-[16/9]"
                className="rounded-xl border border-indigo-900/60"
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-sky-400 uppercase">{c.category}</span>
                  <Link to={`/careers/${c.slug}`} className="text-[11px] font-bold text-cyan-300 hover:underline">
                    Explore Domain →
                  </Link>
                </div>
                <h2 className="text-xl font-bold text-white mt-0.5">{c.title}</h2>
                <p className="text-xs text-slate-300 mt-2">{c.summary}</p>
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-semibold text-amber-200">
                  Estimated Career Benchmarks (Industry Range — Not Guaranteed Offers)
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950">
                    <div className="text-slate-400">Estimated Package Range</div>
                    <div className="font-bold text-emerald-300 mt-0.5">{c.package_lpa}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950">
                    <div className="text-slate-400">Projected Growth (CAGR)</div>
                    <div className="font-bold text-sky-300 mt-0.5">{c.cagr}</div>
                  </div>
                </div>
              </div>
              <div className="text-xs space-y-1.5">
                <div className="font-bold text-slate-300">Required Streams &amp; Minimum 12th %</div>
                <div className="text-slate-400">
                  {c.required_stream.join(', ')} (Min {c.min_12th}%)
                </div>
              </div>
              <div className="text-xs space-y-1.5">
                <div className="font-bold text-slate-300">Core Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {c.core_skills.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded bg-[#070b20] border border-indigo-950 text-slate-200">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-xs space-y-1">
                <div className="font-bold text-slate-300">Degrees &amp; Entrance Exams</div>
                <div className="text-slate-400">{c.degrees.join(' • ')}</div>
                <div className="text-sky-300">Exams: {c.exams.join(', ')}</div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
