import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderGit2,
  Layers,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { InternshipOpportunity, ProjectOpportunity } from '../types';
import { Button3D, PageTransition, SkeletonCard } from './MotionPrimitives';
import SmartImage from './SmartImage';

export default function ProjectsInternshipsPage({
  onNotify
}: {
  onNotify: (msg: string) => void;
}) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'projects' | 'internships'>(() =>
    searchParams.get('tab') === 'internships' ? 'internships' : 'projects'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'internships' || t === 'projects') {
      setTab(t);
    }
  }, [searchParams]);
  const [projects, setProjects] = useState<ProjectOpportunity[]>([]);
  const [internships, setInternships] = useState<InternshipOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Project filters & tracking inputs
  const [projSearch, setProjSearch] = useState('');
  const [projDomain, setProjDomain] = useState('all');
  const [projLevel, setProjLevel] = useState('all');
  const [githubDrafts, setGithubDrafts] = useState<Record<number, string>>({});
  const [expandedProj, setExpandedProj] = useState<Record<number, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Internship filters
  const [intSearch, setIntSearch] = useState('');
  const [intStatusFilter, setIntStatusFilter] = useState('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (user) {
        const [pRes, iRes] = await Promise.all([studentApi.projectsHub(), studentApi.internshipsHub()]);
        setProjects(pRes.projects);
        setInternships(iRes.internships);
      } else {
        const [pRes, iRes] = await Promise.all([catalogApi.projects(), catalogApi.internships()]);
        setProjects(pRes.projects);
        setInternships(iRes.internships);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Projects & Internships Hub.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProjects = useMemo(() => {
    const q = projSearch.trim().toLowerCase();
    return projects.filter((p) => {
      if (projDomain !== 'all' && p.domain.toLowerCase() !== projDomain.toLowerCase()) return false;
      if (projLevel !== 'all' && p.level.toLowerCase() !== projLevel.toLowerCase()) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.objective.toLowerCase().includes(q) ||
        p.required_skills.some((s) => s.toLowerCase().includes(q)) ||
        p.tech_stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [projects, projDomain, projLevel, projSearch]);

  const filteredInternships = useMemo(() => {
    const q = intSearch.trim().toLowerCase();
    return internships.filter((i) => {
      if (intStatusFilter !== 'all' && i.verification_status.toLowerCase() !== intStatusFilter.toLowerCase()) return false;
      if (!q) return true;
      return (
        i.title.toLowerCase().includes(q) ||
        i.organization.toLowerCase().includes(q) ||
        i.domain.toLowerCase().includes(q) ||
        i.eligibility_summary.toLowerCase().includes(q) ||
        i.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [internships, intStatusFilter, intSearch]);

  const handleTrackProject = async (
    proj: ProjectOpportunity,
    status: 'saved' | 'in_progress' | 'completed'
  ) => {
    if (!user || user.role !== 'student') {
      onNotify('Sign in as a student to save and track project milestones.');
      return;
    }
    setSavingId(`p-${proj.id}`);
    try {
      await studentApi.trackProject({
        project_id: proj.id,
        status,
        github_url: githubDrafts[proj.id] ?? proj.github_url ?? '',
        notes: proj.notes ?? ''
      });
      setProjects((prev) =>
        prev.map((x) =>
          x.id === proj.id
            ? { ...x, progress_status: status, github_url: githubDrafts[proj.id] ?? x.github_url ?? '' }
            : x
        )
      );
      onNotify(`Project "${proj.title}" updated to ${status.replace('_', ' ')}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save project progress.');
    } finally {
      setSavingId(null);
    }
  };

  const handleTrackInternship = async (
    opp: InternshipOpportunity,
    status: 'saved' | 'preparing' | 'applied' | 'shortlisted' | 'closed'
  ) => {
    if (!user || user.role !== 'student') {
      onNotify('Sign in as a student to save and track internship applications.');
      return;
    }
    setSavingId(`i-${opp.id}`);
    try {
      await studentApi.trackInternship({
        internship_id: opp.id,
        status,
        notes: opp.tracker_notes ?? ''
      });
      setInternships((prev) => prev.map((x) => (x.id === opp.id ? { ...x, tracker_status: status } : x)));
      onNotify(`Internship status saved: ${status}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save internship status.');
    } finally {
      setSavingId(null);
    }
  };

  const domains = ['all', 'AI & Data', 'Tech & Eng', 'Cloud', 'Security', 'Analytics', 'Core Eng', 'Hardware', 'Medical', 'Finance'];

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 grid lg:grid-cols-[1.5fr_240px] gap-5 items-center">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
              <FolderGit2 className="w-6 h-6 text-cyan-400" />
              Projects &amp; Internships Hub
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Domain-aligned capstone projects (Beginner to Advanced) and verified national internship &amp; fellowship portals — zero fabricated vacancies.
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('projects')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'projects'
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            Projects ({projects.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('internships')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'internships'
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Official Internships ({internships.length})
          </button>
        </div>
        </div>
        <SmartImage
          src={PLATFORM_IMAGES.projectsInternships.src}
          alt={PLATFORM_IMAGES.projectsInternships.alt}
          aspectClass="aspect-[16/9]"
          className="rounded-xl border border-indigo-900/70 shadow-lg"
          eager
        />
      </div>

      {!user && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-3">
          <span>Sign in to get career-matched project ranking and save project or internship progress to your workspace.</span>
          <Link to="/login" className="px-3 py-1 rounded-lg bg-amber-500/20 font-semibold hover:bg-amber-500/30 shrink-0">
            Sign In
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-center space-y-3">
          <p className="text-xs text-rose-200 font-semibold">{error}</p>
          <button
            type="button"
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading Hub
          </button>
        </div>
      ) : tab === 'projects' ? (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Search projects by title or skill"
                value={projSearch}
                onChange={(e) => setProjSearch(e.target.value)}
                placeholder="Search projects, stack, or skills..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <select
              aria-label="Filter projects by domain"
              value={projDomain}
              onChange={(e) => setProjDomain(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d === 'all' ? 'All Career Domains' : d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter projects by difficulty level"
              value={projLevel}
              onChange={(e) => setProjLevel(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all">All Difficulty Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center text-xs text-slate-400">
              No projects matched your current filters.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {filteredProjects.map((p) => {
                const isExpanded = !!expandedProj[p.id];
                const curStatus = p.progress_status;
                return (
                  <div
                    key={p.id}
                    className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-sky-400 uppercase">{p.domain}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              p.level === 'Beginner'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : p.level === 'Intermediate'
                                  ? 'bg-sky-500/15 text-sky-300'
                                  : 'bg-violet-500/15 text-violet-300'
                            }`}
                          >
                            {p.level}
                          </span>
                          {p.career_aligned && (
                            <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[10px] font-semibold inline-flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5" /> Recommended for You
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {p.estimated_duration}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-white">{p.title}</h2>
                      <p className="text-xs text-slate-300 leading-relaxed">{p.objective}</p>

                      <div className="space-y-1.5 text-[11px]">
                        <div className="text-slate-400 font-semibold">Required Skills &amp; Stack:</div>
                        <div className="flex flex-wrap gap-1.5">
                          {p.required_skills.map((s) => (
                            <span key={s} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-sky-300">
                              {s}
                            </span>
                          ))}
                          {p.tech_stack.map((t) => (
                            <span key={t} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-slate-300">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2.5 text-xs">
                          <div className="font-bold text-white">Step-by-Step Implementation Guide</div>
                          <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px]">
                            {p.implementation_steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                          {p.resources.length > 0 && (
                            <div className="pt-1 space-y-1">
                              <div className="font-semibold text-slate-400 text-[11px]">Official Documentation &amp; Learning Links:</div>
                              <div className="flex flex-wrap gap-3">
                                {p.resources.map((r) => (
                                  <a
                                    key={r.url}
                                    href={r.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-1"
                                  >
                                    {r.label} <ExternalLink className="w-3 h-3" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-indigo-950 space-y-2.5">
                      {user?.role === 'student' && (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="url"
                            aria-label={`GitHub or portfolio link for ${p.title}`}
                            value={githubDrafts[p.id] ?? p.github_url ?? ''}
                            onChange={(e) => setGithubDrafts({ ...githubDrafts, [p.id]: e.target.value })}
                            placeholder="Optional GitHub repo URL for your resume..."
                            className="flex-1 px-3 py-1.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                          />
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedProj({ ...expandedProj, [p.id]: !isExpanded })}
                          className="text-xs text-sky-400 hover:underline font-semibold"
                        >
                          {isExpanded ? 'Hide Implementation Guide' : 'View Implementation Guide & Docs →'}
                        </button>

                        <div className="flex flex-wrap gap-1.5">
                          {(['saved', 'in_progress', 'completed'] as const).map((st) => (
                            <Button3D
                              key={st}
                              type="button"
                              disabled={savingId === `p-${p.id}`}
                              onClick={() => handleTrackProject(p, st)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                                curStatus === st
                                  ? st === 'completed'
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-indigo-600 text-white'
                                  : 'bg-[#070b20] border border-indigo-950 text-slate-300 hover:text-white'
                              }`}
                            >
                              {st.replace('_', ' ')}
                            </Button3D>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-cyan-500/30 text-xs text-slate-300">
            <strong className="text-cyan-300">Integrity &amp; Anti-Fabrication Policy:</strong> Listings below strictly link to verified Indian statutory &amp; academic internship portals (AICTE, PM Internship Scheme MCA, NATS 2.0, NPTEL, IASc-INSA-NASI, SIDH). Unverified or expired cycles are explicitly badged — confirm live employer vacancies directly on official portals.
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Search internships by title, agency, or skill"
                value={intSearch}
                onChange={(e) => setIntSearch(e.target.value)}
                placeholder="Search AICTE, PMIS, NATS, NPTEL, or skills..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <select
              aria-label="Filter internships by verification status"
              value={intStatusFilter}
              onChange={(e) => setIntStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
            >
              <option value="all">All Verification States</option>
              <option value="verified">Verified Active Portals</option>
              <option value="unverified">Unverified / Portal Login Required</option>
              <option value="expired">Expired / Past Annual Cycle</option>
            </select>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {filteredInternships.map((opp) => {
              const status = opp.verification_status;
              return (
                <div
                  key={opp.id}
                  className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-sky-400 uppercase">{opp.domain} • {opp.mode}</span>
                        {opp.career_aligned && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 text-[10px] font-semibold inline-flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> Career Match
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 ${
                          status === 'verified'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : status === 'expired'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {status === 'verified' ? <CheckCircle2 className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                        {status === 'verified'
                          ? `Verified Portal (${opp.verified_at || 'Audited'})`
                          : status === 'expired'
                            ? `Expired Cycle (${opp.expires_at || 'Closed'})`
                            : 'Unverified / Portal KYC Required'}
                      </span>
                    </div>

                    {opp.verification_warning && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
                        {opp.verification_warning}
                      </div>
                    )}

                    <div>
                      <h2 className="text-base font-bold text-white">{opp.title}</h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {opp.organization} • {opp.location}
                      </p>
                    </div>

                    {opp.relevance_reasons && opp.relevance_reasons.length > 0 && (
                      <div className="text-[11px] text-indigo-200 bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-2.5 space-y-0.5">
                        <div className="font-semibold text-sky-300">Why Recommended (Score {opp.recommended_score ?? 0}):</div>
                        <div>{opp.relevance_reasons.join(' • ')}</div>
                        {opp.stage_fit && <div className="text-slate-300">Stage fit: {opp.stage_fit}</div>}
                      </div>
                    )}

                    <div className="text-xs text-slate-300 space-y-1">
                      <div><strong className="text-slate-200">Duration:</strong> {opp.duration}</div>
                      <div><strong className="text-slate-200">Eligibility:</strong> {opp.eligibility_summary}</div>
                      <div><strong className="text-slate-200">Stipend / Terms:</strong> {opp.stipend_or_type}</div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {opp.skills.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-[11px] text-slate-200">
                          {s}
                        </span>
                      ))}
                    </div>

                    <div className="text-[11px] text-slate-400 border-t border-indigo-950 pt-2">
                      <div><strong className="text-slate-300">Source:</strong> {opp.source_reference}</div>
                      <div><strong className="text-slate-300">Last Verified:</strong> {opp.verified_at || 'Not yet verified'}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-indigo-950 flex flex-wrap items-center justify-between gap-2">
                    {opp.application_url && status !== 'expired' ? (
                      <a
                        href={opp.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-sky-400 hover:underline inline-flex items-center gap-1 font-semibold"
                      >
                        Official Portal <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-rose-300">
                        {status === 'expired' ? 'Cycle Closed — Watch Official Portal' : 'Official Link Unavailable'}
                      </span>
                    )}

                    <select
                      aria-label={`Application status for ${opp.title}`}
                      disabled={savingId === `i-${opp.id}`}
                      value={opp.tracker_status || ''}
                      onChange={(e) => {
                        const v = e.target.value as 'saved' | 'preparing' | 'applied' | 'shortlisted' | 'closed';
                        if (v) handleTrackInternship(opp, v);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                    >
                      <option value="">Track Opportunity...</option>
                      <option value="saved">Saved</option>
                      <option value="preparing">Preparing Application</option>
                      <option value="applied">Applied on Official Portal</option>
                      <option value="shortlisted">Shortlisted / Invited</option>
                      <option value="closed">Closed / Archived</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
