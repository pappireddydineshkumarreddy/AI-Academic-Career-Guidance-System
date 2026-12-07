import { AlertCircle, BarChart2, CheckCircle2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { PredictionRecord } from '../types';
import { AnimatedProgressBar, Button3D, PageTransition } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function SkillGapPage({
  latestPrediction,
  onGenerateRoadmap
}: {
  latestPrediction: PredictionRecord | null;
  onGenerateRoadmap: (slug: string) => void;
}) {
  const navigate = useNavigate();

  if (!latestPrediction) {
    return (
      <PageTransition className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="p-10 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center space-y-4">
          <BarChart2 className="w-10 h-10 text-sky-400 mx-auto" />
          <h2 className="text-xl font-bold text-white">Skill Gap Radar Diagnostics</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Run the Random Forest Career Prediction first so we can benchmark your skills against your top predicted careers.
          </p>
          <button
            onClick={() => navigate('/prediction')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Run Career Prediction
          </button>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-sky-400" />
            Skill Gap Analysis
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Diagnostic comparison of your current profile skills against your Top 3 Random Forest recommendations.
          </p>
        </div>
        <SmartImage
          src={PLATFORM_IMAGES.skillGapRadar.src}
          alt={PLATFORM_IMAGES.skillGapRadar.alt}
          className="w-full sm:w-52 rounded-xl border border-indigo-800/60 shrink-0"
        />
      </div>

      <div className="space-y-5">
        {latestPrediction.top_recommendations.map((rec) => {
          const total = rec.matched_skills.length + rec.missing_skills.length;
          const pct = total ? Math.round((rec.matched_skills.length / total) * 100) : 100;
          return (
            <div key={rec.slug} className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">{rec.title}</h2>
                  <p className="text-xs text-slate-400">
                    Random Forest Confidence: {rec.confidence_pct}% • {rec.package_lpa}
                  </p>
                </div>
                <span className="text-sm font-bold text-cyan-300">{pct}% Skill Coverage</span>
              </div>

              <AnimatedProgressBar percent={pct} barClassName="from-violet-500 to-emerald-400" />

              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#070b20] border border-emerald-500/20">
                  <div className="font-bold text-emerald-300 mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Matched Skills ({rec.matched_skills.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.matched_skills.length ? (
                      rec.matched_skills.map((s) => (
                        <span key={s} className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300">
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500">Foundational academic subjects</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#070b20] border border-amber-500/20">
                  <div className="font-bold text-amber-300 mb-2 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    Skills to Acquire ({rec.missing_skills.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.missing_skills.length ? (
                      rec.missing_skills.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            navigate(`/courses?q=${encodeURIComponent(s)}&career=${encodeURIComponent(rec.slug)}`)
                          }
                          className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 transition"
                        >
                          + {s}
                        </button>
                      ))
                    ) : (
                      <span className="text-emerald-400">All core skills covered!</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() =>
                    navigate(
                      `/courses?career=${encodeURIComponent(rec.slug)}${
                        rec.missing_skills[0] ? `&skill=${encodeURIComponent(rec.missing_skills[0])}` : ''
                      }`
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-slate-200 hover:border-sky-400"
                >
                  Find Courses
                </button>
                <Button3D
                  onClick={() => onGenerateRoadmap(rec.slug)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold"
                >
                  Build 7-Stage Roadmap
                </Button3D>
              </div>
            </div>
          );
        })}
      </div>
    </PageTransition>
  );
}
