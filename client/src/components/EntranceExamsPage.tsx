import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { EntranceExam, StudentProfile } from '../types';
import { Button3D, GlowCard3D, PageTransition } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function EntranceExamsPage({
  profile,
  onNotify
}: {
  profile: StudentProfile | null;
  onNotify: (msg: string) => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState<EntranceExam[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [stream, setStream] = useState('all');
  const [stage, setStage] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trackingSlug, setTrackingSlug] = useState('');

  const loadExams = useCallback(() => {
    setLoading(true);
    setError('');
    catalogApi
      .exams({ q, category, stream, stage })
      .then((res) => {
        setExams(res.exams);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load entrance exams'))
      .finally(() => setLoading(false));
  }, [q, category, stream, stage]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const handleTrackExam = async (exam: EntranceExam) => {
    if (!user || user.role !== 'student') {
      onNotify('Sign in as a student to track entrance exam deadlines and checklists.');
      navigate('/login');
      return;
    }
    setTrackingSlug(exam.slug);
    try {
      await studentApi.createApplication({
        item_type: 'exam',
        reference_slug: exam.slug,
        title: `${exam.short_name} — ${exam.name}`,
        status: 'preparing',
        deadline_date: exam.application_deadline_iso || exam.exam_date_iso || exam.typical_window,
        priority: 'high',
        official_url: exam.registration_url || exam.official_url,
        notes: `${exam.conducting_body} • ${exam.application_fee_info}`,
        checklist: [
          { label: `Download official ${exam.short_name} Information Bulletin`, done: false },
          { label: 'Keep Class 10/12 marksheet, ID & photos ready', done: false },
          { label: `Complete final registration at official portal`, done: false }
        ]
      });
      onNotify(`${exam.short_name} added to your Application Tracker.`);
      navigate('/applications');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add exam to tracker');
    } finally {
      setTrackingSlug('');
    }
  };

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 grid lg:grid-cols-[1.5fr_240px] gap-5 items-center">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-bold text-sky-300 uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3 h-3" /> Verified Official Portals &amp; Windows
            </div>
            <h1 className="text-2xl font-extrabold text-white">Indian Entrance Examination Guidance Hub</h1>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl">
              Compare national, state, and institutional entrance tests with syllabus highlights, stream eligibility checks,
              verification dates, and direct links to official registration portals.
            </p>
          </div>
          {profile && (
            <div className="px-4 py-2.5 rounded-xl bg-[#070b20]/90 border border-indigo-800/70 text-xs">
              <div className="text-slate-400">Your Profile Baseline</div>
              <div className="font-bold text-white">
                {profile.stream} Stream • {profile.twelfth_marks}% 12th Marks
              </div>
            </div>
          )}
        </div>
        <SmartImage
          src={PLATFORM_IMAGES.entranceExams.src}
          alt={PLATFORM_IMAGES.entranceExams.alt}
          aspectClass="aspect-[16/9]"
          className="rounded-xl border border-indigo-900/70 shadow-lg"
          eager
        />
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search JEE, NEET, GATE, CLAT, CUET, CAT, KREE..."
            aria-label="Search entrance exams"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white placeholder:text-slate-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter exam category"
            className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
          >
            <option value="all">All Categories</option>
            <option value="Engineering">Engineering</option>
            <option value="Medical">Medical</option>
            <option value="General UG">General UG</option>
            <option value="Management">Management</option>
            <option value="Law">Law</option>
            <option value="University">University</option>
          </select>
        </div>
        <select
          value={stream}
          onChange={(e) => setStream(e.target.value)}
          aria-label="Filter exam eligible stream"
          className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
        >
          <option value="all">All Academic Streams</option>
          <option value="MPC">MPC (Maths, Physics, Chem)</option>
          <option value="BiPC">BiPC (Bio, Physics, Chem)</option>
          <option value="MEC">MEC / Commerce</option>
          <option value="CEC">CEC</option>
          <option value="Humanities">Humanities</option>
          <option value="Diploma">Diploma</option>
        </select>
        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          aria-label="Filter exam academic stage"
          className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
        >
          <option value="all">All Education Stages</option>
          <option value="after_12th">After 10th / 12th UG</option>
          <option value="postgraduate">Undergraduate / PG Eligible</option>
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
          <span>{error}</span>
          <button type="button" onClick={loadExams} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold inline-flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-400">Loading entrance examinations...</div>
      ) : exams.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center text-xs text-slate-400">
          No entrance exams matched your filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {exams.map((exam) => {
            const profileStreamMatch =
              !profile || exam.eligible_streams.some((s) => s.toLowerCase() === profile.stream.toLowerCase());
            const profileMarksMatch = !profile || profile.twelfth_marks >= exam.min_12th_pct;
            const userIsPg = profile ? ['undergraduate', 'graduate', 'postgraduate'].includes(profile.grade_level.toLowerCase()) : false;
            const examIsPgOnly = (exam.stage_level || 'after_12th') === 'postgraduate';
            const stageEligible = !profile || !examIsPgOnly || userIsPg;
            const eligible = profileStreamMatch && profileMarksMatch && stageEligible;

            let eligibilityBadge = 'Profile Eligible';
            if (!stageEligible) {
              eligibilityBadge = "Requires Bachelor's / MBBS (PG)";
            } else if (!profileStreamMatch) {
              eligibilityBadge = `Requires ${exam.eligible_streams.join('/')}`;
            } else if (!profileMarksMatch) {
              eligibilityBadge = `Min ${exam.min_12th_pct}% 12th Required`;
            }

            return (
              <GlowCard3D
                key={exam.id}
                className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">
                        {exam.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 ${
                          exam.verification_status === 'verified'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {exam.verification_status === 'verified' ? `Verified (${exam.verified_at || '2026-11-29'})` : 'Pending Verification'}
                      </span>
                    </div>
                    {profile && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                          eligible
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {eligible ? eligibilityBadge : eligibilityBadge}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      {exam.short_name} — {exam.name}
                    </h2>
                    <div className="text-xs text-sky-300 mt-0.5">{exam.conducting_body}</div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#070b20] border border-indigo-950">
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-cyan-400" /> Window &amp; Verified Dates
                      </div>
                      <div className="text-slate-100 font-semibold mt-0.5">{exam.typical_window}</div>
                      {(exam.application_deadline_iso || exam.exam_date_iso) ? (
                        <div className="text-[10px] text-emerald-300 mt-0.5">
                          {exam.application_deadline_iso ? `Apply by: ${exam.application_deadline_iso}` : ''}
                          {exam.application_deadline_iso && exam.exam_date_iso ? ' • ' : ''}
                          {exam.exam_date_iso ? `Exam: ${exam.exam_date_iso}` : ''}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400 mt-0.5">Exact ISO date unconfirmed ({exam.source_reference || 'check portal'})</div>
                      )}
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#070b20] border border-indigo-950">
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-violet-400" /> Exam Mode &amp; Frequency
                      </div>
                      <div className="text-slate-100 font-semibold mt-0.5">{exam.exam_mode}</div>
                      <div className="text-[10px] text-slate-400">{exam.exam_frequency}</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    <span className="text-slate-400 font-semibold">Syllabus: </span>
                    {exam.syllabus_summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5 items-center text-[10px]">
                    <span className="text-slate-400">Eligible Streams:</span>
                    {exam.eligible_streams.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-slate-200 font-semibold">
                        {s}
                      </span>
                    ))}
                    <span className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-cyan-300">
                      Min 12th: {exam.min_12th_pct}%
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-1 border-t border-indigo-950/80 pt-2.5">
                    <div>
                      <strong className="text-slate-300">Fee Info:</strong> {exam.application_fee_info}
                    </div>
                    <div>
                      <strong className="text-slate-300">Application Procedure:</strong>{' '}
                      {exam.application_procedure || 'Not structured yet — verify steps in official information bulletin.'}
                    </div>
                    <div>
                      <strong className="text-slate-300">Required Documents:</strong>{' '}
                      {exam.required_documents && exam.required_documents.length
                        ? exam.required_documents.join(', ')
                        : 'Verify exact document checklist on official conducting body portal.'}
                    </div>
                    <div>
                      <strong className="text-slate-300">Source:</strong> {exam.source_reference || 'Official Conducting Body'} •{' '}
                      <strong className="text-slate-300">Verified At:</strong> {exam.verified_at || 'Unconfirmed'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-950">
                  {exam.official_url && (
                    <a
                      href={exam.registration_url || exam.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Official Registration Portal
                    </a>
                  )}
                  <Button3D
                    onClick={() => handleTrackExam(exam)}
                    disabled={trackingSlug === exam.slug}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {trackingSlug === exam.slug ? 'Adding...' : 'Track Exam Application'}
                  </Button3D>
                </div>
              </GlowCard3D>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
