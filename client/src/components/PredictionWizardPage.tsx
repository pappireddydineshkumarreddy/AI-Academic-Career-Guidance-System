import {
  Award,
  Building2,
  Check,
  ChevronRight,
  Cpu,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { getCareerAsset, PLATFORM_IMAGES } from '../data/visualAssets';
import type {
  CareerDomain,
  CareerRecommendation,
  College,
  ModelMetadata,
  PredictionRecord,
  StudentProfile
} from '../types';
import {
  AnimatedProgressBar,
  Button3D,
  FormattedText,
  GlowCard3D,
  PageTransition,
  StaggerContainer,
  StaggerItem
} from './MotionPrimitives';
import AiLimitationNotice from './AiLimitationNotice';
import SmartImage from './SmartImage';

const SKILLS_OPTIONS = [
  'Python', 'SQL', 'Linear Algebra', 'Statistics', 'PyTorch', 'Scikit-learn',
  'Algorithms', 'TypeScript', 'React', 'System Design', 'Docker', 'Kubernetes',
  'Terraform', 'Network Sec', 'SIEM', 'PowerBI', 'Tableau', 'SolidWorks',
  'Verilog', 'VLSI', 'AutoCAD', 'Biology', 'Financial Modeling', 'Accounting'
];

const INTEREST_KEYS = [
  { key: 'ai', label: 'AI & Machine Learning' },
  { key: 'data', label: 'Data Science & Stats' },
  { key: 'software', label: 'Software Engineering' },
  { key: 'cloud', label: 'Cloud & DevOps' },
  { key: 'security', label: 'Cybersecurity' },
  { key: 'analytics', label: 'BI & Analytics' },
  { key: 'business', label: 'Business & Product' },
  { key: 'mechanical', label: 'Mechanical & EV' },
  { key: 'electronics', label: 'Electronics & VLSI' },
  { key: 'civil', label: 'Civil & Infra' },
  { key: 'healthcare', label: 'Medical & Biotech' },
  { key: 'finance', label: 'Finance & Quant' }
];

const NEUTRAL_INTERESTS: Record<string, number> = {
  ai: 5,
  data: 5,
  software: 5,
  cloud: 5,
  security: 5,
  analytics: 5,
  business: 5,
  mechanical: 5,
  electronics: 5,
  civil: 5,
  healthcare: 5,
  finance: 5
};

function buildInitialForm(profile: StudentProfile | null) {
  return {
    grade_level: profile?.grade_level || '12th',
    tenth_marks: profile?.tenth_marks ?? 65,
    twelfth_marks: profile?.twelfth_marks ?? 65,
    stream: profile?.stream || 'Unknown',
    math_score: profile?.math_score ?? 55,
    physics_score: profile?.physics_score ?? 55,
    chemistry_score: profile?.chemistry_score ?? 55,
    biology_score: profile?.biology_score ?? 55,
    cs_score: profile?.cs_score ?? 55,
    problem_solving: profile?.problem_solving ?? 5.5,
    skills: profile?.skills ? [...profile.skills] : ([] as string[]),
    certificates: profile?.certificates ? [...profile.certificates] : ([] as string[]),
    interests: profile?.interests ? [...profile.interests] : ([] as string[]),
    higher_ed_preference: profile?.higher_ed_preference || 'Undecided / Exploring',
    preferred_locations: profile?.preferred_locations ? [...profile.preferred_locations] : ([] as string[]),
    budget_lpa_max: profile?.budget_lpa_max ?? 4.0
  };
}

function buildInitialInterests(profile: StudentProfile | null): Record<string, number> {
  const base = { ...NEUTRAL_INTERESTS };
  if (!profile) return base;
  const text = (profile.interests || []).join(' ').toLowerCase();
  const prefs = (profile.career_preferences || []).join(' ').toLowerCase();
  const combined = `${text} ${prefs}`;
  const streamLow = (profile.stream || '').toLowerCase();

  if (streamLow === 'bipc' || streamLow === 'pcb') base.healthcare = 8;
  if (streamLow === 'mec' || streamLow === 'cec' || streamLow === 'commerce') {
    base.finance = 7;
    base.business = 7;
  }
  const keywordBoosts: Array<[string, string[]]> = [
    ['ai', ['ai', 'ml', 'machine learning']],
    ['data', ['data science', 'statistics', 'data']],
    ['software', ['software', 'coding', 'developer']],
    ['cloud', ['cloud', 'devops']],
    ['security', ['cyber', 'security']],
    ['analytics', ['analytics', 'bi']],
    ['business', ['business', 'management', 'product']],
    ['mechanical', ['mechanical', 'robotics']],
    ['electronics', ['electronics', 'vlsi', 'hardware']],
    ['civil', ['civil', 'architecture']],
    ['healthcare', ['healthcare', 'medical', 'bio', 'mbbs', 'clinical']],
    ['finance', ['finance', 'accounting', 'ca', 'quant']]
  ];
  for (const [k, kws] of keywordBoosts) {
    if (kws.some((kw) => combined.includes(kw))) {
      base[k] = 8;
    }
  }
  return base;
}

export default function PredictionWizardPage({
  profile,
  careers = [],
  latestPrediction,
  modelMeta,
  kareCollege,
  onPredictionComplete,
  onGenerateRoadmap
}: {
  profile: StudentProfile | null;
  careers?: CareerDomain[];
  latestPrediction: PredictionRecord | null;
  modelMeta: ModelMetadata | null;
  kareCollege: College | null;
  onPredictionComplete: (pred: PredictionRecord, allRanked: CareerRecommendation[]) => void;
  onGenerateRoadmap: (slug: string) => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showWizard, setShowWizard] = useState(!latestPrediction);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [archetypeFilter, setArchetypeFilter] = useState<string>('All');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const [form, setForm] = useState(() => buildInitialForm(profile));
  const [interestRatings, setInterestRatings] = useState<Record<string, number>>(() => buildInitialInterests(profile));

  useEffect(() => {
    if (!profile || isDirty) return;
    setForm(buildInitialForm(profile));
    setInterestRatings(buildInitialInterests(profile));
  }, [profile, isDirty]);

  const [certInput, setCertInput] = useState('');
  const [locInput, setLocInput] = useState('');

  const updateForm = (patch: Partial<ReturnType<typeof buildInitialForm>>) => {
    setIsDirty(true);
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const resetToSavedProfile = () => {
    setIsDirty(false);
    setForm(buildInitialForm(profile));
    setInterestRatings(buildInitialInterests(profile));
  };

  const toggleSkill = (s: string) => {
    setIsDirty(true);
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(s) ? prev.skills.filter((x) => x !== s) : [...prev.skills, s]
    }));
  };

  const handlePredict = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        interest_ratings: interestRatings,
        include_gemini_explanation: true
      };
      const res = user ? await studentApi.predict(payload) : await catalogApi.predictPreview(payload);
      const enrichedPred = {
        ...res.prediction,
        confidence_tier: (res as unknown as { confidence_tier?: string }).confidence_tier,
        uncertainty_warning: (res as unknown as { uncertainty_warning?: string }).uncertainty_warning,
        stream_supported: (res as unknown as { stream_supported?: boolean }).stream_supported
      };
      onPredictionComplete(enrichedPred, res.all_ranked);
      setShowWizard(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Prediction failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const allTop3 = latestPrediction?.top_recommendations || [];
  const filteredTop3 = allTop3.filter(
    (r) => archetypeFilter === 'All' || r.archetype === archetypeFilter
  );
  const top3 = filteredTop3.filter((r) => r.confidence_pct >= 1.0);
  const omittedLowMatches = filteredTop3.filter((r) => r.confidence_pct < 1.0);

  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Results Header matching screenshots 12 & 13 */}
      {latestPrediction && !showWizard ? (
        <>
          <div className="p-6 sm:p-8 rounded-3xl bg-[#0b102c] border border-indigo-900/70 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-indigo-600/25 border border-indigo-500/40 text-sky-300 font-semibold inline-flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5" />
                    Random Forest ML Engine
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-800/80 text-slate-300">
                    {form.grade_level === '10th'
                      ? `Class 10th Exploratory • 10th Marks: ${form.tenth_marks}% • Target Stream: ${form.stream}`
                      : `Stream: ${form.stream} • 12th: ${form.twelfth_marks}% • Math: ${form.math_score}%`}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                    Synthetic Benchmark: {modelMeta?.test_accuracy ?? '--'}%
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Your Career Assessment Results
                </h1>
                <p className="text-xs text-slate-400 max-w-2xl">
                  Synthesized by Scikit-Learn Random Forest with {modelMeta?.training_samples ?? 4800} synthetic aptitude profiles across 12 career tracks. Guidance indicator only — not a guaranteed admission or career outcome.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button3D
                  onClick={() => {
                    setStep(1);
                    setShowWizard(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Retake / Adjust Inputs
                </Button3D>
                <button
                  onClick={() => navigate('/comparison')}
                  className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-slate-200 hover:border-sky-400"
                >
                  Compare Top 2
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-slate-200 hover:border-sky-400 inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print PDF
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
              <span className="text-[11px] text-slate-400 uppercase tracking-wider mr-1">Archetypes:</span>
              {['All', 'Tech & AI', 'Medical & Bio', 'Commerce & Finance', 'Core Engineering'].map((arch) => (
                <button
                  key={arch}
                  onClick={() => setArchetypeFilter(arch)}
                  className={`px-3 py-1 rounded-full border text-xs transition ${
                    archetypeFilter === arch
                      ? 'bg-indigo-600 border-indigo-400 text-white'
                      : 'bg-[#070b20] border-indigo-900/70 text-slate-300 hover:text-white'
                  }`}
                >
                  {arch}
                </button>
              ))}
            </div>
          </div>

          {/* Uncertainty / Stream Limitation Banner */}
          {(latestPrediction.uncertainty_warning || (top3[0] && top3[0].confidence_pct < 25)) && (
            <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-400/35 text-xs text-amber-100 space-y-1">
              <div className="font-bold text-amber-300">Low Confidence / Stream Coverage Notice</div>
              <p>
                {latestPrediction.uncertainty_warning ||
                  `Top match confidence is ${top3[0]?.confidence_pct}% across 12 synthetic archetypes. Treat Rank #1 as an exploratory starting point and compare Plan-B pathways below.`}
              </p>
            </div>
          )}

          {/* Top 3 Calibrated Career Recommendations */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-sky-400" />
                  Top 3 Calibrated Career Recommendations
                </h2>
                <p className="text-xs text-slate-400">
                  Evaluated strictly with Random Forest multi-class probabilities (Version {latestPrediction.model_version})
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-300">
                Readiness Score: {latestPrediction.readiness_score}%
              </span>
            </div>

            <StaggerContainer className="grid lg:grid-cols-3 gap-5">
              {top3.map((rec, idx) => {
                const domainArt = getCareerAsset(rec.slug);
                return (
                <StaggerItem key={rec.slug} className="h-full">
                  <GlowCard3D className="h-full p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 hover:border-cyan-500/45 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <SmartImage
                        src={domainArt.src}
                        alt={domainArt.alt}
                        className="rounded-xl border border-indigo-900/60"
                      />
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-sky-300 text-xs font-bold">
                          Rank #{idx + 1}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                          {rec.confidence_pct}% Match
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{rec.title}</h3>
                      <AnimatedProgressBar percent={rec.confidence_pct} className="h-2" />
                      <p className="text-xs text-slate-300">{rec.summary}</p>
                      <div className="text-xs text-slate-400">
                        Package: <strong className="text-cyan-300">{rec.package_lpa}</strong> • {rec.cagr}
                      </div>
                      <div
                        className={`text-[11px] p-2.5 rounded-xl border ${
                          rec.eligibility_status === 'ineligible'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                            : rec.eligible
                              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                              : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                        }`}
                      >
                        {rec.eligibility_note}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {rec.missing_skills.slice(0, 3).map((ms) => (
                          <span key={ms} className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px]">
                            Gap: {ms}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Button3D
                      onClick={() => onGenerateRoadmap(rec.slug)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold"
                    >
                      Generate 7-Stage Roadmap
                    </Button3D>
                  </GlowCard3D>
                </StaggerItem>
                );
              })}
            </StaggerContainer>
            {omittedLowMatches.length > 0 && (
              <div className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 text-[11px] text-slate-400">
                <strong className="text-slate-300">Low-similarity references omitted (&lt;1% RF pattern match):</strong>{' '}
                {omittedLowMatches.map((m) => `${m.title} (${m.confidence_pct}%)`).join(', ')}. Use{' '}
                <button type="button" onClick={() => navigate('/comparison')} className="text-sky-400 underline">
                  Career Comparison
                </button>{' '}
                to explore alternative fields directly.
              </div>
            )}
          </div>

          {/* Dual AI Architecture Visual Flow */}
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="text-slate-400 mr-1 uppercase tracking-wider">Pipeline:</span>
              {['Student Profile', 'Random Forest Prediction', 'Gemini LLM Explanation', 'Career Guidance'].map((stage, i, list) => (
                <span key={stage} className="inline-flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-800/80 text-sky-200">{stage}</span>
                  {i < list.length - 1 && <span className="text-cyan-400">→</span>}
                </span>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="flex gap-3 p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 items-center">
                <SmartImage
                  src={PLATFORM_IMAGES.randomForestMl.src}
                  alt={PLATFORM_IMAGES.randomForestMl.alt}
                  className="w-24 sm:w-28 rounded-lg shrink-0 border border-indigo-900/60"
                />
                <div className="min-w-0">
                  <div className="font-bold text-white">Scikit-Learn Random Forest</div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Decision-tree ensemble evaluating 21 student features (not an LLM).
                  </p>
                </div>
              </div>
              <div className="flex gap-3 p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 items-center">
                <SmartImage
                  src={PLATFORM_IMAGES.geminiNeuralLlm.src}
                  alt={PLATFORM_IMAGES.geminiNeuralLlm.alt}
                  className="w-24 sm:w-28 rounded-lg shrink-0 border border-indigo-900/60"
                />
                <div className="min-w-0">
                  <div className="font-bold text-white">Gemini LLM Explainer</div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Generates plain-language guidance; does not override probabilities or eligibility.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Gemini AI Explanation */}
          {latestPrediction.gemini_explanation && (
            <div className="p-6 rounded-2xl bg-[#0b102c] border border-violet-500/35 space-y-2">
              <div className="text-xs font-bold text-violet-300 flex items-center gap-2 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Google Gemini AI Grounded Explanation
              </div>
              <div className="text-xs text-slate-200 leading-relaxed">
                <FormattedText text={latestPrediction.gemini_explanation} />
              </div>
            </div>
          )}

          {/* Alternative Career Pathways (Ranks #4 - #6 from Random Forest probabilities) */}
          {(() => {
            const topSlugs = new Set((latestPrediction.top_recommendations || []).map((t) => t.slug));
            const probs = latestPrediction.probabilities || {};
            const alternatives = careers
              .filter((c) => !topSlugs.has(c.slug))
              .map((c) => ({ ...c, confidence_pct: probs[c.slug] ?? 0 }))
              .sort((a, b) => b.confidence_pct - a.confidence_pct)
              .slice(0, 3);
            if (!alternatives.length) return null;
            return (
              <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">Alternative &amp; Plan-B Career Pathways (Ranks #4–#6)</h3>
                    <p className="text-xs text-slate-400">
                      Adjacent career domains scored by the Random Forest model from your full 12-track probability distribution.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/comparison')}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                  >
                    Open Comparison Matrix →
                  </button>
                </div>
                <div className="grid md:grid-cols-3 gap-3">
                  {alternatives.map((alt, idx) => (
                    <div key={alt.slug} className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-semibold">Rank #{idx + 4}</span>
                          <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-sky-300 font-bold">{alt.confidence_pct}% fit</span>
                        </div>
                        <div className="font-bold text-white text-sm">{alt.title}</div>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{alt.summary}</p>
                        <div className="text-[10px] text-cyan-300">
                          Streams: {alt.required_stream.join(', ')} • {alt.package_lpa}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onGenerateRoadmap(alt.slug)}
                        className="w-full py-2 rounded-lg bg-[#0b102c] border border-indigo-800/80 hover:border-sky-400 text-xs font-semibold text-slate-200"
                      >
                        Explore {alt.title} Roadmap
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <AiLimitationNotice variant="ml" />

          {/* Recommended Colleges / Premier Engineering Partner when relevant */}
          {(() => {
            const topSlug = latestPrediction.top_recommendations?.[0]?.slug || '';
            const engPartnerRelevant = [
              'ai-ml-engineer',
              'data-scientist',
              'software-developer',
              'cloud-engineer',
              'cybersecurity-specialist',
              'mechanical-engineer',
              'electronics-engineer',
              'civil-engineer'
            ].includes(topSlug);
            return (
              <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-400" />
                      Recommended Colleges Matching {latestPrediction.predicted_career}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Filter verified Private, Deemed, and Government institutions offering aligned degree tracks.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/colleges')}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1"
                  >
                    Search All 513 Colleges <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {engPartnerRelevant && kareCollege ? (
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950/80 to-[#070b20] border border-sky-500/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-bold inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current" /> FEATURED ENGINEERING PARTNER
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">
                          {kareCollege.naac_grade} Grade
                        </span>
                        <span className="text-sky-300 font-semibold">{kareCollege.nirf_rank} in India</span>
                      </div>
                      <div className="text-lg font-bold text-white">{kareCollege.name}</div>
                      <div className="text-xs text-slate-300">
                        {kareCollege.city}, {kareCollege.state} • Fee: {kareCollege.annual_fee_inr} • Highest CTC: {kareCollege.highest_ctc}
                      </div>
                    </div>
                    <Button3D
                      onClick={() => navigate('/colleges?tab=recommended')}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold shrink-0"
                    >
                      View AI-Matched Colleges →
                    </Button3D>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <span className="text-slate-300">
                      Explore verified Medical, Commerce, Science, or Multi-disciplinary institutions tailored to <strong>{latestPrediction.predicted_career}</strong>.
                    </span>
                    <Button3D
                      onClick={() => navigate('/colleges?tab=recommended')}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold shrink-0"
                    >
                      View Recommended Colleges →
                    </Button3D>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-indigo-950 text-xs">
                  <button
                    type="button"
                    onClick={() => navigate(`/courses?career=${encodeURIComponent(topSlug)}`)}
                    className="px-3 py-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 hover:border-sky-400 text-sky-300 font-semibold"
                  >
                    Aligned Courses →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/projects-internships?tab=projects')}
                    className="px-3 py-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 hover:border-cyan-400 text-cyan-300 font-semibold"
                  >
                    Matched Projects →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/projects-internships?tab=internships')}
                    className="px-3 py-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 hover:border-emerald-400 text-emerald-300 font-semibold"
                  >
                    Matched Internships →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/exams')}
                    className="px-3 py-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 hover:border-violet-400 text-violet-300 font-semibold"
                  >
                    Eligible Exams →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/scholarships')}
                    className="px-3 py-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 hover:border-amber-400 text-amber-300 font-semibold"
                  >
                    Matched Scholarships →
                  </button>
                </div>
              </div>
            );
          })()}

          {/* AI Governance & Statistical Transparency */}
          <div className="p-5 rounded-2xl bg-[#090e26] border border-indigo-950 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                AI Governance &amp; Statistical Transparency
              </span>
              <span className="text-[11px] text-slate-400">Model Version: {latestPrediction.model_version}</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Random Forest multi-class predictions represent probabilistic matching calibrated on 4,800 synthetic student aptitude profiles (not proven real-world placement outcomes). Model confidence scores are not deterministic guarantees of success.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#0e1435] border border-indigo-900/60 text-slate-200">
                Classifier: <strong>Scikit-Learn Random Forest (200 trees)</strong>
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0e1435] border border-indigo-900/60 text-slate-200">
                Held-out Accuracy: <strong className="text-emerald-300">{modelMeta?.test_accuracy ?? '--'}%</strong>
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0e1435] border border-indigo-900/60 text-slate-200">
                Macro Precision: <strong className="text-cyan-300">{modelMeta?.macro_precision ?? '--'}%</strong>
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0e1435] border border-indigo-900/60 text-slate-200">
                Macro Recall: <strong className="text-indigo-300">{modelMeta?.macro_recall ?? '--'}%</strong>
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0e1435] border border-indigo-900/60 text-slate-200">
                Macro F1: <strong className="text-sky-300">{modelMeta?.macro_f1 ?? '--'}%</strong>
              </span>
              <span className="px-3 py-1 rounded-lg bg-[#0e1435] border border-indigo-900/60 text-slate-200">
                5-Fold CV: <strong className="text-violet-300">{modelMeta?.cv_5fold_accuracy ?? '--'}%</strong>
              </span>
            </div>
            {modelMeta?.dataset_limitations && (
              <p className="text-[11px] text-slate-400">
                <strong>Dataset Scope &amp; Limitations:</strong> {modelMeta.dataset_limitations}
              </p>
            )}
          </div>
        </>
      ) : (
        /* 3-Step Academic & Interest Profile Wizard */
        <form onSubmit={handlePredict} className="space-y-6 max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-white">3-Step Academic &amp; Career Wizard</h1>
              <p className="text-xs text-slate-400 mt-1">
                Powered by Scikit-Learn Random Forest (200 Trees). Wizard inputs adjust your preview and do not overwrite your saved profile until you update Profile.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px]">
                <span className={`px-2.5 py-0.5 rounded-full border font-semibold ${
                  profile && !isDirty
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : isDirty
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}>
                  {profile && !isDirty
                    ? 'Synced with Saved Profile'
                    : isDirty
                      ? 'Manual / Edited Assessment Inputs'
                      : 'Neutral Baseline Defaults — Enter Your Own Marks'}
                </span>
                {profile && isDirty && (
                  <button
                    type="button"
                    onClick={resetToSavedProfile}
                    className="text-sky-400 hover:underline font-semibold"
                  >
                    Reset to Saved Profile
                  </button>
                )}
              </div>
            </div>
            {latestPrediction && (
              <button
                type="button"
                onClick={() => setShowWizard(false)}
                className="text-xs text-sky-400 hover:underline"
              >
                View Previous Results
              </button>
            )}
          </div>

          {/* Wizard Step Indicator */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { n: 1, title: '1. Marks & Stream' },
              { n: 2, title: '2. Interests & Skills' },
              { n: 3, title: '3. Goals & Budget' }
            ].map((item) => (
              <button
                key={item.n}
                type="button"
                onClick={() => setStep(item.n as 1 | 2 | 3)}
                className={`p-3 rounded-xl border text-xs font-semibold transition ${
                  step === item.n
                    ? 'bg-indigo-600/30 border-cyan-400 text-white'
                    : step > item.n
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#0b102c] border-indigo-900/60 text-slate-400'
                }`}
              >
                {item.title}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
              {form.grade_level === '10th' && (
                <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-xs text-cyan-200 leading-relaxed">
                  <strong>Class 10th Exploratory Guidance Mode:</strong> Enter your Class 10 board marks alongside target/expected Class 12 &amp; subject affinities to explore after-10th stream trajectories (`MPC`, `BiPC`, `MEC`, `CEC`). Predictions highlight career alignment — not post-12th eligibility cutoffs.
                </div>
              )}
              <div className="grid sm:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="wizard-grade-stage" className="block text-xs text-slate-300 mb-1.5">Current Stage</label>
                  <select
                    id="wizard-grade-stage"
                    aria-label="Current academic stage"
                    value={form.grade_level}
                    onChange={(e) => updateForm({ grade_level: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  >
                    <option value="10th">After Class 10th</option>
                    <option value="12th">Class 12th / Inter</option>
                    <option value="Undergraduate">Undergraduate</option>
                    <option value="Graduate">Graduate</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="wizard-stream" className="block text-xs text-slate-300 mb-1.5">Stream</label>
                  <select
                    id="wizard-stream"
                    aria-label="Academic stream"
                    value={form.stream}
                    onChange={(e) => updateForm({ stream: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  >
                    <option value="Unknown">Unsure / Exploring Stream</option>
                    <option value="MPC">MPC / PCM</option>
                    <option value="BiPC">BiPC / PCB</option>
                    <option value="MEC">MEC / Commerce</option>
                    <option value="CEC">CEC</option>
                    <option value="Humanities">Arts / Humanities</option>
                    <option value="Diploma">Polytechnic / Diploma</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="wizard-tenth-marks" className="block text-xs text-slate-300 mb-1.5">10th Marks (%)</label>
                  <input
                    id="wizard-tenth-marks"
                    aria-label="10th Marks percentage"
                    type="number"
                    min={35}
                    max={100}
                    step="0.1"
                    value={form.tenth_marks}
                    onChange={(e) => updateForm({ tenth_marks: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="wizard-twelfth-marks" className="block text-xs text-slate-300 mb-1.5">
                    {form.grade_level === '10th' ? 'Target / Expected 12th (%)' : '12th Marks (%)'}
                  </label>
                  <input
                    id="wizard-twelfth-marks"
                    aria-label={form.grade_level === '10th' ? 'Target or Expected 12th percentage' : '12th Marks percentage'}
                    type="number"
                    min={35}
                    max={100}
                    step="0.1"
                    value={form.twelfth_marks}
                    onChange={(e) => updateForm({ twelfth_marks: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
                {[
                  { key: 'math_score', label: 'Mathematics' },
                  { key: 'physics_score', label: 'Physics' },
                  { key: 'chemistry_score', label: 'Chemistry' },
                  { key: 'biology_score', label: 'Biology' },
                  { key: 'cs_score', label: 'Computer Sci' },
                  { key: 'problem_solving', label: 'Problem Solving (1-10)', max: 10 }
                ].map((f) => (
                  <div key={f.key}>
                    <label htmlFor={`wizard-${f.key}`} className="block text-[11px] text-slate-400 mb-1">{f.label}</label>
                    <input
                      id={`wizard-${f.key}`}
                      aria-label={f.label}
                      type="number"
                      min={0}
                      max={f.max || 100}
                      step={f.max === 10 ? 0.5 : 0.1}
                      value={form[f.key as keyof typeof form] as number}
                      onChange={(e) => updateForm({ [f.key]: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <Button3D
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                >
                  Next: Interests &amp; Skills →
                </Button3D>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-white mb-3">Rate Your Vocational Interests (1–10)</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {INTEREST_KEYS.map((item) => (
                    <div key={item.key} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-200">{item.label}</span>
                        <span className="font-bold text-cyan-300">{interestRatings[item.key]}/10</span>
                      </div>
                      <input
                        type="range"
                        aria-label={`Interest rating for ${item.label}`}
                        min={1}
                        max={10}
                        value={interestRatings[item.key]}
                        onChange={(e) =>
                          setInterestRatings((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-cyan-400"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">Current Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {SKILLS_OPTIONS.map((skill) => {
                    const active = form.skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`px-3 py-1.5 rounded-lg text-xs border flex items-center gap-1 ${
                          active
                            ? 'bg-indigo-600/30 border-cyan-400 text-white'
                            : 'bg-[#070b20] border-indigo-950 text-slate-400'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-cyan-400" />}
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">
                  Certificates (Optional — NOT mandatory after 12th)
                </label>
                <div className="flex gap-2 max-w-md">
                  <input
                    id="wizard-certificate-input"
                    aria-label="Optional certificate"
                    type="text"
                    value={certInput}
                    onChange={(e) => setCertInput(e.target.value)}
                    placeholder="Optional certificate (leave blank if none)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!certInput.trim()) return;
                      setForm((p) => ({ ...p, certificates: [...p.certificates, certInput.trim()] }));
                      setCertInput('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="flex justify-between">
                <button type="button" onClick={() => setStep(1)} className="text-xs text-slate-400 hover:text-white">
                  ← Back
                </button>
                <Button3D
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                >
                  Next: Higher Ed &amp; Budget →
                </Button3D>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wizard-higher-ed" className="block text-xs text-slate-300 mb-1.5">Higher Education Preference</label>
                  <select
                    id="wizard-higher-ed"
                    aria-label="Higher education preference"
                    value={form.higher_ed_preference}
                    onChange={(e) => setForm({ ...form, higher_ed_preference: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  >
                    <option>B.Tech / Engineering</option>
                    <option>MBBS / Healthcare / Biotech</option>
                    <option>B.Sc. / Data Science</option>
                    <option>BBA / MBA / Finance</option>
                    <option>Polytechnic Diploma</option>
                    <option>M.Tech / MS Abroad</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wizard-budget" className="block text-xs text-slate-300 mb-1.5">
                    Max Annual College Budget (₹ Lakhs / yr): <strong>₹{form.budget_lpa_max}L</strong>
                  </label>
                  <input
                    id="wizard-budget"
                    aria-label="Maximum annual college budget in lakhs"
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={form.budget_lpa_max}
                    onChange={(e) => setForm({ ...form, budget_lpa_max: Number(e.target.value) })}
                    className="w-full accent-cyan-400 mt-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">Preferred Study Locations (States)</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.preferred_locations.map((loc) => (
                    <span
                      key={loc}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          preferred_locations: p.preferred_locations.filter((x) => x !== loc)
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/25 border border-indigo-500/40 text-xs text-white cursor-pointer"
                    >
                      {loc} ×
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 max-w-sm">
                  <input
                    id="wizard-location-input"
                    aria-label="Add preferred study state"
                    type="text"
                    value={locInput}
                    onChange={(e) => setLocInput(e.target.value)}
                    placeholder="Add state (e.g. Maharashtra)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!locInput.trim()) return;
                      setForm((p) => ({
                        ...p,
                        preferred_locations: [...p.preferred_locations, locInput.trim()]
                      }));
                      setLocInput('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button type="button" onClick={() => setStep(2)} className="text-xs text-slate-400 hover:text-white">
                  ← Back
                </button>
                <Button3D
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-sm font-semibold flex items-center gap-2 shadow-lg"
                >
                  <Sparkles className="w-4 h-4" />
                  {submitting ? 'Running Random Forest & Gemini...' : 'Run Random Forest Prediction'}
                </Button3D>
              </div>
            </div>
          )}
        </form>
      )}
    </PageTransition>
  );
}
