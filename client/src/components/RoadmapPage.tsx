import { CheckCircle2, Circle, Route, Trash2 } from 'lucide-react';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { CareerDomain, Roadmap } from '../types';
import { AnimatedProgressBar, PageTransition } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function RoadmapPage({
  roadmaps,
  careers,
  onCreateRoadmap,
  onToggleStage,
  onDeleteRoadmap
}: {
  roadmaps: Roadmap[];
  careers: CareerDomain[];
  onCreateRoadmap: (slug: string) => void;
  onToggleStage: (stageId: number, completed: boolean) => void;
  onDeleteRoadmap: (id: number) => void;
}) {
  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <SmartImage
            src={PLATFORM_IMAGES.roadmapMilestones.src}
            alt={PLATFORM_IMAGES.roadmapMilestones.alt}
            className="w-full sm:w-44 rounded-xl border border-indigo-800/60 shrink-0"
          />
          <div>
            <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
              <Route className="w-6 h-6 text-sky-400 shrink-0" />
              7-Stage Interactive Career Roadmap
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Concrete milestones bridging 10th &amp; 12th standard, entrance exams, undergraduate degrees, internships, and career launch.
            </p>
          </div>
        </div>

        <select
          aria-label="Select career track to generate 7-stage roadmap"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) {
              onCreateRoadmap(e.target.value);
              e.target.value = '';
            }
          }}
          className="px-3.5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
        >
          <option value="" disabled>
            + Generate 7-Stage Roadmap
          </option>
          {careers.map((c) => (
            <option key={c.slug} value={c.slug} className="bg-[#0b102c]">
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {roadmaps.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center space-y-3">
          <Route className="w-10 h-10 text-sky-400 mx-auto" />
          <h2 className="text-lg font-bold text-white">No Active Roadmaps Yet</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Select any of the 12 validated career tracks above to create a persistent 7-stage milestone tracker.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {roadmaps.map((rm) => (
            <div key={rm.id} className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">{rm.career_title}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{rm.timeline_summary}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-lg font-bold text-emerald-400">{rm.progress_percent}%</div>
                    <div className="text-[11px] text-slate-400">
                      {rm.stages.filter((s) => s.completed).length}/{rm.stages.length} stages
                    </div>
                  </div>
                  <button
                    onClick={() => onDeleteRoadmap(rm.id)}
                    aria-label={`Delete ${rm.career_title} roadmap`}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <AnimatedProgressBar percent={rm.progress_percent} />

              {rm.ai_notes && (
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200">
                  {rm.ai_notes}
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-3">
                {rm.stages.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onToggleStage(st.id, !st.completed)}
                    className={`text-left p-4 rounded-xl border flex items-start gap-3 transition ${
                      st.completed
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-[#070b20] border-indigo-950 hover:border-indigo-700'
                    }`}
                  >
                    {st.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-sky-300 font-bold">
                          {st.stage_label}
                        </span>
                        <span className="text-slate-400">{st.timeframe}</span>
                      </div>
                      <div className={`text-sm font-bold ${st.completed ? 'line-through text-slate-400' : 'text-white'}`}>
                        {st.title}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{st.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
