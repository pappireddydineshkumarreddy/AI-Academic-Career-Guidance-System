import {
  Award,
  Bookmark,
  Building2,
  Calculator,
  CheckCircle2,
  Columns2,
  ExternalLink,
  Globe,
  MapPin,
  Search,
  Sparkles,
  Star
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { College, CollegeStats, SavedItem } from '../types';
import { GlowCard3D, PageTransition, SkeletonCard } from './MotionPrimitives';
import SmartImage from './SmartImage';

function hasVerifiedFee(c: College): boolean {
  const s = (c.annual_fee_inr || '').toLowerCase();
  return Boolean(s) && !s.includes('verify') && !s.includes('tbd') && !s.includes('n/a') && c.fee_numeric_lakh > 0;
}

export default function CollegesPage({
  initialSearch = '',
  savedItems,
  onToggleSaved,
  onTrackNotice
}: {
  initialSearch?: string;
  savedItems: SavedItem[];
  onToggleSaved: (itemType: 'college', itemId: string, notes?: string) => void;
  onTrackNotice?: (msg: string) => void;
}) {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'directory' | 'recommended' | 'compare'>(() => {
    const t = searchParams.get('tab');
    return t === 'recommended' || t === 'compare' ? t : 'directory';
  });
  const [stats, setStats] = useState<CollegeStats | null>(null);
  const [colleges, setColleges] = useState<College[]>([]);
  const [recommended, setRecommended] = useState<College[]>([]);
  const [targetCareer, setTargetCareer] = useState('');
  const [compareIds, setCompareIds] = useState<number[]>(() =>
    (searchParams.get('compare') || '')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
      .slice(0, 4)
  );
  const [compared, setCompared] = useState<College[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [q, setQ] = useState(() => searchParams.get('q') ?? initialSearch);
  const [instType, setInstType] = useState('all');
  const [stateFilter, setStateFilter] = useState(() => searchParams.get('state') || 'all');
  const [courseFilter, setCourseFilter] = useState(() => searchParams.get('course') || 'all');
  const [maxFee, setMaxFee] = useState<string>('all');
  const [verification, setVerification] = useState('all');
  const [sortOrder, setSortOrder] = useState<'default' | 'nirf' | 'alphabetical' | 'fee_low'>('default');
  const [selectedCollege, setSelectedCollege] = useState<College | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialSearch) {
      setQ(initialSearch);
      setPage(1);
    }
  }, [initialSearch]);

  useEffect(() => {
    const pq = searchParams.get('q');
    const pc = searchParams.get('course');
    const pt = searchParams.get('tab');
    const ps = searchParams.get('state');
    const pCmp = searchParams.get('compare');
    if (pq !== null) {
      setQ(pq);
      setPage(1);
    }
    if (pc !== null) {
      setCourseFilter(pc || 'all');
      setPage(1);
    }
    if (ps !== null) {
      setStateFilter(ps || 'all');
      setPage(1);
    }
    if (pt === 'recommended' || pt === 'compare' || pt === 'directory') {
      setTab(pt);
    }
    if (pCmp) {
      const ids = pCmp
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0)
        .slice(0, 4);
      if (ids.length) setCompareIds(ids);
    }
  }, [searchParams]);

  useEffect(() => {
    catalogApi.collegeStats().then(setStats);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCollege(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    catalogApi
      .colleges({
        q,
        institution_type: instType,
        state: stateFilter,
        course: courseFilter,
        verification,
        max_fee: maxFee === 'all' ? undefined : Number(maxFee),
        sort: sortOrder,
        page,
        limit: 18
      })
      .then((res) => {
        if (!active) return;
        setColleges(res.colleges);
        setTotal(res.total);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, instType, stateFilter, courseFilter, verification, maxFee, sortOrder, page]);

  useEffect(() => {
    if (tab === 'recommended') {
      if (!user) return;
      catalogApi.recommendColleges().then((res) => {
        setRecommended(res.recommended_colleges);
        setTargetCareer(res.target_career);
      });
    } else if (tab === 'compare') {
      if (compareIds.length === 0 && courseFilter && courseFilter !== 'all') {
        catalogApi.colleges({ course: courseFilter, limit: 3 }).then((res) => setCompared(res.colleges));
      } else {
        catalogApi.compareColleges(compareIds).then((res) => setCompared(res.colleges));
      }
    }
  }, [tab, compareIds, user, courseFilter]);

  const toggleCompare = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const isSaved = (id: number) =>
    savedItems.some((s) => s.item_type === 'college' && s.item_id === String(id));

  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header + Dataset Telemetry */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-sky-400" />
            Indian Colleges Directory ({stats?.total ?? 513} Institutions)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Across {stats?.states_count ?? 28} states • Prioritizing Private ({stats?.by_type?.Private ?? 320}) &amp; Deemed ({stats?.by_type?.Deemed ?? 47}) alongside Government ({stats?.by_type?.Government ?? 145}) &amp; Autonomous ({stats?.by_type?.Autonomous ?? 1}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'directory', label: 'All 513 Colleges' },
            { id: 'recommended', label: 'AI Recommended' },
            { id: 'compare', label: `Compare (${compareIds.length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'directory' | 'recommended' | 'compare')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-400 text-white shadow'
                  : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'directory' && (
        <>
          {/* Filters */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Search colleges"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search college, city, or exam (KREE, JEE, NEET)..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <select
              aria-label="Filter by institution type"
              value={instType}
              onChange={(e) => {
                setInstType(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all">All Types ({stats?.total ?? 513})</option>
              <option value="Private">Private ({stats?.by_type?.Private ?? 320})</option>
              <option value="Deemed">Deemed ({stats?.by_type?.Deemed ?? 47})</option>
              <option value="Government">Government ({stats?.by_type?.Government ?? 145})</option>
              <option value="Autonomous">Autonomous ({stats?.by_type?.Autonomous ?? 1})</option>
            </select>

            <select
              aria-label="Filter by state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all">All {stats?.states_count ?? 28} States</option>
              {(stats?.states || []).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by course"
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all">All Courses</option>
              <option value="CSE">B.Tech CSE</option>
              <option value="AI">AI &amp; ML</option>
              <option value="Data Science">Data Science</option>
              <option value="Biotech">Biotechnology</option>
              <option value="MBBS">MBBS / Medical</option>
              <option value="BBA">BBA / MBA</option>
              <option value="ECE">ECE / VLSI</option>
              <option value="Mechanical">Mechanical</option>
            </select>

            <select
              aria-label="Filter by budget and verification"
              value={`${verification}|${maxFee}`}
              onChange={(e) => {
                const [v, f] = e.target.value.split('|');
                setVerification(v);
                setMaxFee(f);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all|all">Any Budget &amp; Status</option>
              <option value="verified|all">Verified Only ({stats?.verified_count ?? 119})</option>
              <option value="all|2">Budget ≤ ₹2L / yr</option>
              <option value="all|4">Budget ≤ ₹4L / yr</option>
              <option value="verified|3">Verified &amp; ≤ ₹3L / yr</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Showing {colleges.length} of {total} matching institutions (Page {page})</span>
            <label className="inline-flex items-center gap-2">
              <span className="text-[11px] text-slate-400">Sort Order:</span>
              <select
                aria-label="Sort colleges"
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as 'default' | 'nirf' | 'alphabetical' | 'fee_low');
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-[11px] text-white"
              >
                <option value="default">Featured &amp; Verified First</option>
                <option value="nirf">NIRF Rank Order (Neutral)</option>
                <option value="alphabetical">Alphabetical (A–Z)</option>
                <option value="fee_low">Lowest Fee First</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : colleges.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/60 text-center text-sm text-slate-400">
              No colleges matched your filters.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {colleges.map((c) => {
                const saved = isSaved(c.id);
                const selectedCompare = compareIds.includes(c.id);
                return (
                  <GlowCard3D
                    key={c.id}
                    className={`p-5 rounded-2xl border space-y-3.5 ${
                      c.is_featured_premier
                        ? 'bg-gradient-to-br from-indigo-950/90 to-[#0b102c] border-sky-400/60 shadow-[0_0_28px_rgba(56,189,248,0.18)]'
                        : 'bg-[#0b102c] border-indigo-900/70 hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {c.is_featured_premier && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white font-bold inline-flex items-center gap-1">
                              <Star className="w-2.5 h-2.5 fill-current" /> FEATURED PREMIER
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                            {c.institution_type}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-semibold">
                            {c.nirf_rank}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1 ${
                              c.verification_status === 'verified'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            {c.verification_status === 'verified' ? 'Verified' : 'Registry Listed (Unverified)'}
                          </span>
                        </div>
                        <h2 className="text-base font-bold text-white">{c.name}</h2>
                        <div className="text-xs text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {c.city}, {c.state} • {c.naac_grade}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={selectedCompare ? `Remove ${c.short_name} from comparison` : `Add ${c.short_name} to comparison`}
                          aria-pressed={selectedCompare}
                          onClick={() => toggleCompare(c.id)}
                          title="Add to Compare"
                          className={`p-2 rounded-lg border text-xs ${
                            selectedCompare
                              ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                              : 'bg-[#070b20] border-indigo-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Columns2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={saved ? `Remove ${c.short_name} from saved colleges` : `Save ${c.short_name}`}
                          aria-pressed={saved}
                          onClick={() => onToggleSaved('college', String(c.id), c.short_name)}
                          title="Save college"
                          className={`p-2 rounded-lg border ${
                            saved
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-[#070b20] border-indigo-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2 rounded-xl bg-[#070b20] border border-indigo-950">
                        <div className="text-[10px] text-slate-400">Highest CTC</div>
                        <div className="font-bold text-emerald-300 truncate">{c.highest_ctc}</div>
                        {c.placement_status !== 'verified' && (
                          <div className="text-[9px] text-amber-300/80">Unverified</div>
                        )}
                      </div>
                      <div className="p-2 rounded-xl bg-[#070b20] border border-indigo-950">
                        <div className="text-[10px] text-slate-400">Avg Package</div>
                        <div className="font-bold text-white truncate">{c.avg_ctc}</div>
                        {c.placement_status !== 'verified' && (
                          <div className="text-[9px] text-amber-300/80">Unverified</div>
                        )}
                      </div>
                      <div className="p-2 rounded-xl bg-[#070b20] border border-indigo-950">
                        <div className="text-[10px] text-slate-400">Annual Fee</div>
                        <div className="font-bold text-sky-300 truncate">{c.annual_fee_inr}</div>
                        {c.fee_status !== 'verified' && (
                          <div className="text-[9px] text-amber-300/80">Unverified</div>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-300">
                      <span className="text-slate-400">Eligibility:</span> {c.eligibility_summary} •{' '}
                      <span className="text-slate-400">Exams:</span> {c.entrance_exams.join(', ')}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {c.courses.map((course) => (
                          <span
                            key={course}
                            className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-[10px] text-slate-300"
                          >
                            {course}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {c.website_url ? (
                          <a
                            href={c.website_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
                          >
                            <Globe className="w-3 h-3" />
                            Official Site
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : (
                          <span className="text-[10px] text-amber-300/80">
                            Official website not verified.
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedCollege(c)}
                          className="text-[11px] font-semibold text-sky-400 hover:text-cyan-300"
                        >
                          Full Details →
                        </button>
                      </div>
                    </div>
                  </GlowCard3D>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {total > 18 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-400">
                Page {page} of {Math.ceil(total / 18)}
              </span>
              <button
                disabled={page * 18 >= total}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'recommended' && (
        !user ? (
          <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-sky-400 mx-auto" />
            <h2 className="text-base font-bold text-white">Sign in for Personalized College Recommendations</h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Log in to match colleges against your 12th marks, preferred states, budget, and Random Forest career prediction.
            </p>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold"
              >
                Sign In
              </button>
              <button
                onClick={() => loginDemo('student')}
                className="px-4 py-2 rounded-xl bg-[#070b20] border border-indigo-800 text-sky-300 text-xs font-semibold"
              >
                Demo Student
              </button>
            </div>
          </div>
        ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            Personalized institutional matches for <strong className="text-white">{targetCareer}</strong> — ranked by degree alignment, academic stream, location preference, and verified fee budget.
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {recommended.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-sky-300">
                        {c.institution_type} • {c.nirf_rank} • {c.city}, {c.state}
                      </span>
                      <h2 className="text-base font-bold text-white">{c.name}</h2>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold shrink-0">
                      {c.recommendation_score}% Fit
                    </span>
                  </div>
                  {c.eligibility_fit && (
                    <div className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-medium ${
                      c.eligibility_fit === 'aspirational'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                        : c.eligibility_fit === 'exploratory' || c.eligibility_fit === 'verify'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    }`}>
                      <strong>
                        {c.eligibility_fit === 'aspirational'
                          ? 'Aspirational Cutoff:'
                          : c.eligibility_fit === 'exploratory'
                            ? 'Exploratory Option:'
                            : c.eligibility_fit === 'eligible'
                              ? 'Baseline Aligned:'
                              : 'Verify Eligibility:'}
                      </strong>{' '}
                      {c.eligibility_hint}
                    </div>
                  )}
                  <p className="text-xs text-indigo-200 bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-2.5">
                    {c.explanation}
                  </p>
                  <div className="text-xs text-slate-400">
                    Fee: {c.annual_fee_inr} • Highest CTC: {c.highest_ctc} • Exams: {c.entrance_exams.join(', ') || 'Verify on portal'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-950 text-xs">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCollege(c)}
                      className="px-3 py-1.5 rounded-lg bg-[#070b20] border border-indigo-800 text-slate-200 hover:border-sky-400 font-semibold"
                    >
                      Details &amp; Courses
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/scholarships?tab=calculator&tuition=${c.fee_numeric_lakh || 2.0}&college=${encodeURIComponent(c.short_name)}&verified=${hasVerifiedFee(c) ? '1' : '0'}`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-600/25 font-semibold inline-flex items-center gap-1"
                    >
                      <Calculator className="w-3 h-3" />
                      Simulate Fee Plan
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSaved('college', String(c.id), c.short_name)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-sky-300 font-semibold"
                  >
                    {isSaved(c.id) ? 'Saved ✓' : 'Bookmark'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        )
      )}

      {tab === 'compare' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            Select up to 4 colleges from the directory using the compare icon (defaults to top 3 verified benchmarks if none selected).
          </p>
          <div className="overflow-x-auto rounded-2xl bg-[#0b102c] border border-indigo-900/70">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-indigo-950 text-slate-400">
                <tr>
                  <th className="p-4">Metric</th>
                  {compared.map((c) => (
                    <th key={c.id} className="p-4 text-white font-bold min-w-[200px]">
                      {c.short_name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-950 text-slate-200">
                {[
                  ['Institution Type', (c: College) => c.institution_type],
                  ['Location', (c: College) => `${c.city}, ${c.state}`],
                  ['NIRF Rank', (c: College) => c.nirf_rank || 'Not available'],
                  ['NAAC Grade', (c: College) => c.naac_grade || 'Not available'],
                  ['Annual Fee', (c: College) => c.annual_fee_inr || 'Not available'],
                  ['Highest CTC', (c: College) => c.highest_ctc || 'Not available'],
                  ['Average CTC', (c: College) => c.avg_ctc || 'Not available'],
                  ['Entrance Exams', (c: College) => (c.entrance_exams.length ? c.entrance_exams.join(', ') : 'Not available')],
                  ['Official Website', (c: College) => c.website_url || 'Official website not verified.'],
                  ['Admissions Page', (c: College) => c.admissions_url || 'Not available'],
                  ['Verification', (c: College) => (c.verification_status === 'verified' ? 'Verified' : 'AICTE/UGC Registry')],
                  ['Last Verified', (c: College) => c.verified_at || 'Not available']
                ].map(([label, fn]) => (
                  <tr key={label as string}>
                    <td className="p-4 font-semibold text-slate-400">{label as string}</td>
                    {compared.map((c) => {
                      const val = (fn as (x: College) => string)(c);
                      const isUrl = (label === 'Official Website' || label === 'Admissions Page') && val.startsWith('http');
                      return (
                        <td key={c.id} className="p-4">
                          {isUrl ? (
                            <a
                              href={val}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sky-300 hover:text-cyan-200 underline break-all"
                            >
                              {val}
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            val
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* College Detail Modal */}
      {selectedCollege && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedCollege.name}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCollege(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#0b102c] border border-indigo-500/40 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-2 text-[11px] mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-sky-300 font-bold">
                    {selectedCollege.institution_type}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      selectedCollege.verification_status === 'verified'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {selectedCollege.verification_status === 'verified' ? 'Verified Metrics' : 'Unverified Registry Entry'}
                  </span>
                  <span className="text-slate-300">{selectedCollege.nirf_rank} • {selectedCollege.naac_grade}</span>
                </div>
                <h2 className="text-xl font-extrabold text-white">{selectedCollege.name}</h2>
                <p className="text-xs text-slate-400 mt-1">{selectedCollege.city}, {selectedCollege.state}</p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedCollege(null)}
                className="px-3 py-1.5 rounded-lg bg-[#070b20] text-slate-300 hover:text-white text-xs"
              >
                Close ✕
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-indigo-900/70">
              <SmartImage
                src={PLATFORM_IMAGES.campusPlaceholder.src}
                alt={`Generic academic hall illustration for ${selectedCollege.name}`}
                aspectClass="aspect-[16/9]"
                className="max-h-44 w-full"
              />
              <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#06091e]/85 border border-indigo-800/70 text-[10px] font-medium text-slate-200">
                {selectedCollege.name} • Representative academic illustration (official campus photo pending)
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950">
                <div className="text-slate-400">Annual Fee</div>
                <div className="font-bold text-sky-300 mt-1">{selectedCollege.annual_fee_inr || 'Not available'}</div>
                <div className={`text-[10px] mt-0.5 ${selectedCollege.fee_status === 'verified' ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {selectedCollege.fee_status === 'verified' ? 'Verified Fee Record' : 'Unverified — check official site'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950">
                <div className="text-slate-400">Highest CTC</div>
                <div className="font-bold text-emerald-300 mt-1">{selectedCollege.highest_ctc || 'Not available'}</div>
                <div className={`text-[10px] mt-0.5 ${selectedCollege.placement_status === 'verified' ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {selectedCollege.placement_status === 'verified' ? 'Verified Placement Data' : 'Unverified — check official report'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950">
                <div className="text-slate-400">Average CTC</div>
                <div className="font-bold text-white mt-1">{selectedCollege.avg_ctc || 'Not available'}</div>
                <div className={`text-[10px] mt-0.5 ${selectedCollege.placement_status === 'verified' ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {selectedCollege.placement_status === 'verified' ? 'Verified Placement Data' : 'Unverified — check official report'}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1">
                <div className="text-slate-400 font-semibold">Official Website</div>
                {selectedCollege.website_url ? (
                  <a
                    href={selectedCollege.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 font-semibold underline break-all"
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    {selectedCollege.website_url}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <div className="text-amber-300 font-medium">Official website not verified.</div>
                )}
              </div>
              <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1">
                <div className="text-slate-400 font-semibold">Admissions Page</div>
                {selectedCollege.admissions_url ? (
                  <a
                    href={selectedCollege.admissions_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sky-300 hover:text-cyan-200 font-semibold underline break-all"
                  >
                    {selectedCollege.admissions_url}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <div className="text-slate-400">Not available</div>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div><strong className="text-slate-200">College Type:</strong> <span className="text-slate-300">{selectedCollege.institution_type}</span></div>
              <div><strong className="text-slate-200">Location:</strong> <span className="text-slate-300">{selectedCollege.city}, {selectedCollege.state}</span></div>
              <div><strong className="text-slate-200">Verified Information:</strong> <span className={selectedCollege.verification_status === 'verified' ? 'text-emerald-300' : 'text-amber-300'}>{selectedCollege.verification_status === 'verified' ? 'Verified Official Institutional Record' : 'Unverified State Registry Record (Pending Institutional Audit)'}</span></div>
              <div><strong className="text-slate-200">Eligibility:</strong> <span className="text-slate-300">{selectedCollege.eligibility_summary || 'Not available'}</span></div>
              <div><strong className="text-slate-200">Entrance Exams:</strong> <span className="text-sky-300">{selectedCollege.entrance_exams.length ? selectedCollege.entrance_exams.join(', ') : 'Not available'}</span></div>
              <div><strong className="text-slate-200">NIRF / Ranking Year:</strong> <span className="text-slate-300">{selectedCollege.ranking_year ? String(selectedCollege.ranking_year) : 'Not available — verify ranking cycle'}</span></div>
              <div><strong className="text-slate-200">Hostel Info:</strong> <span className="text-slate-300">{selectedCollege.hostel_info || 'Not available — verify on official website'}</span></div>
              <div><strong className="text-slate-200">Scholarships / Financial Aid:</strong> <span className="text-slate-300">{selectedCollege.scholarship_notes || 'Not available — verify on official website'}</span></div>
              <div><strong className="text-slate-200">Campus Facilities:</strong> <span className="text-slate-300">{selectedCollege.campus_facilities || 'Not available — verify on official website'}</span></div>
              <div><strong className="text-slate-200">Contact:</strong> <span className="text-slate-300">{selectedCollege.contact_info || 'Not available'}</span></div>
              <div><strong className="text-slate-200">Data Source:</strong> <span className="text-slate-400">{selectedCollege.source_reference || 'Not available'}</span></div>
              <div><strong className="text-slate-200">Last Verification Date:</strong> <span className="text-slate-400">{selectedCollege.verified_at || 'Not available'}</span></div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-200 mb-2">Courses (Click to explore matching curated courses)</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedCollege.courses.length ? (
                  selectedCollege.courses.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedCollege(null);
                        navigate(`/courses?q=${encodeURIComponent(c)}`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-950 hover:border-sky-400 text-xs text-sky-200 transition"
                    >
                      {c} →
                    </button>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">Not available</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const feeVal = selectedCollege.fee_numeric_lakh || 2.0;
                  const verifiedFlag = hasVerifiedFee(selectedCollege) ? '1' : '0';
                  const name = selectedCollege.short_name || selectedCollege.name;
                  setSelectedCollege(null);
                  navigate(`/scholarships?tab=calculator&tuition=${feeVal}&college=${encodeURIComponent(name)}&verified=${verifiedFlag}`);
                }}
                className="px-4 py-2 rounded-xl bg-sky-600/20 border border-sky-500/40 text-sky-200 hover:bg-sky-600/30 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Calculator className="w-3.5 h-3.5" />
                Simulate Fee Plan
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!user || user.role !== 'student') {
                    onTrackNotice?.('Sign in as a student to track college applications.');
                    navigate('/login');
                    return;
                  }
                  try {
                    await studentApi.createApplication({
                      item_type: 'college',
                      reference_slug: selectedCollege.slug,
                      title: `${selectedCollege.name}`,
                      status: 'shortlisted',
                      deadline_date: 'Verify active admission cycle',
                      priority: (selectedCollege.recommendation_score || 0) >= 75 ? 'high' : 'medium',
                      official_url: selectedCollege.admissions_url || selectedCollege.website_url || '',
                      notes: `${selectedCollege.city}, ${selectedCollege.state} • Fee: ${selectedCollege.annual_fee_inr}`
                    });
                    onTrackNotice?.(`${selectedCollege.short_name} added to Application Tracker!`);
                    setSelectedCollege(null);
                    navigate('/applications');
                  } catch (err) {
                    onTrackNotice?.(err instanceof Error ? err.message : 'Unable to track college');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-600/30 text-xs font-semibold"
              >
                + Track Application
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(selectedCollege.id)}
                className="px-4 py-2 rounded-xl bg-[#070b20] border border-indigo-800 text-xs text-sky-300 font-semibold"
              >
                {compareIds.includes(selectedCollege.id) ? 'Selected for Compare' : '+ Add to Compare'}
              </button>
              <button
                type="button"
                onClick={() => onToggleSaved('college', String(selectedCollege.id), selectedCollege.short_name)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                {isSaved(selectedCollege.id) ? 'Saved ✓' : 'Bookmark College'}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
