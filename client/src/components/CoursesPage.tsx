import { Bookmark, Building2, CheckCircle2, Clock, Columns3, ExternalLink, GraduationCap, RefreshCw, Search, ShieldAlert, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { catalogApi } from '../api/http';
import { getCourseAsset } from '../data/visualAssets';
import type { CourseItem, SavedItem } from '../types';
import { Button3D, GlowCard3D, PageTransition, SkeletonCard } from './MotionPrimitives';
import SmartImage from './SmartImage';

function collegeCourseKeyword(c: CourseItem): string {
  const dom = (c.domain || '').toLowerCase();
  if (dom.includes('medical')) return 'MBBS';
  if (dom.includes('finance')) return 'B.Com';
  if (dom.includes('core eng')) return 'Mechanical';
  if (dom.includes('hardware')) return 'ECE';
  if (dom.includes('ai')) return 'AI';
  if (dom.includes('business') || dom.includes('analytics')) return 'BBA';
  return 'B.Tech';
}

export default function CoursesPage({
  savedItems,
  onToggleSaved,
  onGenerateRoadmap
}: {
  savedItems: SavedItem[];
  onToggleSaved: (itemType: 'course', itemId: string, notes?: string) => void;
  onGenerateRoadmap: (slug: string) => void;
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get('q') || '');
  const [domain, setDomain] = useState(() => searchParams.get('domain') || 'all');
  const [careerFilter, setCareerFilter] = useState(() => searchParams.get('career') || '');
  const [skillFilter, setSkillFilter] = useState(() => searchParams.get('skill') || '');
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const pq = searchParams.get('q');
    const pd = searchParams.get('domain');
    const pc = searchParams.get('career');
    const ps = searchParams.get('skill');
    if (pq !== null) setQ(pq);
    if (pd !== null) setDomain(pd);
    if (pc !== null) setCareerFilter(pc);
    if (ps !== null) setSkillFilter(ps);
  }, [searchParams]);

  const toggleCompare = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? [...prev.slice(1), id] : [...prev, id]
    );
  };

  const fetchCourses = useCallback(() => {
    setLoading(true);
    setError('');
    catalogApi
      .courses(q, domain, careerFilter, skillFilter)
      .then((res) => setCourses(res.courses))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load curated courses.'))
      .finally(() => setLoading(false));
  }, [q, domain, careerFilter, skillFilter]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const isSaved = (id: number) =>
    savedItems.some((s) => s.item_type === 'course' && s.item_id === String(id));

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-sky-400" />
            Curated Courses &amp; Skill Pathways
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Actionable NPTEL, DeepLearning.AI, Google, AWS, and university courses mapped to your skill gaps, with transparent catalog sourcing.
          </p>
        </div>
        <Button3D
          type="button"
          onClick={() => navigate(compareIds.length ? `/course-comparison?ids=${compareIds.join(',')}` : '/course-comparison')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start shrink-0"
        >
          <Columns3 className="w-4 h-4" />
          {compareIds.length ? `Compare Selected (${compareIds.length})` : 'Compare Courses'}
        </Button3D>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search curated courses"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search courses by title, NPTEL/Google, or skill..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
          />
        </div>
        <select
          aria-label="Filter courses by domain"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
        >
          {['all', 'AI & Data', 'Tech & Eng', 'Cloud', 'Security', 'Analytics', 'Business', 'Core Eng', 'Hardware', 'Medical', 'Finance'].map((d) => (
            <option key={d} value={d}>
              {d === 'all' ? 'All Domains' : d}
            </option>
          ))}
        </select>
      </div>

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
            onClick={fetchCourses}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading Courses
          </button>
        </div>
      ) : courses.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center text-xs text-slate-400">
          No curated courses matched your search or domain filter.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {courses.map((c) => {
            const saved = isSaved(c.id);
            const courseArt = getCourseAsset(c.domain);
            const isVerified = c.verification_status === 'verified';
            return (
              <GlowCard3D key={c.id} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 hover:border-cyan-500/40 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <SmartImage
                    src={courseArt.src}
                    alt={courseArt.alt}
                    aspectClass="aspect-[16/9]"
                    className="rounded-xl border border-indigo-900/60 max-h-36 w-full"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-sky-400 uppercase">{c.domain}</span>
                        {c.career_aligned && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[10px] font-semibold text-indigo-200 inline-flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> Track Match
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 ${
                            isVerified ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {isVerified ? <CheckCircle2 className="w-2.5 h-2.5" /> : <ShieldAlert className="w-2.5 h-2.5" />}
                          {isVerified ? `Verified (${c.verified_at || 'Audited'})` : 'Unverified Catalog Entry'}
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-white">{c.title}</h2>
                      <p className="text-xs text-slate-400">{c.provider}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSaved('course', String(c.id), c.title)}
                      aria-label={saved ? `Remove bookmark for ${c.title}` : `Bookmark ${c.title}`}
                      title={saved ? 'Remove bookmark' : 'Bookmark course'}
                      className={`p-2 rounded-lg border shrink-0 ${
                        saved ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-[#070b20] border-indigo-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    {c.duration} • {c.level}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {c.skills.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-[11px] text-slate-200">
                        {s}
                      </span>
                    ))}
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-0.5 border-t border-indigo-950/70 pt-2">
                    <div>
                      <strong className="text-slate-300">Source:</strong>{' '}
                      {c.source_reference || 'Catalog Listing — Verify details on provider platform'}
                    </div>
                    <div>
                      <strong className="text-slate-300">Last Verified:</strong>{' '}
                      {c.verified_at || 'Not yet verified (check provider URL)'}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-indigo-950 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {c.url && (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-sky-400 hover:underline inline-flex items-center gap-1"
                      >
                        Course Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/colleges?course=${encodeURIComponent(collegeCourseKeyword(c))}`)}
                      className="px-2.5 py-1 rounded-lg bg-[#070b20] border border-sky-500/40 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/15 inline-flex items-center gap-1"
                    >
                      <Building2 className="w-3 h-3" />
                      Matching Colleges
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(c.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                        compareIds.includes(c.id)
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-[#070b20] border-indigo-950 text-slate-300 hover:text-white'
                      }`}
                    >
                      {compareIds.includes(c.id) ? 'Selected to Compare' : '+ Compare'}
                    </button>
                  </div>
                  <Button3D
                    onClick={() => onGenerateRoadmap(c.career_slug)}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold"
                  >
                    Build Track Roadmap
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
