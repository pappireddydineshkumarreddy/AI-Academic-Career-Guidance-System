import {
  FileText,
  History,
  Mic,
  Plus,
  Printer,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { studentApi } from '../api/http';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { CareerDomain, MockInterviewSession, StudentResume } from '../types';
import { Button3D, PageTransition, SkeletonCard } from './MotionPrimitives';
import SmartImage from './SmartImage';

const EMPTY_RESUME: StudentResume = {
  version_name: 'ATS Resume v1',
  target_role: '',
  full_name: '',
  email: '',
  phone: '',
  location: '',
  linkedin_url: '',
  github_url: '',
  summary: '',
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  experience: [],
  is_default: true
};

export default function ResumeAndInterviewPage({
  careers,
  onNotify
}: {
  careers: CareerDomain[];
  onNotify: (msg: string) => void;
}) {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'resume' | 'interview'>(() =>
    searchParams.get('tab') === 'interview' ? 'interview' : 'resume'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'interview' || t === 'resume') setTab(t);
  }, [searchParams]);
  const [resumes, setResumes] = useState<StudentResume[]>([]);
  const [draft, setDraft] = useState<StudentResume>(EMPTY_RESUME);
  const [skillsText, setSkillsText] = useState('');
  const [certsText, setCertsText] = useState('');
  const [sessions, setSessions] = useState<MockInterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<MockInterviewSession | null>(null);
  const [answerDrafts, setAnswerDrafts] = useState<Record<number, string>>({});

  const [careerSlug, setCareerSlug] = useState(careers[0]?.slug || 'ai-ml-engineer');
  const [customTopic, setCustomTopic] = useState('');
  const [interviewType, setInterviewType] = useState<'technical' | 'hr' | 'project'>('technical');
  const [selectedResumeId, setSelectedResumeId] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingResume, setSavingResume] = useState(false);
  const [generatingInt, setGeneratingInt] = useState(false);
  const [submittingInt, setSubmittingInt] = useState(false);

  const applyDraft = useCallback((r: StudentResume) => {
    setDraft(r);
    setSkillsText((r.skills || []).join(', '));
    setCertsText((r.certifications || []).join(', '));
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [resList, prefillRes, intList] = await Promise.all([
        studentApi.resumes(),
        studentApi.prefillResume(),
        studentApi.mockInterviews()
      ]);
      setResumes(resList.resumes);
      if (resList.resumes.length > 0) {
        applyDraft(resList.resumes[0]);
        setSelectedResumeId(String(resList.resumes[0].id || ''));
      } else {
        applyDraft(prefillRes.prefill);
      }
      setSessions(intList.sessions);
      if (intList.sessions.length > 0) {
        setActiveSession(intList.sessions[0]);
        const ansMap: Record<number, string> = {};
        (intList.sessions[0].answers || []).forEach((a) => {
          ansMap[a.question_id] = a.answer;
        });
        setAnswerDrafts(ansMap);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Resume & Interview workspace.');
    } finally {
      setLoading(false);
    }
  }, [applyDraft]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleLoadVerifiedPrefill = async () => {
    try {
      const res = await studentApi.prefillResume();
      applyDraft({ ...res.prefill, id: draft.id, version_name: draft.version_name || res.prefill.version_name });
      onNotify('Synced verified profile education, skills, and tracked projects.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load profile data.');
    }
  };

  const handleSaveResume = async () => {
    if (!draft.full_name.trim() || !draft.email.trim() || !draft.version_name.trim()) {
      onNotify('Version name, full name, and email are required.');
      return;
    }
    setSavingResume(true);
    const payload: StudentResume = {
      ...draft,
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      certifications: certsText.split(',').map((s) => s.trim()).filter(Boolean)
    };
    try {
      if (draft.id) {
        const res = await studentApi.updateResume(draft.id, payload);
        setResumes(res.resumes);
        applyDraft(res.resume);
        onNotify(`Saved resume version "${res.resume.version_name}".`);
      } else {
        const res = await studentApi.createResume(payload);
        setResumes(res.resumes);
        applyDraft(res.resume);
        setSelectedResumeId(String(res.resume.id || ''));
        onNotify(`Created resume version "${res.resume.version_name}".`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save resume version.');
    } finally {
      setSavingResume(false);
    }
  };

  const handleDeleteResume = async () => {
    if (!draft.id) return;
    try {
      const res = await studentApi.deleteResume(draft.id);
      setResumes(res.resumes);
      if (res.resumes.length > 0) {
        applyDraft(res.resumes[0]);
      } else {
        const pf = await studentApi.prefillResume();
        applyDraft(pf.prefill);
      }
      onNotify('Deleted resume version.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleGenerateInterview = async () => {
    setGeneratingInt(true);
    try {
      const res = await studentApi.generateMockInterview({
        career_slug: careerSlug,
        course_or_domain: customTopic.trim(),
        interview_type: interviewType,
        resume_id: selectedResumeId ? Number(selectedResumeId) : null
      });
      setActiveSession(res.session);
      setSessions((prev) => [res.session, ...prev]);
      setAnswerDrafts({});
      onNotify('Mock interview ready (4 tailored questions).');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to generate mock interview.');
    } finally {
      setGeneratingInt(false);
    }
  };

  const handleSubmitAnswers = async () => {
    if (!activeSession) return;
    const answers = activeSession.questions.map((q) => ({
      question_id: q.id,
      answer: (answerDrafts[q.id] || '').trim()
    }));
    if (answers.some((a) => !a.answer)) {
      onNotify('Please provide an answer for every question before submitting.');
      return;
    }
    setSubmittingInt(true);
    try {
      const res = await studentApi.submitMockInterview(activeSession.id, answers);
      setActiveSession(res.session);
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
      onNotify(`Evaluation complete: ${res.session.overall_score} / 10`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmittingInt(false);
    }
  };

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 grid lg:grid-cols-[1.5fr_240px] gap-5 items-center">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
              <FileText className="w-6 h-6 text-cyan-400" />
              ATS Resume Builder &amp; AI Mock Interview
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Edit verified sections cleanly, save multiple secure resume versions, export ATS PDF, and practice domain/HR/project interviews.
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('resume')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'resume' ? 'bg-indigo-600 text-white' : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300'
            }`}
          >
            <FileText className="w-4 h-4" />
            ATS Resume Builder ({resumes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('interview')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'interview' ? 'bg-indigo-600 text-white' : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300'
            }`}
          >
            <Mic className="w-4 h-4" />
            AI Mock Interview ({sessions.length})
          </button>
        </div>
        </div>
        <SmartImage
          src={PLATFORM_IMAGES.resumeInterview.src}
          alt={PLATFORM_IMAGES.resumeInterview.alt}
          aspectClass="aspect-[16/9]"
          className="rounded-xl border border-indigo-900/70 shadow-lg"
          eager
        />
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
            onClick={loadWorkspace}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading Workspace
          </button>
        </div>
      ) : tab === 'resume' ? (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select saved resume version"
                value={draft.id ? String(draft.id) : 'new'}
                onChange={async (e) => {
                  const val = e.target.value;
                  if (val === 'new') {
                    const pf = await studentApi.prefillResume();
                    applyDraft({ ...pf.prefill, version_name: `Resume v${resumes.length + 1}` });
                  } else {
                    const found = resumes.find((r) => String(r.id) === val);
                    if (found) applyDraft(found);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.version_name} {r.is_default ? '(Default)' : ''}
                  </option>
                ))}
                <option value="new">+ Create New Blank / Prefilled Version</option>
              </select>

              <button
                type="button"
                onClick={handleLoadVerifiedPrefill}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-sky-300 hover:text-white"
              >
                Sync Profile &amp; Projects
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button3D
                type="button"
                disabled={savingResume}
                onClick={handleSaveResume}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {savingResume ? 'Saving...' : 'Save Version'}
              </Button3D>
              {draft.id && (
                <button
                  type="button"
                  aria-label="Delete resume version"
                  onClick={handleDeleteResume}
                  className="p-2 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <Button3D
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Export ATS PDF
              </Button3D>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Editor */}
            <div className="lg:col-span-6 p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-200 text-[11px]">
                Anti-Fabrication Guarantee: Prefilled fields only use your real saved profile and Hub projects. Review and complete institution names, dates, and optional experience before exporting.
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="res-version" className="block text-slate-400 mb-1">Version Name</label>
                  <input
                    id="res-version"
                    type="text"
                    value={draft.version_name}
                    onChange={(e) => setDraft({ ...draft, version_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
                <div>
                  <label htmlFor="res-role" className="block text-slate-400 mb-1">Target Career / Role</label>
                  <input
                    id="res-role"
                    type="text"
                    value={draft.target_role}
                    onChange={(e) => setDraft({ ...draft, target_role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
                <div>
                  <label htmlFor="res-name" className="block text-slate-400 mb-1">Full Name</label>
                  <input
                    id="res-name"
                    type="text"
                    value={draft.full_name}
                    onChange={(e) => setDraft({ ...draft, full_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
                <div>
                  <label htmlFor="res-email" className="block text-slate-400 mb-1">Email</label>
                  <input
                    id="res-email"
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
                <div>
                  <label htmlFor="res-phone" className="block text-slate-400 mb-1">Phone (Optional)</label>
                  <input
                    id="res-phone"
                    type="text"
                    value={draft.phone}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    placeholder="+91 ..."
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
                <div>
                  <label htmlFor="res-loc" className="block text-slate-400 mb-1">City / State</label>
                  <input
                    id="res-loc"
                    type="text"
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="res-summary" className="block text-slate-400 mb-1">Objective / Professional Summary</label>
                <textarea
                  id="res-summary"
                  rows={3}
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </div>

              <div>
                <label htmlFor="res-skills" className="block text-slate-400 mb-1">Technical &amp; Domain Skills (comma-separated)</label>
                <input
                  id="res-skills"
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </div>

              <div>
                <label htmlFor="res-certs" className="block text-slate-400 mb-1">Verified Certifications (Optional, comma-separated)</label>
                <input
                  id="res-certs"
                  type="text"
                  value={certsText}
                  onChange={(e) => setCertsText(e.target.value)}
                  placeholder="Leave blank if none earned yet"
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                />
              </div>

              {/* Education */}
              <div className="space-y-2 border-t border-indigo-950 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Education</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        education: [...draft.education, { degree: '', institution: '', score: '', year: '' }]
                      })
                    }
                    className="text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Education
                  </button>
                </div>
                {draft.education.map((edu, idx) => (
                  <div key={idx} className="grid sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#070b20] border border-indigo-950">
                    <input
                      type="text"
                      aria-label={`Education ${idx + 1} degree`}
                      placeholder="Degree / Grade"
                      value={edu.degree}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, degree: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                    <input
                      type="text"
                      aria-label={`Education ${idx + 1} institution`}
                      placeholder="Institution Name"
                      value={edu.institution}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, institution: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                    <input
                      type="text"
                      aria-label={`Education ${idx + 1} score`}
                      placeholder="Marks / CGPA"
                      value={edu.score}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, score: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        aria-label={`Education ${idx + 1} year`}
                        placeholder="Year"
                        value={edu.year}
                        onChange={(e) => {
                          const next = [...draft.education];
                          next[idx] = { ...edu, year: e.target.value };
                          setDraft({ ...draft, education: next });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                      />
                      <button
                        type="button"
                        aria-label={`Remove education ${idx + 1}`}
                        onClick={() => setDraft({ ...draft, education: draft.education.filter((_, i) => i !== idx) })}
                        className="px-2 rounded-lg bg-rose-500/15 text-rose-300"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Projects */}
              <div className="space-y-2 border-t border-indigo-950 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Academic &amp; Personal Projects</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        projects: [...draft.projects, { title: '', tech: '', summary: '', link: '' }]
                      })
                    }
                    className="text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </button>
                </div>
                {draft.projects.map((pr, idx) => (
                  <div key={idx} className="space-y-1.5 p-2.5 rounded-xl bg-[#070b20] border border-indigo-950">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label={`Project ${idx + 1} title`}
                        placeholder="Project Title"
                        value={pr.title}
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...pr, title: e.target.value };
                          setDraft({ ...draft, projects: next });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                      />
                      <button
                        type="button"
                        aria-label={`Remove project ${idx + 1}`}
                        onClick={() => setDraft({ ...draft, projects: draft.projects.filter((_, i) => i !== idx) })}
                        className="px-2 rounded-lg bg-rose-500/15 text-rose-300"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="text"
                      aria-label={`Project ${idx + 1} tech stack`}
                      placeholder="Tech Stack"
                      value={pr.tech}
                      onChange={(e) => {
                        const next = [...draft.projects];
                        next[idx] = { ...pr, tech: e.target.value };
                        setDraft({ ...draft, projects: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                    <input
                      type="text"
                      aria-label={`Project ${idx + 1} summary`}
                      placeholder="Key implementation & outcome"
                      value={pr.summary}
                      onChange={(e) => {
                        const next = [...draft.projects];
                        next[idx] = { ...pr, summary: e.target.value };
                        setDraft({ ...draft, projects: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                  </div>
                ))}
              </div>

              {/* Experience */}
              <div className="space-y-2 border-t border-indigo-950 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Internships / Experience (Optional)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        experience: [...draft.experience, { role: '', organization: '', duration: '', highlights: '' }]
                      })
                    }
                    className="text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Experience
                  </button>
                </div>
                {draft.experience.map((ex, idx) => (
                  <div key={idx} className="space-y-1.5 p-2.5 rounded-xl bg-[#070b20] border border-indigo-950">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label={`Experience ${idx + 1} role`}
                        placeholder="Role (e.g. Summer Intern)"
                        value={ex.role}
                        onChange={(e) => {
                          const next = [...draft.experience];
                          next[idx] = { ...ex, role: e.target.value };
                          setDraft({ ...draft, experience: next });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                      />
                      <button
                        type="button"
                        aria-label={`Remove experience ${idx + 1}`}
                        onClick={() => setDraft({ ...draft, experience: draft.experience.filter((_, i) => i !== idx) })}
                        className="px-2 rounded-lg bg-rose-500/15 text-rose-300"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="text"
                      aria-label={`Experience ${idx + 1} organization`}
                      placeholder="Organization & Duration"
                      value={ex.organization}
                      onChange={(e) => {
                        const next = [...draft.experience];
                        next[idx] = { ...ex, organization: e.target.value };
                        setDraft({ ...draft, experience: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                    <input
                      type="text"
                      aria-label={`Experience ${idx + 1} highlights`}
                      placeholder="Key contributions"
                      value={ex.highlights}
                      onChange={(e) => {
                        const next = [...draft.experience];
                        next[idx] = { ...ex, highlights: e.target.value };
                        setDraft({ ...draft, experience: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Live ATS Print Sheet Preview */}
            <div className="lg:col-span-6">
              <div
                id="ats-resume-print-sheet"
                className="p-6 sm:p-8 rounded-2xl bg-white text-slate-900 border border-slate-300 shadow-2xl space-y-4 text-xs leading-relaxed"
              >
                <div className="border-b-2 border-slate-900 pb-3">
                  <div className="text-xl font-extrabold tracking-tight text-slate-950">
                    {draft.full_name || 'Your Name'}
                  </div>
                  {draft.target_role && <div className="text-xs font-semibold text-indigo-800">{draft.target_role}</div>}
                  <div className="text-[11px] text-slate-600 mt-1">
                    {[draft.email, draft.phone, draft.location].filter(Boolean).join(' • ')}
                  </div>
                </div>

                {draft.summary && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1">
                      Summary
                    </h2>
                    <p className="text-[11px] text-slate-700">{draft.summary}</p>
                  </div>
                )}

                {draft.education.length > 0 && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
                      Education
                    </h2>
                    <div className="space-y-1.5">
                      {draft.education.map((e, i) => (
                        <div key={i} className="flex justify-between gap-2 text-[11px]">
                          <div>
                            <strong className="text-slate-900">{e.degree || 'Degree'}</strong>
                            {e.institution ? ` — ${e.institution}` : ''}
                            {e.score ? ` (${e.score})` : ''}
                          </div>
                          <span className="text-slate-600 shrink-0">{e.year}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {skillsText.trim() && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1">
                      Skills
                    </h2>
                    <p className="text-[11px] text-slate-800">{skillsText}</p>
                  </div>
                )}

                {draft.projects.length > 0 && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
                      Projects
                    </h2>
                    <div className="space-y-2">
                      {draft.projects.map((p, i) => (
                        <div key={i} className="text-[11px]">
                          <div className="font-bold text-slate-900">
                            {p.title || 'Untitled Project'} {p.tech ? `| ${p.tech}` : ''}
                          </div>
                          {p.summary && <div className="text-slate-700">{p.summary}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {draft.experience.length > 0 && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
                      Experience
                    </h2>
                    <div className="space-y-1.5">
                      {draft.experience.map((ex, i) => (
                        <div key={i} className="text-[11px]">
                          <strong>{ex.role}</strong>
                          {ex.organization ? ` — ${ex.organization}` : ''}
                          {ex.highlights && <div className="text-slate-700">{ex.highlights}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {certsText.trim() && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1">
                      Certifications
                    </h2>
                    <p className="text-[11px] text-slate-800">{certsText}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#0b102c] border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              <strong>AI Interview Disclosure:</strong> Questions and feedback are generated using Google Gemini or CareerAI&apos;s deterministic local rubric when Gemini is unconfigured. Scores evaluate clarity, concept coverage, and structure for practice only.
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-4">
              <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3 text-xs">
                <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  Configure Interview Session
                </h2>
                <div>
                  <label htmlFor="int-domain" className="block text-slate-400 mb-1">Career Domain</label>
                  <select
                    id="int-domain"
                    value={careerSlug}
                    onChange={(e) => setCareerSlug(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  >
                    {careers.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="int-type" className="block text-slate-400 mb-1">Interview Focus</label>
                  <select
                    id="int-type"
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value as typeof interviewType)}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  >
                    <option value="technical">Technical Fundamentals</option>
                    <option value="project">Project Deep-Dive</option>
                    <option value="hr">HR &amp; Behavioral</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="int-resume" className="block text-slate-400 mb-1">Ground in Saved Resume</label>
                  <select
                    id="int-resume"
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  >
                    <option value="">Use Student Profile Only</option>
                    {resumes.map((r) => (
                      <option key={r.id} value={String(r.id)}>{r.version_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="int-topic" className="block text-slate-400 mb-1">Course or Specific Topic (Optional)</label>
                  <input
                    id="int-topic"
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="e.g. B.Tech AI & ML / SQL Pipelines"
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  />
                </div>
                <Button3D
                  type="button"
                  disabled={generatingInt}
                  onClick={handleGenerateInterview}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-semibold"
                >
                  {generatingInt ? 'Generating Questions...' : 'Start Mock Interview'}
                </Button3D>
              </div>

              {/* Practice History */}
              <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2.5 text-xs">
                <h3 className="font-bold text-white flex items-center gap-1.5">
                  <History className="w-4 h-4 text-sky-400" />
                  Practice History ({sessions.length})
                </h3>
                {sessions.length === 0 ? (
                  <p className="text-slate-400">No interview sessions completed yet.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {sessions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setActiveSession(s);
                          const ansMap: Record<number, string> = {};
                          (s.answers || []).forEach((a) => {
                            ansMap[a.question_id] = a.answer;
                          });
                          setAnswerDrafts(ansMap);
                        }}
                        className={`w-full p-2.5 rounded-xl border text-left transition ${
                          activeSession?.id === s.id
                            ? 'bg-indigo-600/25 border-cyan-400 text-white'
                            : 'bg-[#070b20] border-indigo-950 text-slate-300'
                        }`}
                      >
                        <div className="font-semibold truncate">{s.course_or_domain}</div>
                        <div className="text-[10px] text-slate-400 flex justify-between mt-0.5">
                          <span className="uppercase">{s.interview_type}</span>
                          <span className="text-emerald-300 font-bold">
                            {s.completed_at ? `${s.overall_score}/10` : 'In Progress'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Active Session */}
            <div className="lg:col-span-8 p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 text-xs">
              {!activeSession ? (
                <div className="py-12 text-center text-slate-400">
                  Configure your target career, interview type, and click &ldquo;Start Mock Interview&rdquo; to begin practicing.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-950 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        {activeSession.course_or_domain} — {activeSession.interview_type.toUpperCase()} Interview
                      </h2>
                      <div className="text-[11px] text-slate-400">Engine: {activeSession.provider}</div>
                    </div>
                    {activeSession.completed_at && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-bold">
                        Score: {activeSession.overall_score} / 10
                      </span>
                    )}
                  </div>

                  {activeSession.feedback?.overall_feedback && (
                    <div className="p-4 rounded-xl bg-indigo-950/60 border border-indigo-500/30 space-y-1.5">
                      <div className="font-bold text-cyan-300">Overall Constructive Feedback</div>
                      <p className="text-slate-200">{activeSession.feedback.overall_feedback}</p>
                      {activeSession.feedback.limitation_note && (
                        <p className="text-[11px] text-amber-300">{activeSession.feedback.limitation_note}</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-4">
                    {activeSession.questions.map((q) => {
                      const qFeedback = activeSession.feedback?.per_question?.find((f) => f.question_id === q.id);
                      return (
                        <div key={q.id} className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2.5">
                          <label htmlFor={`int-q-${q.id}`} className="block font-semibold text-white">
                            Q{q.id}. {q.question}
                          </label>
                          <textarea
                            id={`int-q-${q.id}`}
                            rows={3}
                            value={answerDrafts[q.id] ?? ''}
                            onChange={(e) => setAnswerDrafts({ ...answerDrafts, [q.id]: e.target.value })}
                            placeholder="Write your structured response here..."
                            className="w-full px-3 py-2 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-white"
                          />
                          {qFeedback && (
                            <div className="p-3 rounded-xl bg-[#0b102c] border border-emerald-500/25 space-y-1 text-[11px]">
                              <div className="font-bold text-emerald-300">Rubric Score: {qFeedback.score} / 10</div>
                              <div className="text-slate-200"><strong>Strengths:</strong> {qFeedback.strengths}</div>
                              <div className="text-amber-200"><strong>Suggested Improvement:</strong> {qFeedback.improvements}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <Button3D
                      type="button"
                      disabled={submittingInt}
                      onClick={handleSubmitAnswers}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-semibold"
                    >
                      {submittingInt ? 'Evaluating Answers...' : 'Submit Answers for Evaluation'}
                    </Button3D>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
