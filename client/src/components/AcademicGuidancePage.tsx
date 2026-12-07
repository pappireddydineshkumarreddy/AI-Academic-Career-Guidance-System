import { BookOpen, Compass, GraduationCap, Search } from 'lucide-react';
import { useState } from 'react';
import type { AcademicStreamInfo, CareerDomain } from '../types';
import { Button3D, GlowCard3D, PageTransition } from './MotionPrimitives';

export default function AcademicGuidancePage({
  streams,
  careers,
  onGenerateRoadmap
}: {
  streams: Record<string, AcademicStreamInfo>;
  careers: CareerDomain[];
  onGenerateRoadmap: (slug: string) => void;
}) {
  const [stageTab, setStageTab] = useState<'10th' | '12th'>('10th');
  const [search, setSearch] = useState('');
  const [filterCode, setFilterCode] = useState('All');

  const streamList = Object.values(streams).filter((st) => {
    const matchFilter = filterCode === 'All' || st.code.toLowerCase() === filterCode.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      st.title.toLowerCase().includes(q) ||
      st.description.toLowerCase().includes(q) ||
      st.top_degrees.some((d) => d.toLowerCase().includes(q)) ||
      st.entrance_exams.some((e) => e.toLowerCase().includes(q));
    return matchFilter && matchQuery;
  });

  const ugDegrees = careers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.degrees.some((d) => d.toLowerCase().includes(q)) ||
      c.exams.some((e) => e.toLowerCase().includes(q))
    );
  });

  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-sky-300 text-xs font-semibold">
          <Compass className="w-3.5 h-3.5" />
          Verified Indian Academic Trajectories
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Strategic Academic Pathways</h1>
        <p className="text-xs text-slate-400 max-w-2xl mx-auto">
          Navigate critical secondary stream choices after 10th and undergraduate degree trajectories after 12th with verified entrance exams, eligibility standards, and offering colleges.
        </p>

        <div className="flex flex-col sm:inline-flex sm:flex-row w-full sm:w-auto max-w-full p-1.5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 gap-1">
          <button
            onClick={() => setStageTab('10th')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
              stageTab === '10th'
                ? 'bg-gradient-to-r from-violet-600 to-cyan-400 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            After Class 10th (Secondary Streams)
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px]">
              {Object.keys(streams).length} Options
            </span>
          </button>
          <button
            onClick={() => setStageTab('12th')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
              stageTab === '12th'
                ? 'bg-gradient-to-r from-violet-600 to-cyan-400 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            After Class 12th (Undergraduate Degrees)
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px]">
              {careers.length} Disciplines
            </span>
          </button>
        </div>
      </div>

      {/* High School Transition Framework */}
      <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
            HIGH SCHOOL TRANSITION FRAMEWORK
          </div>
          <div className="text-sm font-bold text-white mt-0.5">
            From Class 10 Foundation to Target Degree &amp; Career
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { n: '01', label: 'Class 10th', color: 'bg-sky-500/20 text-sky-300' },
            { n: '02', label: 'Stream Pick', color: 'bg-violet-500/20 text-violet-300' },
            { n: '03', label: 'Entrance Prep', color: 'bg-cyan-500/20 text-cyan-300' },
            { n: '04', label: 'Career Role', color: 'bg-emerald-500/20 text-emerald-300' }
          ].map((item, idx) => (
            <div key={item.n} className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-[#070b20] border border-indigo-900/70 flex items-center gap-2">
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${item.color}`}>{item.n}</span>
                <span className="text-slate-200 font-medium">{item.label}</span>
              </span>
              {idx < 3 && <span className="text-slate-500">&gt;</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Search & Filter Strip */}
      <div className="p-3 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search streams, degrees, or exams"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search streams, degrees, or exams (e.g. MPC, BiPC, JEE, NEET)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#070b20] border border-indigo-950 text-xs text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        {stageTab === '10th' && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-400 mr-1">Filter:</span>
            {['All', 'MPC', 'BiPC', 'MEC', 'CEC', 'Humanities', 'Diploma', 'Vocational'].map((f) => (
              <button
                key={f}
                onClick={() => setFilterCode(f)}
                className={`px-3 py-1 rounded-lg transition ${
                  filterCode === f
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'bg-[#070b20] text-slate-300 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </div>

      {stageTab === '10th' ? (
        <div className="grid md:grid-cols-2 gap-5">
          {streamList.map((st) => (
            <GlowCard3D key={st.code} className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 hover:border-cyan-500/40 space-y-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[11px] font-semibold">
                  {st.badge}
                </span>
                <h2 className="text-xl font-bold text-white mt-2">{st.title}</h2>
                <p className="text-xs text-slate-300 mt-1">{st.description}</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1">
                  <div className="font-bold text-sky-300">Top Degrees</div>
                  {st.top_degrees.slice(0, 4).map((d) => (
                    <div key={d} className="text-slate-300">✓ {d}</div>
                  ))}
                </div>
                <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1">
                  <div className="font-bold text-violet-300">Entrance Exams</div>
                  {st.entrance_exams.map((ex) => (
                    <div key={ex} className="text-slate-300">→ {ex}</div>
                  ))}
                </div>
              </div>
            </GlowCard3D>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ugDegrees.map((c) => (
            <div key={c.slug} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-sky-400 font-semibold">{c.category}</span>
                  <span className="text-emerald-300 font-semibold">{c.package_lpa}</span>
                </div>
                <h3 className="text-base font-bold text-white">{c.title}</h3>
                <div className="text-xs text-slate-300 space-y-1">
                  {c.degrees.map((d) => (
                    <div key={d}>• {d}</div>
                  ))}
                </div>
                <div className="text-[11px] text-slate-400">
                  Eligible Streams: {c.required_stream.join(', ')} (Min {c.min_12th}% in 12th)
                </div>
              </div>
              <Button3D
                onClick={() => onGenerateRoadmap(c.slug)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold"
              >
                Build 7-Stage Roadmap
              </Button3D>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
