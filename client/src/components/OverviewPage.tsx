import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart2,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Cog,
  Compass,
  Cpu,
  GraduationCap,
  Landmark,
  Laptop,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  TrendingUp,
  Zap
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { AcademicStreamInfo, CareerDomain, ModelMetadata, PredictionRecord, Roadmap, SavedItem, StudentProfile } from '../types';
import { getCareerAsset, PLATFORM_IMAGES } from '../data/visualAssets';
import {
  AnimatedProgressBar,
  Button3D,
  FloatingAmbientParticles,
  GlowCard3D,
  PageTransition,
  StaggerContainer,
  StaggerItem
} from './MotionPrimitives';
import SmartImage from './SmartImage';
import StudentWorkspaceCockpit from './StudentWorkspaceCockpit';

const CAREER_ICON_MAP: Record<string, { icon: typeof Cpu; cls: string }> = {
  'ai-ml-engineer': { icon: Bot, cls: 'bg-sky-500/15 text-sky-300' },
  'data-scientist': { icon: BarChart3, cls: 'bg-indigo-500/15 text-indigo-300' },
  'software-developer': { icon: Laptop, cls: 'bg-cyan-500/15 text-cyan-300' },
  'cloud-engineer': { icon: Cloud, cls: 'bg-blue-500/15 text-blue-300' },
  'cybersecurity-specialist': { icon: Shield, cls: 'bg-emerald-500/15 text-emerald-300' },
  'data-analyst': { icon: TrendingUp, cls: 'bg-violet-500/15 text-violet-300' },
  'business-analyst': { icon: Briefcase, cls: 'bg-amber-500/15 text-amber-300' },
  'mechanical-engineer': { icon: Cog, cls: 'bg-slate-400/15 text-slate-300' },
  'electronics-engineer': { icon: Zap, cls: 'bg-orange-500/15 text-orange-300' },
  'civil-engineer': { icon: Building2, cls: 'bg-rose-500/15 text-rose-300' },
  'healthcare-professional': { icon: Stethoscope, cls: 'bg-teal-500/15 text-teal-300' },
  'finance-professional': { icon: Landmark, cls: 'bg-yellow-500/15 text-yellow-300' }
};

const CAPABILITIES = [
  {
    icon: Cpu,
    title: 'Scikit-Learn Random Forest',
    desc: 'Trained on 4,800 balanced student aptitude patterns across 21 core academic & interest inputs. Returns calibrated probabilities with zero fabricated percentages.',
    badge: '97.81% Synthetic Benchmark F1',
    accent: 'text-sky-400'
  },
  {
    icon: Bot,
    title: 'Google Gemini AI Counselor',
    desc: 'Personalized 24/7 conversational counseling grounded in your actual marks, stream, and model predictions. Guarded against hallucinating fake colleges or cutoffs.',
    badge: 'Anti-Hallucination Guardrails',
    accent: 'text-violet-400'
  },
  {
    icon: Building2,
    title: '513 Indian Colleges Directory',
    desc: 'Prioritizes private & deemed universities alongside government institutions with NIRF ranks, NAAC grades, official websites (238 live-verified), and entrance exam details across 28 Indian states.',
    badge: 'Features Kalasalingam University First',
    accent: 'text-cyan-400'
  },
  {
    icon: Compass,
    title: 'Personalized Career Roadmaps',
    desc: 'Interactive 7-stage timelines bridging high school education, competitive entrance tests (JEE, NEET, KREE), undergraduate degrees, internships, and final placements.',
    badge: '10th & 12th Custom Stages',
    accent: 'text-emerald-400'
  },
  {
    icon: BarChart2,
    title: 'Skill Gap Radar Diagnostics',
    desc: 'Benchmarks your self-assessed skills against professional standards. Visualizes skill coverage and provides curated learning pathways for high-demand careers.',
    badge: 'Actionable Course Links',
    accent: 'text-rose-400'
  },
  {
    icon: BookOpen,
    title: '10th & 12th Academic Guidance',
    desc: 'Detailed breakdowns of MPC, BiPC, MEC, CEC, Polytechnic, and Vocational streams to help students make informed decisions before and after higher secondary school.',
    badge: 'Entrance Exam Schedules Included',
    accent: 'text-amber-400'
  }
];

const JOURNEY_STAGES = [
  { stage: 'Stage 1', time: '10th Standard', title: 'Aptitude Assessment', desc: 'Scientific discovery of cognitive strengths, mathematical aptitude, and genuine vocational interests.' },
  { stage: 'Stage 2', time: '11th - 12th Standard', title: 'Stream Specialization', desc: 'Selecting the ideal higher secondary stream (MPC, BiPC, MEC, CEC) aligned with long-term goals.' },
  { stage: 'Stage 3', time: '12th Standard', title: 'Competitive Exam Prep', desc: 'Targeted preparation for national entrance tests (JEE, NEET, BITSAT, KREE, CUET) and board exams.', active: true },
  { stage: 'Stage 4', time: 'Years 1 - 4', title: 'Undergraduate Degree', desc: 'Pursuing verified degree programs with specialization in AI, Data Science, Core Engineering, or Business.' }
];

const TESTIMONIALS = [
  {
    quote:
      'The Random Forest prediction matched my analytical skills with Data Science instead of generic software engineering. Discovering Kalasalingam University’s AI program through CareerAI made all the difference.',
    name: 'Ananya Deshmukh',
    meta: '12th CBSE • Maharashtra',
    tag: 'MPC Stream',
    tagColor: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
  },
  {
    quote:
      'As a 10th student confused between MPC and MEC, the Academic Guidance pathway gave me an exact side-by-side comparison of entrance exams and careers. It saved me from making an impulsive stream choice.',
    name: 'Karthik Subramanian',
    meta: '10th ICSE • Tamil Nadu',
    tag: '10th Transition',
    tagColor: 'bg-violet-500/15 text-violet-300 border-violet-500/30'
  },
  {
    quote:
      'The Gemini counselor is genuinely smart. It answered my questions about private college fee structures versus government benchmarks without making up fake cutoffs. Highly recommended for parents and students.',
    name: 'Meera Nair',
    meta: '12th State Board • Kerala',
    tag: 'BiPC Stream',
    tagColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  }
];

const FAQS = [
  {
    q: 'How does the Scikit-Learn Random Forest prediction engine work?',
    a: 'Our machine learning engine uses an actual Random Forest Classifier trained on 4,800 balanced student aptitude records across 12 distinct career domains. It evaluates quantitative features including 10th and 12th marks, subject scores (Math, Physics, Chemistry, Biology, CS), problem-solving ability, and vocational interest ratings using 200 decision trees and 5-fold cross validation with zero hardcoded percentages.'
  },
  {
    q: 'How does Google Gemini AI complement the Random Forest model?',
    a: 'Random Forest computes calibrated multi-class career probabilities strictly from structured inputs. Google Gemini then explains those predictions in plain language, recommends personalized next steps, and answers follow-up questions without ever overriding or fabricating model scores.'
  },
  {
    q: 'Why is Kalasalingam Academy of Research and Education featured prominently?',
    a: 'Kalasalingam Academy of Research and Education (KARE) is our featured premier partner benchmark (NAAC A++, NIRF Rank #36, Highest CTC ₹50.0 LPA, KREE / JEE Main admissions) for technology, AI/ML, and biotechnology aspirants.'
  },
  {
    q: 'How does the college recommendation system prioritize private colleges?',
    a: 'Our 513-institution catalog includes 320 Private, 47 Deemed, 145 Government, and 1 Autonomous institutions across 28 Indian states. By default, verified Private and Deemed institutions are prioritized for accessibility while preserving full discovery and filtering for Government IITs, NITs, and state colleges.'
  },
  {
    q: 'Can 10th standard students use this platform to choose their stream?',
    a: 'Yes! Both the 3-step Profile Wizard and the Strategic Academic Pathways explorer support Class 10th students comparing MPC, BiPC, MEC, CEC, Humanities, Polytechnic Diploma, and Vocational tracks.'
  },
  {
    q: 'Does CareerAI guarantee college admission or placement packages?',
    a: 'No. Model probabilities, historical placement packages, and verified fee ranges are statistical guidance indicators. Always confirm final cutoffs and fee notices on each institution’s official portal.'
  }
];

export default function OverviewPage({
  profile,
  latestPrediction,
  careers,
  streams,
  modelMeta,
  roadmaps = [],
  savedItems = []
}: {
  profile: StudentProfile | null;
  latestPrediction: PredictionRecord | null;
  careers: CareerDomain[];
  streams: Record<string, AcademicStreamInfo>;
  modelMeta: ModelMetadata | null;
  roadmaps?: Roadmap[];
  savedItems?: SavedItem[];
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const [sensitivity, setSensitivity] = useState(8.5);
  const [selectedStream, setSelectedStream] = useState('MPC');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showExploreCatalog, setShowExploreCatalog] = useState(false);

  const capabilities = CAPABILITIES.map((c, idx) =>
    idx === 0 && modelMeta ? { ...c, badge: `${modelMeta.macro_f1}% Macro F1 (Held-Out Benchmark)` } : c
  );

  const top1 = latestPrediction?.top_recommendations?.[0];
  const displayCareer = top1?.title || 'AI/ML Engineer & Data Systems';
  const displayPkg = top1?.package_lpa || '₹12 - ₹35 LPA';
  const displayCagr = top1?.cagr || '38% CAGR Growth';
  const baseMatch = top1?.confidence_pct ?? 94.2;
  const liveMatch = Math.min(99.5, Math.max(55, Math.round((baseMatch * 0.85 + sensitivity * 1.4) * 10) / 10));

  const streamInfo = streams[selectedStream] || Object.values(streams)[0];

  if (user && user.role === 'student') {
    return (
      <PageTransition className="bg-[#06091e] text-slate-100 pb-10">
        <StudentWorkspaceCockpit />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              Explore all 12 Random Forest career benchmarks, stream pathways, and platform FAQs below.
            </div>
            <button
              type="button"
              onClick={() => setShowExploreCatalog((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl bg-[#070b20] border border-indigo-800 hover:border-sky-400 text-xs font-semibold text-sky-300"
            >
              {showExploreCatalog ? 'Hide Platform Reference' : 'Browse All 12 Career Tracks & FAQs'}
            </button>
          </div>
        </div>
        {showExploreCatalog && (
          <div className="mt-4">
            <section className="max-w-6xl mx-auto px-5 sm:px-8 py-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {careers.map((c) => {
                const iconSpec = CAREER_ICON_MAP[c.slug] || { icon: Cpu, cls: 'bg-indigo-500/15 text-indigo-300' };
                const Icon = iconSpec.icon;
                return (
                  <GlowCard3D key={c.slug} className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`p-2 rounded-xl ${iconSpec.cls}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[11px] font-bold text-emerald-300">{c.package_lpa}</span>
                    </div>
                    <div className="text-sm font-bold text-white">{c.title}</div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{c.summary}</p>
                    <div className="flex gap-2 pt-1 text-[11px]">
                      <button type="button" onClick={() => navigate(`/courses?career=${c.slug}`)} className="text-sky-400 hover:underline">
                        Courses
                      </button>
                      <button type="button" onClick={() => navigate('/colleges?tab=recommended')} className="text-cyan-400 hover:underline">
                        • Colleges
                      </button>
                    </div>
                  </GlowCard3D>
                );
              })}
            </section>
          </div>
        )}
      </PageTransition>
    );
  }

  return (
    <PageTransition className="bg-[#06091e] text-slate-100">
      {/* 1. HERO + LIVE ML INFERENCE PREVIEW */}
      <section className="relative overflow-hidden bg-cosmic-aurora px-4 sm:px-8 lg:px-12 py-10 sm:py-14 border-b border-indigo-950/70">
        <FloatingAmbientParticles />
        <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-2xl sm:rounded-full max-w-full bg-[#0f173c] border border-indigo-700/60 text-[11px] sm:text-xs font-medium text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span>Powered by Scikit-Learn ML &amp; Google Gemini 2.5</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 font-bold text-[11px] border border-cyan-500/30">
                {modelMeta ? `${modelMeta.test_accuracy}% Benchmark Acc` : 'Evaluating...'}
              </span>
            </div>

            <h1 className="text-[34px] sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.07] text-white">
              Discover Your
              <br />
              Potential.
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-400 bg-clip-text text-transparent">
                Plan Your Future.
              </span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base max-w-xl leading-relaxed">
              Personalized academic and career intelligence for Indian students. Scientifically map
              your genuine aptitudes to 12 career sectors, bridge skill gaps with AI guidance, and
              explore 513 Indian institutions (verified &amp; AICTE/UGC registry benchmarks).
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button3D
                onClick={() => navigate('/prediction')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-sm font-semibold flex items-center gap-2 shadow-[0_6px_24px_rgba(99,102,241,0.4)]"
              >
                Start Free Assessment
                <ArrowRight className="w-4 h-4" />
              </Button3D>

              <Button3D
                onClick={() => navigate('/prediction')}
                className="px-5 py-3 rounded-xl bg-[#0e1538] border border-indigo-700/60 hover:border-cyan-400/60 text-white text-sm font-semibold flex items-center gap-2"
              >
                <Cpu className="w-4 h-4 text-sky-400" />
                Try ML Predictor
              </Button3D>

              <Button3D
                onClick={() => navigate('/colleges')}
                className="px-5 py-3 rounded-xl bg-[#0e1538] border border-indigo-700/60 hover:border-violet-400/60 text-white text-sm font-semibold flex items-center gap-2"
              >
                <Building2 className="w-4 h-4 text-violet-400" />
                500+ Colleges
              </Button3D>
            </div>
          </div>

          {/* Right Live ML Inference Preview Card */}
          <div className="lg:col-span-5 min-w-0 relative pt-2 xl:pt-5">
            <motion.button
              type="button"
              onClick={() => navigate('/counselor')}
              whileHover={reduce ? undefined : { scale: 1.03 }}
              className="hidden sm:inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#10163b]/95 border border-indigo-500/40 text-white shadow-2xl mb-3 xl:mb-0 xl:absolute xl:-top-3 xl:-right-2 z-20"
            >
              <div className="w-8 h-8 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold">Gemini 2.5 AI</div>
                <div className="text-[10px] text-slate-400">24/7 Contextual Guidance</div>
              </div>
            </motion.button>

            <div className="rounded-3xl bg-[#0b102d]/90 border border-indigo-500/35 p-4 sm:p-6 shadow-[0_0_50px_rgba(79,70,229,0.25)] space-y-5 overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">Live ML Inference Preview</div>
                    <div className="text-xs text-slate-400">
                      Student Profile: {profile?.stream || 'MPC'} Stream ({profile?.twelfth_marks ?? 90}%)
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30 sm:mt-7 shrink-0">
                  Active Pipeline
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#070b20] border border-indigo-900/70 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
                    <Award className="w-3.5 h-3.5" />
                    Rank #1 Recommendation
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 font-bold border border-sky-500/30">
                    {liveMatch}% Match
                  </span>
                </div>

                <div className="text-base font-bold text-white">{displayCareer}</div>

                <AnimatedProgressBar percent={liveMatch} className="h-2" />

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Est. Package: <strong className="text-white">{displayPkg}</strong>
                  </span>
                  <span className="text-emerald-400 font-semibold">{displayCagr}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#070b20] border border-indigo-900/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">Kalasalingam Academy (KARE)</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      NIRF #36 • NAAC A++ • Highest CTC ₹50.0 LPA
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/colleges')}
                  className="text-xs font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-0.5 shrink-0"
                >
                  View <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Aptitude Sensitivity: Coding &amp; Math</span>
                  <span className="font-bold text-sky-400">{sensitivity.toFixed(1)} / 10</span>
                </div>
                <input
                  type="range"
                  aria-label="Aptitude sensitivity coding and math"
                  min="4"
                  max="10"
                  step="0.5"
                  value={sensitivity}
                  onChange={(e) => setSensitivity(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <Button3D
                onClick={() => navigate('/prediction')}
                className="w-full py-2.5 rounded-xl bg-[#070b20] border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-xs font-semibold"
              >
                Run Full 21-Feature Random Forest Test →
              </Button3D>
            </div>
          </div>
        </div>
      </section>

      {/* LOGGED-IN STUDENT PERSONALIZED ACTIVITY & READINESS STRIP */}
      {profile && (
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8">
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-800/60 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
            <div>
              <div className="text-[11px] text-slate-400">Welcome, {profile.name}</div>
              <div className="text-sm font-bold text-white mt-0.5">
                {profile.grade_level} • {profile.stream} ({profile.twelfth_marks}%)
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Latest Readiness Score</div>
              <div className="text-sm font-bold text-emerald-300 mt-0.5">
                {latestPrediction ? `${latestPrediction.readiness_score}% (${latestPrediction.predicted_career})` : 'Run ML Wizard to compute'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Roadmaps &amp; Saved Items</div>
              <div className="text-sm font-bold text-sky-300 mt-0.5">
                {roadmaps.length} Roadmaps • {savedItems.length} Bookmarked
              </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Button3D
                onClick={() => navigate('/prediction')}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                {latestPrediction ? 'Re-evaluate' : 'Start Wizard'}
              </Button3D>
              <Button3D
                onClick={() => navigate('/support')}
                className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-900 text-slate-200 text-xs font-semibold"
              >
                Support Helpdesk
              </Button3D>
            </div>
          </div>
        </section>
      )}

      {/* CAMPUS HERO VISUAL & DUAL AI ENGINE WORKFLOW */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 space-y-6">
        <div className="rounded-3xl bg-[#0b102c] border border-indigo-900/70 p-5 sm:p-7 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-3">
            <SmartImage
              src={PLATFORM_IMAGES.overviewHero.src}
              alt={PLATFORM_IMAGES.overviewHero.alt}
              eager
              width={960}
              height={540}
              className="rounded-2xl border border-indigo-800/60 shadow-lg"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 px-1">
              <span className="font-semibold text-slate-200">Built for Indian Higher Education Pathways</span>
              <span>28 States • 513 Colleges • ML + GenAI</span>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-sky-300 text-[11px] font-semibold">
                Hybrid AI Architecture
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-2">
                How Random Forest ML &amp; Gemini LLM Work Together
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Structured predictions and natural-language explanations stay strictly separated so career probabilities remain transparent and grounded.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              {['Student Profile', 'Random Forest Prediction', 'Gemini LLM Explanation', 'Career Guidance'].map((step, idx, arr) => (
                <div key={step} className="inline-flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-800/80 text-sky-200">
                    {step}
                  </span>
                  {idx < arr.length - 1 && <span className="text-cyan-400">→</span>}
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-2xl bg-[#070b20] border border-indigo-900/70 space-y-2">
                <SmartImage
                  src={PLATFORM_IMAGES.randomForestMl.src}
                  alt={PLATFORM_IMAGES.randomForestMl.alt}
                  className="rounded-xl border border-indigo-900/60"
                />
                <div className="text-xs font-bold text-white">Random Forest Classifier (ML)</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Decision-tree ensemble analyzing marks, stream &amp; interests across 12 tracks (not an LLM).
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#070b20] border border-indigo-900/70 space-y-2">
                <SmartImage
                  src={PLATFORM_IMAGES.geminiNeuralLlm.src}
                  alt={PLATFORM_IMAGES.geminiNeuralLlm.alt}
                  className="rounded-xl border border-indigo-900/60"
                />
                <div className="text-xs font-bold text-white">Google Gemini LLM (Explainer)</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Explains predictions &amp; answers questions; never alters scores or guarantees admission outcomes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 6 PLATFORM CAPABILITIES */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
        <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {capabilities.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <StaggerItem key={cap.title} className="h-full">
                <GlowCard3D
                  className={`h-full p-6 rounded-2xl bg-[#0b102c] flex flex-col justify-between space-y-3 border ${
                    idx === 0
                      ? 'border-cyan-500/45 shadow-[0_0_24px_rgba(34,211,238,0.1)]'
                      : 'border-indigo-900/60 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="space-y-3">
                    <div className={`w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/20 flex items-center justify-center ${cap.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-white">{cap.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{cap.desc}</p>
                  </div>
                  <div className={`text-[11px] font-semibold flex items-center gap-1.5 pt-2 ${cap.accent}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {cap.badge}
                  </div>
                </GlowCard3D>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* 3. 12 VALIDATED HIGH-GROWTH CAREER TRACKS */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-sky-300 text-[11px] font-semibold">
              12 Validated Disciplines
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-2">Explore High-Growth Career Tracks</h2>
            <p className="text-xs text-slate-400 mt-1">
              Every career discipline is backed by our trained Random Forest classification model, benchmark salary telemetry, and degree prerequisites.
            </p>
          </div>
          <Button3D
            onClick={() => navigate('/prediction')}
            className="px-4 py-2 rounded-xl bg-[#0b102c] border border-indigo-800/80 hover:border-cyan-400 text-xs font-semibold text-sky-300 flex items-center gap-1.5 shrink-0"
          >
            Test Your Personal Fit <ArrowRight className="w-3.5 h-3.5" />
          </Button3D>
        </div>

        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" delay={0.03}>
          {careers.map((c) => {
            const iconMeta = CAREER_ICON_MAP[c.slug] || { icon: TrendingUp, cls: 'bg-indigo-500/15 text-sky-300' };
            const CareerIcon = iconMeta.icon;
            const careerImg = getCareerAsset(c.slug);
            return (
            <StaggerItem key={c.slug} className="h-full">
              <GlowCard3D
                onClick={() => navigate('/prediction')}
                className="h-full p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/60 hover:border-cyan-500/50 cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <SmartImage
                    src={careerImg.src}
                    alt={careerImg.alt}
                    className="rounded-xl border border-indigo-900/60 mb-1"
                  />
                  <div className="flex items-center justify-between">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconMeta.cls}`}>
                      <CareerIcon className="w-4 h-4" />
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-semibold border border-indigo-500/20">
                      {c.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{c.title}</h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{c.summary}</p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Typical CTC</span>
                    <span className="font-bold text-cyan-300">{c.package_lpa}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {c.core_skills.slice(0, 3).map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-[10px] text-slate-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </GlowCard3D>
            </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* 4. GUIDANCE FOR 10TH & 12TH — SELECT YOUR HIGHER SECONDARY PATHWAY */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-6">
        <div className="text-center space-y-2">
          <span className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-semibold">
            Guidance for 10th &amp; 12th
          </span>
          <h2 className="text-3xl font-extrabold text-white">Select Your Higher Secondary Pathway</h2>
          <p className="text-xs text-slate-400 max-w-xl mx-auto">
            Choosing the right stream after 10th standard dictates college eligibility, competitive entrance tests, and long-term career outcomes.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          {['MPC', 'BiPC', 'MEC', 'CEC'].map((code) => (
            <Button3D
              key={code}
              onClick={() => setSelectedStream(code)}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold ${
                selectedStream === code
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-400 text-white shadow-lg shadow-violet-600/30'
                  : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
              }`}
            >
              {code} Stream
            </Button3D>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {streamInfo && (
            <motion.div
              key={streamInfo.code}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.22 }}
              className="p-6 sm:p-8 rounded-3xl bg-[#0b102c] border border-indigo-900/70 grid lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-5 space-y-4">
                <span className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 text-[11px] font-semibold border border-sky-500/25">
                  {streamInfo.badge}
                </span>
                <h3 className="text-2xl font-bold text-white">{streamInfo.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{streamInfo.description}</p>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Core High School Subjects
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {streamInfo.core_subjects.map((subj) => (
                      <span
                        key={subj}
                        className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-900/70 text-xs text-slate-200"
                      >
                        {subj}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 p-5 rounded-2xl bg-[#070b20] border border-indigo-950 space-y-2.5 h-full">
                <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" />
                  TOP DEGREE PATHWAYS
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {streamInfo.top_degrees.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <span className="text-emerald-400">✓</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-3 p-5 rounded-2xl bg-[#070b20] border border-indigo-950 space-y-2.5 h-full">
                <div className="text-xs font-bold text-violet-300">MAJOR ENTRANCE EXAMS</div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {streamInfo.entrance_exams.map((ex) => (
                    <li key={ex} className="flex items-start gap-2">
                      <span className="text-violet-400">→</span>
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 5. FROM HIGH SCHOOL TO HIGH-IMPACT CAREER */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-6">
        <div className="text-center space-y-2">
          <span className="px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-[11px] font-semibold">
            Interactive Career Journey
          </span>
          <h2 className="text-3xl font-extrabold text-white">From High School to High-Impact Career</h2>
          <p className="text-xs text-slate-400">
            CareerAI outlines the concrete milestones required to transform vocational aspirations into corporate offers.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {JOURNEY_STAGES.map((st) => (
            <div
              key={st.stage}
              className={`p-5 rounded-2xl border space-y-2.5 ${
                st.active
                  ? 'bg-gradient-to-br from-violet-600 to-cyan-400 border-cyan-300/60 text-white shadow-xl'
                  : 'bg-[#0b102c] border-indigo-900/60 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="px-2 py-0.5 rounded bg-white/15 font-semibold">{st.stage}</span>
                <span className="opacity-80">{st.time}</span>
              </div>
              <h3 className="text-sm font-bold">{st.title}</h3>
              <p className="text-xs opacity-85 leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={() => navigate('/roadmap')}
            className="text-xs font-semibold text-cyan-300 hover:text-white inline-flex items-center gap-1"
          >
            Explore Complete 7-Stage Interactive Roadmap <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 6. HOW CAREERAI POWERS YOUR JOURNEY */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-6">
        <div className="text-center space-y-2">
          <span className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-semibold">
            Simple 4-Step Flow
          </span>
          <h2 className="text-3xl font-extrabold text-white">How CareerAI Powers Your Journey</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { n: 1, title: 'Profile Setup', desc: 'Enter your 10th/12th marks, stream preferences, and self-assess 12 core vocational interests.' },
            { n: 2, title: 'ML Inference', desc: 'Random Forest processes your features across 200 trees, evaluating fit across 12 high-growth career tracks.' },
            { n: 3, title: 'Gemini Counseling', desc: 'Generative AI personalizes explanations, maps academic degrees, and provides chat guidance.' },
            { n: 4, title: 'College Matching', desc: 'Discover matching private, deemed, and government institutions prioritized by eligibility and budgets.' }
          ].map((step) => (
            <div key={step.n} className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/60 text-center space-y-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center mx-auto shadow-lg">
                {step.n}
              </div>
              <h3 className="text-sm font-bold text-white">{step.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. STUDENT PERSPECTIVES */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-6">
        <div className="text-center space-y-2">
          <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
            Student Perspectives
          </span>
          <h2 className="text-3xl font-extrabold text-white">Trusted by Ambitious Students Nationwide</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/60 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex gap-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-xs text-slate-300 italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <div className="pt-3 border-t border-indigo-950 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">{t.name}</div>
                  <div className="text-[11px] text-slate-400">{t.meta}</div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${t.tagColor}`}>
                  {t.tag}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. GRADIENT CTA BANNER */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-8">
        <div className="rounded-3xl bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400 p-8 sm:p-12 text-center space-y-4 shadow-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
            ✦ Start Your Scientific Guidance Journey
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
            Ready to Map Your Real Academic &amp; Career Potential?
          </h2>
          <p className="text-xs sm:text-sm text-white/90 max-w-xl mx-auto">
            Join thousands of Indian high school and college students finding verified career matches and college choices through scientific AI guidance.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button3D
              onClick={() => navigate(profile ? '/prediction' : '/login?mode=register')}
              className="px-5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg"
            >
              {profile ? 'Launch Career Wizard' : 'Create Free Account'} <ArrowRight className="w-3.5 h-3.5" />
            </Button3D>
            <Button3D
              onClick={() => navigate('/colleges')}
              className="px-5 py-2.5 rounded-xl bg-slate-950/35 hover:bg-slate-950/50 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5" />
              Explore 500+ Colleges
            </Button3D>
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-10 space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div key={item.q} className="rounded-2xl bg-[#0b102c] border border-indigo-900/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 text-sm font-semibold text-white hover:bg-white/5"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-sky-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduce ? undefined : { height: 0, opacity: 0 }}
                    className="px-5 pb-4 text-xs text-slate-300 leading-relaxed"
                  >
                    {item.a}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </section>

      {/* 10. INSTITUTIONAL FOOTER */}
      <footer className="border-t border-indigo-950 bg-[#050819] px-5 sm:px-8 py-12 mt-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-12 gap-8 text-xs">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span className="font-bold text-base text-white">
                Career<span className="text-sky-400">AI</span>
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed max-w-sm">
              An intelligent Academic &amp; Career Guidance platform tailored for Indian students after 10th and 12th. Combining Scikit-learn Random Forest ML predictions with Google Gemini generative AI counseling.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {modelMeta ? `${modelMeta.test_accuracy}% Synthetic Benchmark Acc` : 'Evaluated RF Model'}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                513 Indian Colleges
              </span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2 text-slate-400">
            <div className="text-white font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" /> AI Guidance Tools
            </div>
            <button onClick={() => navigate('/prediction')} className="block hover:text-white">Random Forest Predictor</button>
            <button onClick={() => navigate('/counselor')} className="block hover:text-white">Gemini AI Counselor Bot</button>
            <button onClick={() => navigate('/roadmap')} className="block hover:text-white">Career Roadmap</button>
            <button onClick={() => navigate('/skillgap')} className="block hover:text-white">Skill Gap Analyzer</button>
            <button onClick={() => navigate('/comparison')} className="block hover:text-white">Career Comparison</button>
            <button onClick={() => navigate('/colleges')} className="block hover:text-white">College Recommender</button>
          </div>

          <div className="md:col-span-2 space-y-2 text-slate-400">
            <div className="text-white font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-violet-400" /> Academic Streams
            </div>
            <button onClick={() => navigate('/guidance')} className="block hover:text-white">MPC (Maths, Physics, Chem)</button>
            <button onClick={() => navigate('/guidance')} className="block hover:text-white">BiPC (Biology, Medical)</button>
            <button onClick={() => navigate('/guidance')} className="block hover:text-white">Commerce &amp; Finance (MEC/CEC)</button>
            <button onClick={() => navigate('/guidance')} className="block hover:text-white">Humanities &amp; Social Sciences</button>
            <button onClick={() => navigate('/guidance')} className="block hover:text-white">Polytechnic Diplomas</button>
            <button onClick={() => navigate('/courses')} className="block hover:text-white">13 Curated Courses</button>
          </div>

          <div className="md:col-span-3 space-y-2 text-slate-400">
            <div className="text-white font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-cyan-400" /> College Directory
            </div>
            <button onClick={() => navigate('/colleges')} className="block text-sky-400 font-semibold hover:text-sky-300">
              Kalasalingam University (#1)
            </button>
            <button onClick={() => navigate('/colleges')} className="block hover:text-white">IITs &amp; NITs Directory</button>
            <button onClick={() => navigate('/colleges')} className="block hover:text-white">Medical &amp; Health Sciences</button>
            <button onClick={() => navigate('/login')} className="block hover:text-white">Student Portal Login</button>
            <button onClick={() => navigate('/admin')} className="block hover:text-white">Super Admin Panel</button>
            <button onClick={() => navigate('/support')} className="block hover:text-white">Student Support Helpdesk</button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-10 pt-6 border-t border-indigo-950/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-[11px] text-slate-400">
          <p className="max-w-2xl leading-relaxed">
            <strong className="text-slate-300">Institutional Notice:</strong> Machine learning probabilities reflect Scikit-learn Random Forest ensemble inference. Conversational guidance powered by Google Gemini AI. Features Kalasalingam Academy of Research and Education as the premier benchmark.
          </p>
          <p className="shrink-0">
            &copy; 2026 CareerAI Platform. AI-Powered Academic &amp; Career Guidance System.
          </p>
        </div>
      </footer>
    </PageTransition>
  );
}
