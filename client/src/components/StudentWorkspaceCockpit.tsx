import {
  ArrowRight,
  Award,
  BarChart2,
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Columns2,
  Compass,
  FileText,
  FolderGit2,
  GraduationCap,
  Layers,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../api/http';
import type { StudentWorkspaceResponse } from '../types';
import { AnimatedProgressBar, Button3D, SkeletonCard } from './MotionPrimitives';

export default function StudentWorkspaceCockpit() {
  const navigate = useNavigate();
  const [data, setData] = useState<StudentWorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCareerPrep, setShowCareerPrep] = useState<boolean | null>(null);

  const loadWorkspace = useCallback(() => {
    setLoading(true);
    setError('');
    studentApi
      .workspace()
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load your student cockpit.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  if (loading) {
    return (
      <section aria-label="Student Cockpit loading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <div className="grid md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="p-6 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-center space-y-3">
          <p className="text-xs text-rose-200 font-semibold">{error || 'Workspace could not be loaded.'}</p>
          <button
            type="button"
            onClick={loadWorkspace}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading Cockpit
          </button>
        </div>
      </section>
    );
  }

  const {
    student,
    career_recommendations: recBlock,
    next_actions: nextActions,
    roadmap_summary: rmSum,
    recommended_courses: recCourses,
    recommended_colleges: recColleges,
    saved_summary: savedSum,
    entrance_exams: examSum,
    scholarships: schSum,
    applications: appSum,
    deadlines: dlSum,
    projects: projSum,
    internships: intSum,
    resume_readiness: resSum,
    interview_prep: ivSum,
    skill_progress: skillSum
  } = data;

  const top1 = recBlock.top_recommendations?.[0];
  const topAction = nextActions[0];
  const isEarlyStage = student.grade_level === '10th' || !recBlock.predicted_career;
  const isPrepExpanded = showCareerPrep ?? !isEarlyStage;
  const compareCourseIds = recCourses.slice(0, 3).map((c) => c.id).join(',');
  const compareCollegeIds = savedSum.colleges.slice(0, 3).map((c) => c.item_id).filter((x) => /^\d+$/.test(x)).join(',');

  return (
    <section aria-label="Unified Student Cockpit" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* ZONE A — PERSONALIZED OVERVIEW */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0d1438] via-[#0b102c] to-[#080c22] border border-indigo-700/60 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-sky-300 font-bold">
                STUDENT COCKPIT
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#070b20] border border-indigo-900/80 text-slate-300">
                Stage: <strong className="text-white">{student.grade_level}</strong> • {student.stream} ({student.twelfth_marks}%)
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#070b20] border border-indigo-900/80 text-emerald-300">
                Budget Cap: ₹{student.budget_lpa_max}L/yr
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#070b20] border border-indigo-900/80 text-cyan-300">
                Profile {student.profile_completeness_pct}% Complete
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white truncate">
              Welcome back, {student.name}
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl">
              Your personalized academic guidance workspace — connecting ML recommendations, courses, colleges, deadlines, projects, and career launch prep.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Button3D
              onClick={() => navigate('/profile')}
              className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-800 hover:border-sky-400 text-xs font-semibold text-slate-200"
            >
              Edit Profile
            </Button3D>
            <Button3D
              onClick={() => navigate('/counselor')}
              className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-violet-500/40 hover:border-violet-400 text-xs font-semibold text-violet-200 inline-flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" />
              Ask AI Counselor
            </Button3D>
            <Button3D
              onClick={() => navigate('/prediction')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {recBlock.predicted_career ? 'Re-run ML Prediction' : 'Run Career Prediction'}
            </Button3D>
          </div>
        </div>

        {/* 3 Core Overview Pillars inside Zone A */}
        <div className="grid md:grid-cols-3 gap-4">
          {/* Primary Career Match */}
          <div className="p-4 rounded-2xl bg-[#070b20] border border-indigo-900/70 space-y-2.5 flex flex-col justify-between min-w-0">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                  <Target className="w-3.5 h-3.5 shrink-0" /> Primary Career Recommendation
                </span>
                {recBlock.readiness_score !== null && (
                  <span className="text-emerald-300 font-bold shrink-0">{recBlock.readiness_score}% Ready</span>
                )}
              </div>
              {recBlock.predicted_career ? (
                <>
                  <div className="text-base font-extrabold text-white truncate">{recBlock.predicted_career}</div>
                  {recBlock.top_recommendations.slice(1, 3).length > 0 && (
                    <div className="text-[11px] text-slate-400 truncate">
                      Plan-B: {recBlock.top_recommendations.slice(1, 3).map((r) => `${r.title} (${r.confidence_pct}%)`).join(' • ')}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-slate-400">No Random Forest prediction saved yet. Run assessment to calibrate top 3 careers.</div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('/prediction')}
                className="text-[11px] font-semibold text-sky-400 hover:underline inline-flex items-center gap-1"
              >
                {recBlock.predicted_career ? 'Inspect Breakdown' : 'Start Assessment'} <ArrowRight className="w-3 h-3" />
              </button>
              {top1 && (
                <button
                  type="button"
                  onClick={() => navigate('/comparison')}
                  className="text-[11px] font-semibold text-slate-300 hover:text-white"
                >
                  • Compare Tracks
                </button>
              )}
            </div>
          </div>

          {/* Recommended Next Action */}
          <div className="p-4 rounded-2xl bg-[#070b20] border border-cyan-500/30 space-y-2.5 flex flex-col justify-between min-w-0">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-cyan-300 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Recommended Next Action
              </div>
              {topAction ? (
                <>
                  <div className="text-sm font-bold text-white">{topAction.title}</div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{topAction.detail}</p>
                </>
              ) : (
                <div className="text-xs text-emerald-300 font-semibold">Core profile, roadmap &amp; prep steps are up to date!</div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {topAction && (
                <button
                  type="button"
                  onClick={() => navigate(topAction.route)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  {topAction.cta} <ArrowRight className="w-3 h-3" />
                </button>
              )}
              {nextActions.length > 1 && (
                <span className="text-[10px] text-slate-400">+{nextActions.length - 1} more priority items</span>
              )}
            </div>
          </div>

          {/* Overall Roadmap Progress */}
          <div className="p-4 rounded-2xl bg-[#070b20] border border-indigo-900/70 space-y-2.5 flex flex-col justify-between min-w-0">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-violet-300 inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" /> Overall Roadmap Progress
                </span>
                <span className="text-slate-300 font-bold">{rmSum.active ? `${rmSum.active.progress_percent}%` : '0%'}</span>
              </div>
              {rmSum.active ? (
                <>
                  <div className="text-sm font-bold text-white truncate">{rmSum.active.career_title}</div>
                  <AnimatedProgressBar percent={rmSum.active.progress_percent} />
                  <div className="text-[11px] text-slate-400 truncate">
                    {rmSum.active.completed_stages}/{rmSum.active.total_stages} stages •{' '}
                    {rmSum.active.next_stage ? `Next: ${rmSum.active.next_stage.title}` : 'All stages completed'}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">Generate a 7-stage semester-to-placement roadmap from your predicted track.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate(rmSum.active ? '/roadmap' : '/prediction')}
              className="text-[11px] font-semibold text-violet-300 hover:underline inline-flex items-center gap-1 self-start"
            >
              {rmSum.active ? `Open Roadmap (${rmSum.total_roadmaps})` : 'Generate 7-Stage Roadmap'} <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* ZONES B, C, D GRID */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* ZONE B — ACADEMIC OPPORTUNITIES (Courses, Colleges, Saved, Comparisons, Exams, Scholarships) */}
        <div className="lg:col-span-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" /> Academic Opportunities
            </h2>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => navigate(compareCourseIds ? `/course-comparison?ids=${compareCourseIds}` : '/course-comparison')}
                className="px-2.5 py-1 rounded-lg bg-[#0b102c] border border-indigo-800 text-sky-300 hover:border-sky-400 inline-flex items-center gap-1"
              >
                <Columns2 className="w-3 h-3" /> Compare Courses
              </button>
              <button
                type="button"
                onClick={() => navigate(compareCollegeIds ? `/colleges?tab=compare&compare=${compareCollegeIds}` : '/colleges?tab=compare')}
                className="px-2.5 py-1 rounded-lg bg-[#0b102c] border border-indigo-800 text-cyan-300 hover:border-cyan-400 inline-flex items-center gap-1"
              >
                <Columns2 className="w-3 h-3" /> Compare Colleges
              </button>
            </div>
          </div>

          {/* Recommended Courses */}
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-sky-400" />
                Relevant Courses ({recCourses.length})
              </div>
              <button
                type="button"
                onClick={() => navigate(`/courses?career=${encodeURIComponent(skillSum.career_slug)}`)}
                className="text-[11px] font-semibold text-sky-400 hover:underline"
              >
                All Courses →
              </button>
            </div>
            <div className="space-y-2">
              {recCourses.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{c.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {c.provider} • {c.duration} •{' '}
                      <span className={c.verification_status === 'verified' ? 'text-emerald-300' : 'text-amber-300'}>
                        {c.verification_status === 'verified' ? 'Verified' : 'Unverified entry'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/course-comparison?ids=${c.id}`)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600/20 text-sky-300 text-[11px] font-semibold shrink-0 hover:bg-indigo-600/35"
                  >
                    Compare
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Colleges */}
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-cyan-400" />
                Recommended Colleges ({recColleges.length})
              </div>
              <button
                type="button"
                onClick={() => navigate('/colleges?tab=recommended')}
                className="text-[11px] font-semibold text-cyan-400 hover:underline"
              >
                Explore Matches →
              </button>
            </div>
            <div className="space-y-2.5">
              {recColleges.map((col) => (
                <div key={col.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{col.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {col.city}, {col.state} • {col.annual_fee_inr}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold shrink-0">
                      {col.recommendation_score}% Fit
                    </span>
                  </div>
                  {col.match_reasons && col.match_reasons.length > 0 && (
                    <div className="text-[10px] text-indigo-200">{col.match_reasons.slice(0, 2).join(' • ')}</div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => navigate(`/colleges?q=${encodeURIComponent(col.short_name)}`)}
                      className="text-sky-400 hover:underline font-semibold"
                    >
                      Inspect College
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/scholarships?tab=calculator&tuition=${col.fee_numeric_lakh || 2.0}&college=${encodeURIComponent(col.short_name)}&verified=${col.budget_verified ? '1' : '0'}`
                        )
                      }
                      className="text-emerald-300 hover:underline font-semibold"
                    >
                      • Simulate Fee Plan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Entrance Exams & Scholarships Snapshot */}
          <div className="grid sm:grid-cols-2 gap-4 min-w-0">
            <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2.5 flex flex-col justify-between min-w-0 overflow-hidden">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Entrance Exams ({examSum.eligible_count})</span>
                  <button type="button" onClick={() => navigate('/exams')} className="text-[11px] text-sky-400 hover:underline">
                    View Hub →
                  </button>
                </div>
                {examSum.items.length ? (
                  <div className="space-y-1.5">
                    {examSum.items.map((ex) => (
                      <div key={ex.id} className="p-2 rounded-lg bg-[#070b20] border border-indigo-950 text-[11px]">
                        <div className="font-semibold text-white truncate">{ex.short_name}</div>
                        <div className="text-slate-400 truncate">
                          {ex.application_deadline_iso || ex.exam_date_iso || ex.typical_window}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">Open Entrance Exams to filter by stream &amp; stage.</p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2.5 flex flex-col justify-between min-w-0 overflow-hidden">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white truncate">Scholarships ({schSum.matched_count})</span>
                  <button type="button" onClick={() => navigate('/scholarships')} className="text-[11px] text-emerald-300 hover:underline shrink-0">
                    Fee Studio →
                  </button>
                </div>
                {schSum.items.length ? (
                  <div className="space-y-1.5">
                    {schSum.items.map((sc) => (
                      <div key={sc.id} className="p-2 rounded-lg bg-[#070b20] border border-indigo-950 text-[11px]">
                        <div className="font-semibold text-white truncate">{sc.title}</div>
                        <div className="text-emerald-300 truncate">{sc.award_amount_display}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">Explore merit &amp; NSP funding in Fee Studio.</p>
                )}
              </div>
            </div>
          </div>

          {/* Saved Colleges & Courses Shortcut Card */}
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-amber-400" /> Saved Colleges &amp; Courses ({savedSum.total})
              </span>
              <button type="button" onClick={() => navigate('/saved')} className="text-[11px] text-amber-300 hover:underline">
                Manage Saved →
              </button>
            </div>
            {savedSum.total === 0 ? (
              <p className="text-[11px] text-slate-400">
                Bookmark colleges or courses while browsing to keep quick shortlist shortcuts here.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {savedSum.colleges.map((s) => (
                  <button
                    key={`sc-${s.id}`}
                    type="button"
                    onClick={() => navigate(s.route)}
                    className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-900 text-[11px] text-sky-200 hover:border-sky-400"
                  >
                    College: {s.short_name} →
                  </button>
                ))}
                {savedSum.courses.map((s) => (
                  <button
                    key={`sr-${s.id}`}
                    type="button"
                    onClick={() => navigate(s.route)}
                    className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-900 text-[11px] text-cyan-200 hover:border-cyan-400"
                  >
                    Course: {s.title} →
                  </button>
                ))}
                {savedSum.careers.map((s) => (
                  <button
                    key={`cr-${s.id}`}
                    type="button"
                    onClick={() => navigate(s.route)}
                    className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-900 text-[11px] text-amber-200 hover:border-amber-400"
                  >
                    Career: {s.title} →
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ZONES C & D RIGHT COLUMN */}
        <div className="lg:col-span-6 space-y-6 min-w-0">
          {/* ZONE C — ACTION & TRACKING */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4" /> Action &amp; Tracking
              </h2>
              <button
                type="button"
                onClick={() => navigate('/deadlines')}
                className="text-[11px] font-semibold text-amber-300 hover:underline inline-flex items-center gap-1"
              >
                <Bell className="w-3.5 h-3.5" />
                {dlSum.unread_count} Unread Alert(s)
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
              {/* Applications & Document Checklists */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-white">Application Tracker &amp; Checklists ({appSum.total})</div>
                  <button type="button" onClick={() => navigate('/applications')} className="text-[11px] text-sky-400 hover:underline">
                    Open Tracker →
                  </button>
                </div>
                {appSum.items.length === 0 ? (
                  <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 text-[11px] text-slate-400 flex items-center justify-between gap-2">
                    <span>No applications tracked yet. Shortlist a college, exam, or scholarship to track documents.</span>
                    <button type="button" onClick={() => navigate('/applications')} className="text-sky-300 font-semibold shrink-0">
                      Add Item
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {appSum.items.slice(0, 3).map((app) => (
                      <div key={app.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{app.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {app.status} • Deadline: {app.deadline_date || 'Verify portal'}
                            {app.checklist_total > 0 ? ` • Docs: ${app.checklist_done}/${app.checklist_total}` : ''}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 text-[10px] font-semibold uppercase shrink-0">
                          {app.item_type}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Upcoming Deadlines */}
              <div className="pt-3 border-t border-indigo-950 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    Upcoming Dated Deadlines ({dlSum.urgent_count} urgent ≤14d)
                  </div>
                  <button type="button" onClick={() => navigate('/deadlines')} className="text-[11px] text-amber-300 hover:underline">
                    Calendar →
                  </button>
                </div>
                {dlSum.upcoming.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    No dated `YYYY-MM-DD` deadlines yet. Add exact target dates in Application Tracker to receive in-app alerts.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {dlSum.upcoming.slice(0, 3).map((d) => (
                      <div key={`${d.source_type}-${d.source_id}`} className="flex items-center justify-between text-[11px] p-2 rounded-lg bg-[#070b20] border border-indigo-950">
                        <span className="text-slate-200 truncate">{d.title}</span>
                        <span className="text-amber-300 font-bold shrink-0 ml-2">
                          {d.deadline_iso} ({d.days_remaining}d)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Projects & Internships Progress */}
              <div className="pt-3 border-t border-indigo-950 grid sm:grid-cols-2 gap-3 min-w-0">
                <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1.5 min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate"><FolderGit2 className="w-3.5 h-3.5 text-sky-400 shrink-0" /> Projects</span>
                    <button type="button" onClick={() => navigate('/projects-internships?tab=projects')} className="text-[11px] text-sky-400 hover:underline shrink-0">
                      Hub →
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {projSum.completed_count} completed • {projSum.in_progress_count} in progress
                  </div>
                  {projSum.recommended[0] && (
                    <div className="text-[10px] text-slate-400 truncate">Top: {projSum.recommended[0].title}</div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1.5 min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate"><Briefcase className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Internships</span>
                    <button type="button" onClick={() => navigate('/projects-internships?tab=internships')} className="text-[11px] text-emerald-300 hover:underline shrink-0">
                      Hub →
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {intSum.tracked_count} tracked • {intSum.verified_active_count} verified active portals
                  </div>
                  {intSum.recommended[0] && (
                    <div className="text-[10px] text-slate-400 truncate">Top: {intSum.recommended[0].title}</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ZONE D — CAREER PREPARATION (Collapsible for Class 10 / initial exploration) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4" /> Career Preparation
              </h2>
              <button
                type="button"
                aria-expanded={isPrepExpanded}
                onClick={() => setShowCareerPrep(!isPrepExpanded)}
                className="px-2.5 py-1 rounded-lg bg-[#0b102c] border border-indigo-800 hover:border-violet-400 text-[11px] font-semibold text-violet-200"
              >
                {isPrepExpanded ? 'Collapse Panel' : `Expand Tools (Skills ${skillSum.coverage_pct}% • Resume ${resSum.readiness_pct}%)`}
              </button>
            </div>

            {!isPrepExpanded ? (
              <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-slate-300">
                  Skill Coverage: <strong className="text-white">{skillSum.coverage_pct}%</strong> • Resume:{' '}
                  <strong className="text-cyan-300">{resSum.readiness_pct}%</strong> • Mock Interviews:{' '}
                  <strong className="text-violet-300">{ivSum.completed_sessions} completed</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowCareerPrep(true)}
                  className="text-violet-300 hover:underline font-semibold"
                >
                  Open Career Prep →
                </button>
              </div>
            ) : (
            <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
              {/* Skill Gaps & Learning Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <BarChart2 className="w-4 h-4 text-sky-400" />
                    Skill Coverage for {skillSum.target_career} ({skillSum.coverage_pct}%)
                  </div>
                  <button type="button" onClick={() => navigate('/skillgap')} className="text-[11px] text-sky-400 hover:underline">
                    Skill Radar →
                  </button>
                </div>
                <AnimatedProgressBar percent={skillSum.coverage_pct} />
                {skillSum.missing_skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skillSum.missing_skills.slice(0, 4).map((ms) => (
                      <button
                        key={ms}
                        type="button"
                        onClick={() => navigate(`/courses?q=${encodeURIComponent(ms)}&career=${encodeURIComponent(skillSum.career_slug)}`)}
                        className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-300 hover:bg-amber-500/20"
                      >
                        + Learn {ms}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Core skill benchmarks matched!
                  </div>
                )}
              </div>

              {/* Resume Readiness & Mock Interview Practice */}
              <div className="pt-3 border-t border-indigo-950 grid sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-cyan-400" /> Resume Readiness</span>
                    <span className="text-cyan-300">{resSum.readiness_pct}%</span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {resSum.count > 0
                      ? `${resSum.default_version} • ${resSum.skills_count} skills, ${resSum.projects_count} projects`
                      : resSum.next_tip}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/resume-interview?tab=resume')}
                    className="text-[11px] font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1"
                  >
                    {resSum.count > 0 ? 'Update Resume' : 'Create ATS Resume'} <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5 text-violet-400" /> Mock Interviews</span>
                    <span className="text-violet-300">
                      {ivSum.latest_score !== null ? `${ivSum.latest_score}%` : `${ivSum.total_sessions} run`}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {ivSum.completed_sessions > 0
                      ? `${ivSum.completed_sessions} completed • Last: ${ivSum.latest_domain}`
                      : 'Practice AI technical, HR, and project interviews grounded in your resume.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/resume-interview?tab=interview')}
                    className="text-[11px] font-semibold text-violet-300 hover:underline inline-flex items-center gap-1"
                  >
                    Launch Interview Practice <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Advisory Notice */}
              <div className="p-2.5 rounded-xl bg-[#070b20] border border-indigo-950 text-[10px] text-slate-400 flex items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Verified catalog records display official verification tags; unverified course/college fees and advisory AI interview/counselor guidance should always be confirmed on official portals.
                </span>
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
