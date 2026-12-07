import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Cpu,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Layers,
  MessageSquare,
  RefreshCw,
  Route,
  Search,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { catalogApi } from '../api/http';
import { getCareerAsset } from '../data/visualAssets';
import type { CareerDomain, CareerDomainDetailResponse } from '../types';
import AiLimitationNotice from './AiLimitationNotice';
import { Button3D, PageTransition, SkeletonCard } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function CareerDomainsPage({
  careers,
  onGenerateRoadmap
}: {
  careers: CareerDomain[];
  onGenerateRoadmap: (slug: string) => void;
}) {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  // Directory filters (when viewing /careers)
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [streamFilter, setStreamFilter] = useState('all');

  // Detail state (when viewing /careers/:slug)
  const [detail, setDetail] = useState<CareerDomainDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');

  const loadDetail = useCallback((domainSlug: string) => {
    setLoadingDetail(true);
    setDetailError('');
    catalogApi
      .careerDetail(domainSlug)
      .then((res) => setDetail(res))
      .catch((err) => setDetailError(err instanceof Error ? err.message : 'Unable to load career domain details.'))
      .finally(() => setLoadingDetail(false));
  }, []);

  useEffect(() => {
    if (slug) {
      loadDetail(slug);
    } else {
      setDetail(null);
      setDetailError('');
    }
  }, [slug, loadDetail]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(careers.map((c) => c.category)))],
    [careers]
  );

  const filteredCareers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return careers.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (streamFilter !== 'all' && !c.required_stream.some((s) => s.toLowerCase() === streamFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.core_skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [careers, search, categoryFilter, streamFilter]);

  // ── DETAIL VIEW (/careers/:slug) ─────────────────────────────────────────────
  if (slug) {
    if (loadingDetail) {
      return (
        <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
          <SkeletonCard />
          <div className="grid md:grid-cols-2 gap-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </PageTransition>
      );
    }

    if (detailError || !detail) {
      return (
        <PageTransition className="p-6 lg:p-8 max-w-4xl mx-auto space-y-4">
          <Link to="/careers" className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300">
            <ArrowLeft className="w-4 h-4" /> Back to All 12 Career Domains
          </Link>
          <div className="p-6 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-200">{detailError || 'Career domain not found.'}</p>
            <button
              type="button"
              onClick={() => loadDetail(slug)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        </PageTransition>
      );
    }

    const { career, courses, colleges, exams, scholarships, projects, internships } = detail;
    const art = getCareerAsset(career.slug);

    return (
      <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/careers"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All 12 Career Domains
          </Link>
          <div className="flex flex-wrap gap-2">
            <Button3D
              onClick={() => onGenerateRoadmap(career.slug)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Route className="w-3.5 h-3.5" /> Generate 7-Stage Roadmap
            </Button3D>
            <Button3D
              onClick={() => navigate('/counselor')}
              className="px-4 py-2 rounded-xl bg-[#0b102c] border border-indigo-800/80 text-sky-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Ask AI Counselor
            </Button3D>
          </div>
        </div>

        {/* 1. Hero Section */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 grid lg:grid-cols-[1.35fr_340px] gap-6 items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-bold text-sky-300 uppercase tracking-wider">
                {career.category} • {career.archetype}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-semibold text-amber-200">
                Estimated Industry Benchmarks — Not Guaranteed Offers
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{career.title}</h1>
            <p className="text-sm text-slate-300 leading-relaxed">{career.summary}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
              <div className="p-3 rounded-xl bg-[#070b20]/90 border border-indigo-950">
                <div className="text-slate-400">Est. Package Range</div>
                <div className="font-bold text-emerald-300 mt-0.5">{career.package_lpa}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#070b20]/90 border border-indigo-950">
                <div className="text-slate-400">Projected Growth</div>
                <div className="font-bold text-sky-300 mt-0.5">{career.cagr}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#070b20]/90 border border-indigo-950">
                <div className="text-slate-400">Eligible Streams</div>
                <div className="font-bold text-white mt-0.5">{career.required_stream.join(', ')}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#070b20]/90 border border-indigo-950">
                <div className="text-slate-400">Baseline 12th %</div>
                <div className="font-bold text-violet-300 mt-0.5">Min {career.min_12th}%</div>
              </div>
            </div>
          </div>
          <SmartImage
            src={art.src}
            alt={art.alt}
            aspectClass="aspect-[16/9]"
            className="rounded-xl border border-indigo-900/70 shadow-lg"
            eager
          />
        </div>

        {/* 2. Domain Overview, Advantages & Limitations */}
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-sky-400" /> Domain Overview &amp; Industry Applications
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">{career.overview || career.summary}</p>
            {(career.industry_applications || []).length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {career.industry_applications!.map((app) => (
                  <span key={app} className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-950 text-[11px] text-sky-200">
                    {app}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3 text-xs">
            <h2 className="text-base font-bold text-white">Advantages &amp; Considerations</h2>
            <div className="space-y-1.5">
              {(career.advantages || []).map((adv) => (
                <div key={adv} className="flex items-start gap-2 text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{adv}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-indigo-950">
              {(career.limitations || []).map((lim) => (
                <div key={lim} className="flex items-start gap-2 text-amber-200">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{lim}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Specialization Cards */}
        {(career.specializations || []).length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-violet-400" /> Key Specializations
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {career.specializations!.map((sp) => (
                <div key={sp.title} className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-1.5">
                  <div className="text-sm font-bold text-white">{sp.title}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{sp.focus}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Academic Pathways, Courses, Required Skills & Certifications */}
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-cyan-400" /> Degree, Diploma &amp; Course Options
            </h2>
            <div className="space-y-2 text-xs">
              <div className="text-slate-400 font-semibold">Recommended Degree Pathways</div>
              <ul className="space-y-1 text-slate-200">
                {career.degrees.map((d) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
              {(career.diploma_and_pg_options || []).length > 0 && (
                <>
                  <div className="text-slate-400 font-semibold pt-2">Diploma &amp; Postgraduate Options</div>
                  <ul className="space-y-1 text-slate-300">
                    {career.diploma_and_pg_options!.map((opt) => (
                      <li key={opt}>• {opt}</li>
                    ))}
                  </ul>
                </>
              )}
              {courses.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="text-slate-400 font-semibold">Aligned Courses in Catalog ({courses.length})</div>
                  {courses.slice(0, 4).map((c) => (
                    <Link
                      key={c.id}
                      to={`/courses`}
                      className="block p-2.5 rounded-xl bg-[#070b20] border border-indigo-950 hover:border-sky-500/50 text-xs"
                    >
                      <div className="font-semibold text-white">{c.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {c.provider} • {c.duration} • {c.level}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
            <div className="space-y-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" /> Required Skills &amp; Certifications
              </h2>
              <div className="flex flex-wrap gap-2">
                {career.core_skills.map((sk) => (
                  <span key={sk} className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-indigo-900/80 text-xs text-cyan-200">
                    {sk}
                  </span>
                ))}
              </div>
            </div>
            {(career.certifications || []).length > 0 && (
              <div className="space-y-1.5 text-xs">
                <div className="text-slate-400 font-semibold">Industry Certifications &amp; Benchmarks</div>
                <ul className="space-y-1 text-slate-200">
                  {career.certifications!.map((cert) => (
                    <li key={cert}>• {cert}</li>
                  ))}
                </ul>
              </div>
            )}
            {(career.job_roles || []).length > 0 && (
              <div className="space-y-2 pt-2 border-t border-indigo-950">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-sky-400" /> Career Progression &amp; Job Roles
                </div>
                <div className="space-y-1.5">
                  {career.job_roles!.map((jr) => (
                    <div key={jr.role} className="p-2.5 rounded-xl bg-[#070b20] border border-indigo-950 text-xs">
                      <div className="font-semibold text-white">{jr.role}</div>
                      <div className="text-[11px] text-slate-400">{jr.responsibility}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 5. Entrance Exams & Scholarships */}
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-sky-400" /> Relevant Entrance Examinations
              </h2>
              <Link to="/exams" className="text-xs text-sky-400 hover:text-sky-300">
                All Exams →
              </Link>
            </div>
            <div className="space-y-2">
              {exams.length > 0 ? (
                exams.map((ex) => (
                  <div key={ex.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white">{ex.short_name} — {ex.name}</div>
                      <div className="text-[11px] text-slate-400">{ex.conducting_body} • {ex.typical_window}</div>
                    </div>
                    {ex.official_url && (
                      <a
                        href={ex.official_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-400 hover:text-sky-300 shrink-0 inline-flex items-center gap-1"
                      >
                        Portal <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400">
                  Key exams: {career.exams.join(', ')}. Verify dates on official portals.
                </div>
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" /> Relevant Scholarships &amp; Financial Aid
              </h2>
              <Link to="/scholarships" className="text-xs text-sky-400 hover:text-sky-300">
                Fee Planner →
              </Link>
            </div>
            <div className="space-y-2">
              {scholarships.map((sc) => (
                <div key={sc.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">{sc.title}</div>
                    <div className="text-[11px] text-emerald-300">{sc.award_amount_display} • {sc.provider}</div>
                  </div>
                  {sc.official_url && (
                    <a
                      href={sc.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-400 hover:text-sky-300 shrink-0 inline-flex items-center gap-1"
                    >
                      Official <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Relevant Colleges */}
        <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-cyan-400" /> Relevant Colleges ({colleges.length} Shown from 513 Institutions)
            </h2>
            <Link to="/colleges" className="text-xs text-sky-400 hover:text-sky-300">
              Explore All 513 Colleges →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {colleges.map((col) => (
              <div key={col.id} className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1.5 text-xs">
                <div className="font-bold text-white line-clamp-2">{col.name}</div>
                <div className="text-[11px] text-slate-400">
                  {col.city}, {col.state} • {col.institution_type}
                </div>
                <div className="text-[11px] text-sky-300">
                  Fee: {col.annual_fee_inr || 'Verify on official site'}
                </div>
                <div className="flex items-center gap-3 pt-1 text-[11px]">
                  {col.website_url && (
                    <a href={col.website_url} target="_blank" rel="noreferrer" className="text-emerald-300 hover:underline inline-flex items-center gap-1">
                      Website <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {col.admissions_url && (
                    <a href={col.admissions_url} target="_blank" rel="noreferrer" className="text-sky-300 hover:underline inline-flex items-center gap-1">
                      Admissions <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 7. Projects, Internships & 7-Stage Roadmap */}
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-violet-400" /> Projects &amp; Official Internships
              </h2>
              <Link to="/projects-internships" className="text-xs text-sky-400 hover:text-sky-300">
                Open Hub →
              </Link>
            </div>
            <div className="space-y-2 text-xs">
              {projects.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950">
                  <div className="font-semibold text-white">{p.title}</div>
                  <div className="text-[11px] text-slate-400">
                    Project • {p.level} • {p.estimated_duration}
                  </div>
                </div>
              ))}
              {internships.map((i) => (
                <div key={i.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">{i.title}</div>
                    <div className="text-[11px] text-slate-400">{i.organization} • {i.verification_status}</div>
                  </div>
                  {i.application_url && (
                    <a href={i.application_url} target="_blank" rel="noreferrer" className="text-sky-400 hover:text-sky-300 shrink-0">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Route className="w-4 h-4 text-cyan-400" /> 7-Stage Academic &amp; Career Roadmap
            </h2>
            <div className="space-y-2">
              {(career.roadmap_7_stages || []).map(([stageTitle, phaseLabel, desc], idx) => (
                <div key={stageTitle} className="p-2.5 rounded-xl bg-[#070b20] border border-indigo-950 text-xs flex gap-3">
                  <span className="w-5 h-5 rounded-full bg-indigo-600/30 border border-indigo-500/40 text-sky-300 font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="font-semibold text-white">
                      {stageTitle} <span className="text-slate-400 font-normal">({phaseLabel})</span>
                    </div>
                    <div className="text-[11px] text-slate-300">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 8. Related Resources & AI Guidance Notice */}
        <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" /> Personalized AI &amp; Assessment Tools
            </div>
            <p className="text-xs text-slate-400">
              Test your fit with Random Forest v2.1, compare tracks side-by-side, or run Skill Gap Analysis.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/prediction" className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
              Run Career Prediction
            </Link>
            <Link to="/comparison" className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-900/80 text-slate-200 hover:text-white text-xs font-semibold">
              Compare Careers
            </Link>
            <Link to="/skillgap" className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-900/80 text-slate-200 hover:text-white text-xs font-semibold">
              Skill Gap Analysis
            </Link>
          </div>
        </div>

        <AiLimitationNotice />
      </PageTransition>
    );
  }

  // ── DIRECTORY VIEW (/careers) ────────────────────────────────────────────────
  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-bold text-sky-300 uppercase tracking-wider">
          <BookOpen className="w-3 h-3" /> All 12 RF v2.1 Career Domains
        </div>
        <h1 className="text-2xl font-extrabold text-white">Explore Career Domains &amp; Pathways</h1>
        <p className="text-xs text-slate-300 max-w-3xl">
          Inspect specializations, academic eligibility, verified courses, entrance exams, colleges, scholarships, projects, and 7-stage roadmaps across all 12 CareerAI domains.
        </p>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search 12 career domains"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search domains, skills, or keywords..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
          />
        </div>
        <select
          aria-label="Filter by career category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by academic stream"
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
        >
          <option value="all">All Academic Streams</option>
          <option value="MPC">MPC (Math, Physics, Chem)</option>
          <option value="BiPC">BiPC (Bio, Physics, Chem)</option>
          <option value="MEC">MEC (Math, Econ, Commerce)</option>
          <option value="CEC">CEC (Civics, Econ, Commerce)</option>
          <option value="Diploma">Diploma</option>
        </select>
      </div>

      {/* 12 Domain Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCareers.map((c) => {
          const art = getCareerAsset(c.slug);
          return (
            <div
              key={c.slug}
              className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 hover:border-sky-500/50 transition flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <SmartImage
                  src={art.src}
                  alt={art.alt}
                  aspectClass="aspect-[16/9]"
                  className="rounded-xl border border-indigo-900/60"
                />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400 uppercase">{c.category}</span>
                    <span className="text-[10px] text-slate-400">{c.required_stream.join(' / ')}</span>
                  </div>
                  <h2 className="text-lg font-bold text-white mt-0.5">{c.title}</h2>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2">{c.summary}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {c.core_skills.slice(0, 4).map((sk) => (
                    <span key={sk} className="px-2 py-0.5 rounded-md bg-[#070b20] border border-indigo-950 text-[10px] text-slate-300">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-indigo-950 text-xs">
                <span className="text-emerald-300 font-semibold">{c.package_lpa}</span>
                <Link
                  to={`/careers/${c.slug}`}
                  className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300"
                >
                  Explore Domain <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </PageTransition>
  );
}
