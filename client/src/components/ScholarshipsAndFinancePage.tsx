import {
  Award,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  IndianRupee,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { FeePlanBreakdown, Scholarship, StudentProfile } from '../types';
import AiLimitationNotice from './AiLimitationNotice';
import { Button3D, GlowCard3D, PageTransition } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function ScholarshipsAndFinancePage({
  profile,
  onNotify
}: {
  profile: StudentProfile | null;
  onNotify: (msg: string) => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'scholarships' | 'calculator'>(() =>
    searchParams.get('tab') === 'calculator' || searchParams.has('tuition') ? 'calculator' : 'scholarships'
  );
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [planError, setPlanError] = useState('');
  const [trackingSlug, setTrackingSlug] = useState('');
  const [feeSourceCollege, setFeeSourceCollege] = useState(() => searchParams.get('college') || '');
  const [feeSourceVerified, setFeeSourceVerified] = useState(() => searchParams.get('verified') === '1');

  // Financial & Fee Planner inputs
  const [tuitionLakh, setTuitionLakh] = useState<number>(() => {
    const raw = Number(searchParams.get('tuition'));
    return Number.isFinite(raw) && raw > 0 ? Math.min(40, Math.max(0.05, raw)) : profile?.budget_lpa_max || 2.0;
  });

  useEffect(() => {
    const tParam = searchParams.get('tab');
    const rawTuition = searchParams.get('tuition');
    const collegeParam = searchParams.get('college') || '';
    const verParam = searchParams.get('verified') === '1';
    if (tParam === 'calculator' || rawTuition) {
      setTab('calculator');
    }
    if (rawTuition) {
      const val = Number(rawTuition);
      if (Number.isFinite(val) && val > 0) {
        setTuitionLakh(Math.min(40, Math.max(0.05, val)));
      }
      setFeeSourceCollege(collegeParam);
      setFeeSourceVerified(verParam);
    }
  }, [searchParams]);
  const [durationYears, setDurationYears] = useState<number>(4);
  const [livingLakh, setLivingLakh] = useState<number>(0.85);
  const [scholarshipLakh, setScholarshipLakh] = useState<number>(0.5);
  const [familyLakh, setFamilyLakh] = useState<number>(3.0);
  const [interestPct, setInterestPct] = useState<number>(9.5);
  const [tenureYears, setTenureYears] = useState<number>(7);
  const [plan, setPlan] = useState<FeePlanBreakdown | null>(null);

  const loadScholarships = useCallback(() => {
    setLoading(true);
    setLoadError('');
    const loader =
      user && user.role === 'student'
        ? studentApi.matchedScholarships().then((r) => r.scholarships)
        : catalogApi.scholarships({ q, category }).then((r) => r.scholarships);

    loader
      .then((list) => setScholarships(list))
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Unable to load scholarships.'))
      .finally(() => setLoading(false));
  }, [user, q, category]);

  useEffect(() => {
    loadScholarships();
  }, [loadScholarships]);

  const computePlan = useCallback(() => {
    setPlanError('');
    catalogApi
      .computeFeePlan({
        annual_tuition_lakh: tuitionLakh,
        duration_years: durationYears,
        annual_living_lakh: livingLakh,
        annual_scholarship_lakh: scholarshipLakh,
        family_contribution_lakh: familyLakh,
        loan_interest_rate_pct: interestPct,
        loan_tenure_years: tenureYears
      })
      .then((r) => setPlan(r.plan))
      .catch((err) => setPlanError(err instanceof Error ? err.message : 'Unable to calculate fee plan.'));
  }, [tuitionLakh, durationYears, livingLakh, scholarshipLakh, familyLakh, interestPct, tenureYears]);

  useEffect(() => {
    computePlan();
  }, [computePlan]);

  const filteredScholarships = scholarships.filter((sc) => {
    const matchCat = category === 'all' || sc.category.toLowerCase() === category.toLowerCase();
    const needle = q.trim().toLowerCase();
    const matchQ =
      !needle ||
      sc.title.toLowerCase().includes(needle) ||
      sc.provider.toLowerCase().includes(needle) ||
      sc.award_amount_display.toLowerCase().includes(needle);
    return matchCat && matchQ;
  });

  const handleTrackScholarship = async (sc: Scholarship) => {
    if (!user || user.role !== 'student') {
      onNotify('Sign in as a student to track scholarship applications.');
      navigate('/login');
      return;
    }
    setTrackingSlug(sc.slug);
    try {
      await studentApi.createApplication({
        item_type: 'scholarship',
        reference_slug: sc.slug,
        title: sc.title,
        status: 'preparing',
        deadline_date: sc.deadline_iso || sc.application_window,
        priority: 'high',
        official_url: sc.official_url,
        notes: `${sc.provider} • Est. Benefit: ${sc.award_amount_display}`,
        checklist: sc.required_documents.map((doc) => ({ label: `Prepare: ${doc}`, done: false }))
      });
      onNotify('Scholarship added to your Application Tracker.');
      navigate('/applications');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to track scholarship');
    } finally {
      setTrackingSlug('');
    }
  };

  const applyToCalculator = (sc: Scholarship) => {
    setScholarshipLakh(sc.annual_benefit_lakh);
    setTab('calculator');
    onNotify(`Applied ${sc.annual_benefit_lakh.toFixed(2)}L/yr scholarship estimate into Financial Planner.`);
  };

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 grid lg:grid-cols-[1.5fr_240px] gap-5 items-center">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
              <Award className="w-3 h-3" /> Verified Financial Aid &amp; Cost Planner
            </div>
            <h1 className="text-2xl font-extrabold text-white">Scholarships &amp; Fee Planning Studio</h1>
            <p className="text-xs text-slate-300 max-w-2xl">
              Discover central, state, AICTE, and merit scholarships matched to your academic profile, then simulate total degree cost,
              scholarship offsets, and monthly education loan EMIs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTab('scholarships')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${
                tab === 'scholarships'
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow'
                  : 'bg-[#070b20] border border-indigo-900/70 text-slate-300 hover:text-white'
              }`}
            >
              <Award className="w-4 h-4" />
              Scholarships ({filteredScholarships.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('calculator')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${
                tab === 'calculator'
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow'
                  : 'bg-[#070b20] border border-indigo-900/70 text-slate-300 hover:text-white'
              }`}
            >
              <Calculator className="w-4 h-4" />
              Fee &amp; EMI Planner
            </button>
          </div>
        </div>
        <SmartImage
          src={PLATFORM_IMAGES.scholarshipsFinance.src}
          alt={PLATFORM_IMAGES.scholarshipsFinance.alt}
          aspectClass="aspect-[16/9]"
          className="rounded-xl border border-indigo-900/70 shadow-lg"
          eager
        />
      </div>

      <AiLimitationNotice variant="financial" />

      {tab === 'scholarships' ? (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search NSP, AICTE Pragati, INSPIRE, PM-Vidyalaxmi, Merit..."
                aria-label="Search scholarships"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white placeholder:text-slate-500"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter scholarship category"
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all">All Scholarship Categories</option>
              <option value="Government Merit">Government Merit</option>
              <option value="Means / Income-Based">Means / Income-Based</option>
              <option value="Women in STEM">Women in STEM</option>
              <option value="Research & Science">Research &amp; Science</option>
              <option value="Institutional Merit">Institutional Merit</option>
            </select>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading verified scholarships...</div>
          ) : loadError ? (
            <div className="p-6 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-center space-y-3">
              <p className="text-xs text-rose-200 font-semibold">{loadError}</p>
              <button
                type="button"
                onClick={loadScholarships}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Loading Scholarships
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredScholarships.map((sc) => (
                <GlowCard3D
                  key={sc.id}
                  className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col justify-between gap-4 min-w-0"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">
                          {sc.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          {sc.verification_status === 'verified' ? `Verified (${sc.verified_at || '2026-11-29'})` : 'Pending'}
                        </span>
                      </div>
                      {typeof sc.profile_match === 'boolean' && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            sc.profile_match
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                          }`}
                        >
                          {sc.profile_match ? 'Profile Academic Match' : 'Check Criteria'}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="text-base font-extrabold text-white">{sc.title}</h2>
                      <div className="text-xs text-sky-300 mt-0.5">{sc.provider}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">Award Benefit</div>
                        <div className="font-bold text-emerald-300 mt-0.5">{sc.award_amount_display}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Eligibility Thresholds</div>
                        <div className="font-semibold text-white mt-0.5">
                          Min Marks: {sc.min_marks_pct}% • Income:{' '}
                          {sc.max_family_income_lpa > 0 ? `<= ₹${sc.max_family_income_lpa}L/yr` : 'Merit / No Income Cap'}
                        </div>
                      </div>
                    </div>

                    {sc.match_reason && (
                      <div className="text-[11px] text-cyan-200 bg-cyan-500/10 border border-cyan-500/25 px-3 py-2 rounded-xl">
                        <strong>Profile Fit:</strong> {sc.match_reason}
                      </div>
                    )}

                    <div className="text-xs text-slate-300 leading-relaxed">
                      <span className="text-slate-400 font-semibold">Renewal &amp; Notes: </span>
                      {sc.renewal_criteria}
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                        <FileText className="w-3 h-3 text-sky-400" /> Key Documents Required
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {sc.required_documents.map((d) => (
                          <span key={d} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-[10px] text-slate-300">
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 border-t border-indigo-950/80 pt-2 space-y-0.5">
                      <div>
                        <strong className="text-slate-300">Window:</strong> {sc.application_window} •{' '}
                        {sc.deadline_iso ? (
                          <span className="text-emerald-300">Confirmed ISO Deadline: {sc.deadline_iso}</span>
                        ) : (
                          <span>Exact ISO deadline unconfirmed</span>
                        )}
                      </div>
                      <div>
                        <strong className="text-slate-300">Source:</strong> {sc.source_reference} •{' '}
                        <strong className="text-slate-300">Verified At:</strong> {sc.verified_at || 'Unconfirmed'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-950">
                    <div className="flex flex-wrap gap-2">
                      {sc.official_url && (
                        <a
                          href={sc.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Official Portal
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => applyToCalculator(sc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-800/80 text-sky-300 text-xs font-semibold hover:text-white"
                      >
                        <Calculator className="w-3.5 h-3.5" /> Simulate in Planner
                      </button>
                    </div>
                    <Button3D
                      onClick={() => handleTrackScholarship(sc)}
                      disabled={trackingSlug === sc.slug}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      {trackingSlug === sc.slug ? 'Adding...' : 'Track Scholarship'}
                    </Button3D>
                  </div>
                </GlowCard3D>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 min-w-0">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-sky-400" />
              Program Cost &amp; Scholarship Inputs
            </h2>

            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] text-slate-400 w-full">Quick Institutional Fee Presets:</span>
              {[
                { label: 'Govt / Central Univ (₹0.4L/yr)', fee: 0.4, sch: 0.15 },
                { label: 'KARE / State Deemed (₹1.8L/yr)', fee: 1.8, sch: 0.75 },
                { label: 'IIT / NIT Approx (₹2.2L/yr)', fee: 2.2, sch: 0.35 },
                { label: 'Private Univ (₹3.5L/yr)', fee: 3.5, sch: 0.5 }
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setTuitionLakh(preset.fee);
                    setScholarshipLakh(preset.sch);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-900/70 text-[10px] text-slate-300 hover:text-white hover:border-sky-400/50"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {feeSourceCollege && (
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Loaded tuition estimate from <strong>{feeSourceCollege}</strong> ({tuitionLakh}L/yr) —{' '}
                  {feeSourceVerified ? 'Verified college fee figure.' : 'Unverified / approximate fee; confirm on college portal.'}
                </span>
                <button
                  type="button"
                  onClick={() => setFeeSourceCollege('')}
                  className="text-[11px] text-slate-300 underline"
                >
                  Clear tag
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-300">Annual Tuition Fee (₹ Lakhs)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="40"
                  value={tuitionLakh}
                  onChange={(e) => setTuitionLakh(Number(e.target.value) || 0.1)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">Degree Duration (Years)</span>
                <select
                  value={durationYears}
                  onChange={(e) => setDurationYears(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                >
                  <option value={3}>3 Years (B.Sc / BBA / B.Com)</option>
                  <option value={4}>4 Years (B.Tech / B.E. / B.Pharm)</option>
                  <option value={5}>5 Years (MBBS / B.Arch / Dual)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">Annual Hostel &amp; Living (₹ Lakhs)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="15"
                  value={livingLakh}
                  onChange={(e) => setLivingLakh(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">Est. Annual Scholarship (₹ Lakhs)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="20"
                  value={scholarshipLakh}
                  onChange={(e) => setScholarshipLakh(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">Total Family Savings (₹ Lakhs)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={familyLakh}
                  onChange={(e) => setFamilyLakh(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">Loan Interest Rate (% p.a.)</span>
                <input
                  type="number"
                  step="0.25"
                  min="1"
                  max="24"
                  value={interestPct}
                  onChange={(e) => setInterestPct(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-slate-300">Education Loan Repayment Tenure: {tenureYears} Years</span>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>
            </div>
          </div>

          {/* Computed Breakdown */}
          <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-emerald-400" />
                {durationYears}-Year Net Financial Projection
              </h2>
              <span className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Deterministic Calculator Output
              </span>
            </div>

            {planError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-between gap-2 text-xs text-rose-200">
                <span>{planError}</span>
                <button type="button" onClick={computePlan} className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold">
                  Retry
                </button>
              </div>
            )}

            {plan && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#070b20] border border-indigo-950">
                    <div className="text-[10px] text-slate-400">Gross Program Cost</div>
                    <div className="text-lg font-extrabold text-white mt-1">₹{plan.gross_total_lakh}L</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Tuition ₹{plan.gross_tuition_lakh}L + Living ₹{plan.gross_living_lakh}L
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070b20] border border-emerald-500/30">
                    <div className="text-[10px] text-emerald-300">Scholarship Offset</div>
                    <div className="text-lg font-extrabold text-emerald-300 mt-1">-₹{plan.total_scholarship_offset_lakh}L</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Over {plan.duration_years} years</div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070b20] border border-sky-500/35 col-span-2 sm:col-span-1">
                    <div className="text-[10px] text-sky-300">Net Out-of-Pocket</div>
                    <div className="text-lg font-extrabold text-sky-300 mt-1">₹{plan.net_total_cost_lakh}L</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Post scholarship savings</div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#070b20] to-indigo-950/60 border border-indigo-800/70 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Education Loan Principal</div>
                    <div className="text-xl font-black text-white mt-1">₹{plan.loan_principal_lakh}L</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Estimated Monthly EMI</div>
                    <div className="text-xl font-black text-cyan-300 mt-1">
                      ₹{plan.estimated_monthly_emi_inr.toLocaleString('en-IN')}/mo
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Total Interest Cost</div>
                    <div className="text-xl font-black text-amber-300 mt-1">₹{plan.estimated_interest_cost_lakh}L</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 text-xs text-slate-300 leading-relaxed">
                  <strong>Note:</strong> {plan.disclaimer}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
