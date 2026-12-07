import {
  Bookmark,
  Building2,
  CheckCircle2,
  Columns3,
  ExternalLink,
  GraduationCap,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { catalogApi } from '../api/http';
import { getCourseAsset } from '../data/visualAssets';
import type { CourseItem, SavedItem } from '../types';
import { Button3D, PageTransition, SkeletonCard } from './MotionPrimitives';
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

export default function CourseComparisonPage({
  savedItems,
  onToggleSaved,
  onGenerateRoadmap
}: {
  savedItems: SavedItem[];
  onToggleSaved: (itemType: 'course', itemId: string, notes?: string) => void;
  onGenerateRoadmap: (slug: string) => void;
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [allCourses, setAllCourses] = useState<CourseItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [compared, setCompared] = useState<CourseItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [error, setError] = useState('');

  const loadAllCourses = useCallback(() => {
    setLoadingList(true);
    setError('');
    catalogApi
      .courses('', 'all')
      .then((res) => {
        setAllCourses(res.courses);
        const paramIds = (searchParams.get('ids') || '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isFinite(n) && n > 0)
          .slice(0, 4);
        if (paramIds.length > 0) {
          setSelectedIds(paramIds);
        } else if (res.courses.length >= 2) {
          setSelectedIds([res.courses[0].id, res.courses[1].id, ...(res.courses[2] ? [res.courses[2].id] : [])]);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load courses catalog.'))
      .finally(() => setLoadingList(false));
  }, [searchParams]);

  useEffect(() => {
    loadAllCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchCompared = useCallback((ids: number[]) => {
    if (ids.length === 0) {
      setCompared([]);
      return;
    }
    setLoadingCompare(true);
    setError('');
    catalogApi
      .compareCourses(ids)
      .then((res) => setCompared(res.courses))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load side-by-side comparison.'))
      .finally(() => setLoadingCompare(false));
  }, []);

  useEffect(() => {
    if (selectedIds.length > 0) {
      fetchCompared(selectedIds);
    } else {
      setCompared([]);
    }
  }, [selectedIds, fetchCompared]);

  const toggleCourseSelection = (id: number) => {
    setSelectedIds((prev) => {
      let next: number[];
      if (prev.includes(id)) {
        next = prev.filter((x) => x !== id);
      } else if (prev.length >= 4) {
        next = [...prev.slice(1), id];
      } else {
        next = [...prev, id];
      }
      setSearchParams(next.length ? { ids: next.join(',') } : {});
      return next;
    });
  };

  const isSaved = (id: number) =>
    savedItems.some((s) => s.item_type === 'course' && s.item_id === String(id));

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Columns3 className="w-6 h-6 text-cyan-400" />
            Course Comparison Matrix
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Compare up to 4 courses side by side across duration, subjects, academic eligibility, entrance exams, verified fees, career paths, and official sources.
          </p>
        </div>
        {compared.length > 0 && (
          <Button3D
            type="button"
            onClick={() => {
              compared.forEach((c) => {
                if (!isSaved(c.id)) onToggleSaved('course', String(c.id), c.title);
              });
            }}
            className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 self-start"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Save All Compared ({compared.length})
          </Button3D>
        )}
      </div>

      {/* Course Multi-Select Selector */}
      <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-sky-400" />
            Select 1–4 Courses to Compare ({selectedIds.length}/4 selected)
          </span>
          <span className="text-[11px] text-slate-400">
            Unverified entries display honest verification warnings — never fabricated fees or cutoffs.
          </span>
        </div>

        {loadingList ? (
          <SkeletonCard lines={2} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {allCourses.map((c) => {
              const active = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCourseSelection(c.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs transition text-left ${
                    active
                      ? 'bg-indigo-600/30 border-cyan-400 text-white font-semibold'
                      : 'bg-[#070b20] border-indigo-950 text-slate-300 hover:border-indigo-700'
                  }`}
                >
                  {c.title} <span className="text-[10px] text-sky-400">({c.domain})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div className="p-5 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-center space-y-3">
          <p className="text-xs text-rose-200 font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => {
              loadAllCourses();
              if (selectedIds.length) fetchCompared(selectedIds);
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Course Comparison
          </button>
        </div>
      )}

      {loadingCompare ? (
        <div className="grid md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : compared.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center text-xs text-slate-400">
          Select at least one course above to inspect side-by-side attributes.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-[#0b102c] border border-indigo-900/70">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead className="border-b border-indigo-950 bg-[#080d24]">
              <tr>
                <th className="p-4 text-slate-400 font-semibold w-44">Comparison Dimension</th>
                {compared.map((c) => {
                  const saved = isSaved(c.id);
                  const verified = c.verification_status === 'verified';
                  const courseArt = getCourseAsset(c.domain);
                  return (
                    <th key={c.id} className="p-4 align-top min-w-[210px]">
                      <SmartImage
                        src={courseArt.src}
                        alt={courseArt.alt}
                        aspectClass="aspect-[16/9]"
                        className="rounded-xl border border-indigo-900/70 mb-2.5"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] uppercase font-bold text-sky-400">{c.domain}</div>
                          <div className="text-sm font-bold text-white mt-0.5">{c.title}</div>
                          <div className="text-[11px] text-slate-400 font-normal mt-0.5">{c.provider}</div>
                        </div>
                        <button
                          type="button"
                          aria-label={saved ? `Remove bookmark for ${c.title}` : `Save ${c.title}`}
                          onClick={() => onToggleSaved('course', String(c.id), c.title)}
                          className={`p-1.5 rounded-lg border shrink-0 ${
                            saved
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-[#070b20] border-indigo-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <span
                        className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          verified ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {verified ? <CheckCircle2 className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                        {verified ? `Verified (${c.verified_at || 'Audited'})` : 'Unverified Catalog Entry'}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-950 text-slate-200">
              <tr>
                <td className="p-4 font-semibold text-slate-400">Duration &amp; Level</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4">
                    <div className="font-semibold text-white">{c.duration}</div>
                    <div className="text-slate-400">{c.level}</div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Subjects &amp; Core Skills</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {(c.subjects && c.subjects.length ? c.subjects : c.skills).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-[11px]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Eligibility &amp; Min Marks</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4 space-y-1">
                    <div>{c.eligibility_summary || 'Unverified — check provider portal'}</div>
                    <div className="text-[11px] text-cyan-300">
                      {c.min_marks_pct && c.min_marks_pct > 0
                        ? `Aligned Degree Track Min 12th: ${c.min_marks_pct}%`
                        : 'Open online prerequisite — verify on provider URL'}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Entrance Exams (Aligned Degrees)</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4 text-slate-300">
                    {c.entrance_exams && c.entrance_exams.length > 0
                      ? c.entrance_exams.join(', ')
                      : 'Direct online enrollment / Not listed'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Fee Information</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4">
                    <span className={c.verification_status === 'verified' ? 'text-emerald-300 font-medium' : 'text-amber-300'}>
                      {c.fee_info || 'Unverified — verify fee on provider portal'}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Career Opportunities</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4 space-y-1">
                    {(c.career_outcomes && c.career_outcomes.length > 0 ? c.career_outcomes : [c.career_slug]).map((item) => (
                      <div key={item} className="text-emerald-300">• {item}</div>
                    ))}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Higher-Study Options</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4 space-y-1 text-slate-300">
                    {c.higher_study_options && c.higher_study_options.length > 0
                      ? c.higher_study_options.map((deg) => <div key={deg}>• {deg}</div>)
                      : 'Explore Academic Guidance hub'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-400">Official Source &amp; Actions</td>
                {compared.map((c) => (
                  <td key={c.id} className="p-4 space-y-2">
                    <div className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">Source:</strong> {c.source_reference || c.provider}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">Verified Date:</strong> {c.verified_at || 'Not yet verified'}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {c.url && (
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:underline inline-flex items-center gap-1"
                        >
                          Official Portal <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(`/colleges?course=${encodeURIComponent(collegeCourseKeyword(c))}`)}
                        className="px-2.5 py-1 rounded-lg bg-sky-600/20 border border-sky-500/40 text-sky-200 hover:bg-sky-600/35 inline-flex items-center gap-1"
                      >
                        <Building2 className="w-3 h-3" />
                        Find Colleges
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/colleges?tab=compare&course=${encodeURIComponent(collegeCourseKeyword(c))}`)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-600/35 inline-flex items-center gap-1"
                      >
                        Compare Colleges
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/projects-internships?career=${encodeURIComponent(c.career_slug)}`)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-600/20 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-600/35"
                      >
                        Domain Projects
                      </button>
                      <button
                        type="button"
                        onClick={() => onGenerateRoadmap(c.career_slug)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 hover:bg-indigo-600/50"
                      >
                        Build Roadmap
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </PageTransition>
  );
}
