import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  Cpu,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Users
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, catalogApi } from '../api/http';
import type { AuditLogEntry, College, CourseItem, EntranceExam, InternshipOpportunity, ModelMetadata, Scholarship, StudentEvaluation, SupportTicket } from '../types';
import { Button3D, PageTransition } from './MotionPrimitives';

interface AdminStudentRow {
  id: number;
  name: string;
  username: string;
  email: string;
  is_active: boolean;
  grade_level: string;
  stream: string;
  twelfth_marks: number | null;
  latest_career: string | null;
  readiness_score: number | null;
}

export default function AdminPage() {
  const [tab, setTab] = useState<'overview' | 'students' | 'tickets' | 'colleges' | 'courses' | 'ecosystem' | 'evaluations' | 'ml' | 'audit'>('overview');
  const [stats, setStats] = useState<Record<string, unknown>>({});
  const [dataQuality, setDataQuality] = useState<Record<string, Record<string, number>>>({});
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [editModal, setEditModal] = useState<{
    kind: 'college' | 'course' | 'exam' | 'scholarship' | 'internship';
    id: number;
    title: string;
    draft: Record<string, string | number>;
  } | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [exams, setExams] = useState<EntranceExam[]>([]);
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [internships, setInternships] = useState<InternshipOpportunity[]>([]);
  const [evaluations, setEvaluations] = useState<StudentEvaluation[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [ticketSearch, setTicketSearch] = useState('');
  const [collegeSearch, setCollegeSearch] = useState('');
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [modelMeta, setModelMeta] = useState<ModelMetadata | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [selectedStudent, setSelectedStudent] = useState<Record<string, unknown> | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [retraining, setRetraining] = useState(false);

  const [newCollege, setNewCollege] = useState({
    name: '',
    short_name: '',
    institution_type: 'Private',
    state: 'Tamil Nadu',
    city: 'Chennai',
    nirf_rank: 'Not Ranked',
    naac_grade: 'NAAC A',
    annual_fee_inr: '₹1.8L / yr'
  });

  const [newCourse, setNewCourse] = useState({
    title: '',
    provider: 'NPTEL / Coursera',
    domain: 'AI & Data',
    level: 'Intermediate',
    duration: '8 Weeks',
    skills: 'Python, Scikit-learn',
    career_slug: 'ai-ml-engineer',
    url: 'https://nptel.ac.in/'
  });

  const [newExam, setNewExam] = useState({
    short_name: '',
    name: '',
    category: 'Engineering',
    conducting_body: '',
    eligible_streams: 'MPC, Diploma',
    typical_window: 'Verify on official portal',
    official_url: ''
  });

  const [newScholarship, setNewScholarship] = useState({
    title: '',
    provider: '',
    category: 'Government Merit',
    award_amount_display: '',
    annual_benefit_lakh: 0.5,
    min_marks_pct: 75,
    max_family_income_lpa: 8.0,
    official_url: ''
  });

  const loadAll = async () => {
    try {
      const [d, s, t, l, col, crs, mod, exm, sch, evl, intl] = await Promise.all([
        adminApi.dashboard(),
        adminApi.students(),
        adminApi.tickets(),
        adminApi.auditLogs(60),
        catalogApi.colleges({ q: collegeSearch, limit: 15 }),
        catalogApi.courses('', 'all'),
        catalogApi.modelInfo(),
        catalogApi.exams(),
        catalogApi.scholarships(),
        adminApi.evaluations(),
        catalogApi.internships()
      ]);
      setStats(d.stats);
      setDataQuality(d.data_quality || {});
      setStudents(s.students);
      setTickets(t.tickets);
      setLogs(l.logs);
      setColleges(col.colleges);
      setCourses(crs.courses);
      setModelMeta(mod.model);
      setExams(exm.exams);
      setScholarships(sch.scholarships);
      setEvaluations(evl.evaluations);
      setInternships(intl.internships);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data');
    }
  };

  useEffect(() => {
    loadAll();
  }, [collegeSearch]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedStudent(null);
        setEditModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSaveEditModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setError('');
    try {
      const { kind, id, draft } = editModal;
      if (kind === 'college') {
        const rawYear = String(draft.ranking_year ?? '').trim();
        await adminApi.updateCollege(id, {
          ...draft,
          fee_numeric_lakh: Number(draft.fee_numeric_lakh) || 0,
          ranking_year: rawYear ? Number(rawYear) : null
        });
      } else if (kind === 'course') {
        await adminApi.updateCourse(id, {
          ...draft,
          min_marks_pct: Number(draft.min_marks_pct) || 0
        });
      } else if (kind === 'exam') {
        const { required_documents_csv, ...examRest } = draft;
        const docsList = String(required_documents_csv ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        await adminApi.updateExam(id, {
          ...examRest,
          required_documents: docsList
        });
      } else if (kind === 'scholarship') {
        await adminApi.updateScholarship(id, {
          ...draft,
          annual_benefit_lakh: Number(draft.annual_benefit_lakh) || 0
        });
      } else if (kind === 'internship') {
        await adminApi.updateInternship(id, draft);
      }
      setNotice(`Saved verified updates for "${editModal.title}".`);
      setEditModal(null);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save record changes');
    }
  };

  const handleToggleStudent = async (u: AdminStudentRow) => {
    setError('');
    try {
      await adminApi.setStudentStatus(u.id, !u.is_active);
      setNotice(`Updated status for ${u.name}`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update student status');
    }
  };

  const handleReplyTicket = async (ticketId: number, status: 'in_progress' | 'resolved') => {
    const text = (replyDrafts[ticketId] || '').trim();
    if (!text) return;
    setError('');
    try {
      await adminApi.replyTicket(ticketId, { status, admin_reply: text });
      setNotice(`Replied to ticket #${ticketId}`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send ticket reply');
    }
  };

  const handleRetrain = async () => {
    setError('');
    setRetraining(true);
    try {
      const res = await adminApi.retrainModel();
      setModelMeta(res.model);
      setNotice(
        `Random Forest retrained: ${res.model.test_accuracy}% accuracy (Macro F1: ${res.model.macro_f1}%, CV: ${res.model.cv_5fold_accuracy}%)`
      );
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to retrain Random Forest model');
    } finally {
      setRetraining(false);
    }
  };

  const handleAddCollege = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await adminApi.addCollege({
        ...newCollege,
        courses: ['B.Tech CSE', 'B.Tech AI & ML'],
        entrance_exams: ['JEE Main', 'State CET']
      });
      setNewCollege({ ...newCollege, name: '', short_name: '' });
      setNotice('New college added to directory!');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add college');
    }
  };

  const handleVerifyCollege = async (c: College) => {
    setError('');
    try {
      const nextStatus = c.verification_status === 'verified' ? 'aicte_ugc_listed' : 'verified';
      await adminApi.verifyCollege(c.id, nextStatus);
      setNotice(`Updated verification status for ${c.short_name} -> ${nextStatus}`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update verification status');
    }
  };

  const handleDeleteCollege = async (c: College) => {
    if (!window.confirm(`Confirm removing "${c.name}" (${c.short_name}) from the directory?`)) return;
    setError('');
    try {
      await adminApi.deleteCollege(c.id);
      setNotice(`Removed ${c.short_name} from directory`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete college');
    }
  };

  const handleAddCourse = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await adminApi.addCourse({
        ...newCourse,
        skills: newCourse.skills.split(',').map((s) => s.trim()).filter(Boolean)
      });
      setNewCourse({ ...newCourse, title: '' });
      setNotice('New course added!');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add course');
    }
  };

  const handleDeleteCourse = async (courseId: number) => {
    if (!window.confirm('Confirm deleting this curated course?')) return;
    setError('');
    try {
      await adminApi.deleteCourse(courseId);
      setNotice('Course deleted.');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete course');
    }
  };

  const collegeTypes = (stats.college_types as Record<string, number>) || {};

  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-fuchsia-400" />
            Super Admin Control Panel
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Role-protected management for students, support tickets, 513-college dataset, courses, Random Forest evaluation, and audit logs.
          </p>
        </div>

        <Button3D
          onClick={handleRetrain}
          disabled={retraining}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${retraining ? 'animate-spin' : ''}`} />
          {retraining ? 'Retraining RF...' : 'Retrain Random Forest'}
        </Button3D>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Dashboard Stats', icon: Activity },
          { id: 'students', label: `Students (${students.length})`, icon: Users },
          { id: 'tickets', label: `Tickets (${tickets.length})`, icon: MessageSquare },
          { id: 'colleges', label: `Colleges (${stats.total_colleges ?? 513})`, icon: Building2 },
          { id: 'courses', label: `Courses (${courses.length})`, icon: BookOpen },
          { id: 'ecosystem', label: `Exams & Aid (${exams.length + scholarships.length})`, icon: CalendarClock },
          { id: 'evaluations', label: `Ratings (${evaluations.length})`, icon: Star },
          { id: 'ml', label: 'ML Evaluation', icon: Cpu },
          { id: 'audit', label: `Audit Logs (${logs.length})`, icon: ShieldCheck }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              tab === t.id
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Students Registered', val: String(stats.total_students ?? 0) },
              { label: 'ML Predictions Run', val: String(stats.total_predictions ?? 0) },
              { label: 'Open Support Tickets', val: String(stats.open_tickets ?? 0) },
              {
                label: 'Colleges Dataset',
                val: `${stats.total_colleges ?? 513} (P:${collegeTypes.Private ?? 320} D:${collegeTypes.Deemed ?? 47} G:${collegeTypes.Government ?? 145})`
              },
              { label: 'Entrance Exams', val: String(stats.total_exams ?? exams.length) },
              { label: 'Scholarships', val: String(stats.total_scholarships ?? scholarships.length) },
              { label: 'Tracked Student Apps', val: String(stats.total_applications ?? 0) },
              { label: 'Avg Student Rating', val: stats.avg_student_rating ? `${stats.avg_student_rating} / 5 ★` : 'No ratings yet' }
            ].map((c) => (
              <div key={c.label} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70">
                <div className="text-xs text-slate-400">{c.label}</div>
                <div className="text-xl font-extrabold text-white mt-2">{c.val}</div>
              </div>
            ))}
          </div>

          {/* Data Quality & Verification Overview */}
          <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  Dataset Verification &amp; Data Quality Overview
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Honest audit of verified records, missing links, placeholder values, expired cycles, and missing ISO deadlines. Records stay unverified until manually checked.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2">
                <div className="flex items-center justify-between font-bold text-white">
                  <span>Colleges ({dataQuality.colleges?.total ?? 513})</span>
                  <button type="button" onClick={() => setTab('colleges')} className="text-[11px] text-sky-400 hover:underline">
                    Curate →
                  </button>
                </div>
                <div className="text-emerald-300">Verified: {dataQuality.colleges?.verified ?? 0}</div>
                <div className="text-amber-300">Registry Listed (Unverified): {dataQuality.colleges?.registry_listed ?? 0}</div>
                <div className="text-slate-400">
                  Missing Website: <strong className="text-slate-200">{dataQuality.colleges?.missing_website_url ?? 0}</strong> • Admissions URL:{' '}
                  <strong className="text-slate-200">{dataQuality.colleges?.missing_admissions_url ?? 0}</strong>
                </div>
                <div className="text-slate-400">
                  Missing Contact: <strong className="text-slate-200">{dataQuality.colleges?.missing_contact_info ?? 0}</strong> • Hostel:{' '}
                  <strong className="text-slate-200">{dataQuality.colleges?.missing_hostel_info ?? 0}</strong> • Rank Year:{' '}
                  <strong className="text-slate-200">{dataQuality.colleges?.missing_ranking_year ?? 0}</strong>
                </div>
                <div className="text-slate-400">
                  Placeholder Fees: <strong className="text-amber-300">{dataQuality.colleges?.placeholder_fees ?? 0}</strong> • CTCs:{' '}
                  <strong className="text-amber-300">{dataQuality.colleges?.placeholder_ctc ?? 0}</strong>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2">
                <div className="flex items-center justify-between font-bold text-white">
                  <span>Curated Courses ({dataQuality.courses?.total ?? courses.length})</span>
                  <button type="button" onClick={() => setTab('courses')} className="text-[11px] text-sky-400 hover:underline">
                    Curate →
                  </button>
                </div>
                <div className="text-emerald-300">Verified: {dataQuality.courses?.verified ?? 0}</div>
                <div className="text-amber-300">Unverified: {dataQuality.courses?.unverified ?? 0}</div>
                <div className="text-slate-400">
                  Missing Verified Date: <strong className="text-amber-300">{dataQuality.courses?.missing_verified_at ?? 0}</strong>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2">
                <div className="flex items-center justify-between font-bold text-white">
                  <span>Exams, Scholarships &amp; Internships</span>
                  <button type="button" onClick={() => setTab('ecosystem')} className="text-[11px] text-sky-400 hover:underline">
                    Edit ISO Dates →
                  </button>
                </div>
                <div className="text-slate-300">
                  Exams: {dataQuality.exams?.verified ?? 0}/{dataQuality.exams?.total ?? exams.length} verified • Missing ISO Deadline:{' '}
                  <strong className="text-amber-300">{dataQuality.exams?.missing_iso_deadline ?? 0}</strong> • Missing Procedure:{' '}
                  <strong className="text-amber-300">{dataQuality.exams?.missing_application_procedure ?? 0}</strong>
                </div>
                <div className="text-slate-300">
                  Scholarships: {dataQuality.scholarships?.verified ?? 0}/{dataQuality.scholarships?.total ?? scholarships.length} verified • Missing ISO Deadline:{' '}
                  <strong className="text-amber-300">{dataQuality.scholarships?.missing_iso_deadline ?? 0}</strong>
                </div>
                <div className="text-slate-300">
                  Internships: <strong className="text-emerald-300">{dataQuality.internships?.verified ?? 0} verified</strong> •{' '}
                  <strong className="text-amber-300">{dataQuality.internships?.unverified ?? 0} unverified</strong> •{' '}
                  <strong className="text-rose-300">{dataQuality.internships?.expired ?? 0} expired</strong>
                </div>
                <div className="text-[11px] text-slate-400 pt-1 border-t border-indigo-950/60">
                  Freshness: Latest college verify {(dataQuality as Record<string, Record<string, string | number>>).data_freshness?.latest_college_verified_at || 'N/A'} • Undated colleges:{' '}
                  {(dataQuality as Record<string, Record<string, string | number>>).data_freshness?.undated_colleges ?? 0}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (() => {
        const sq = studentSearch.trim().toLowerCase();
        const filteredStudents = students.filter(
          (s) =>
            !sq ||
            s.name.toLowerCase().includes(sq) ||
            s.username.toLowerCase().includes(sq) ||
            s.email.toLowerCase().includes(sq) ||
            s.stream.toLowerCase().includes(sq) ||
            (s.latest_career || '').toLowerCase().includes(sq)
        );
        return (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              aria-label="Search students"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search students by name, email, stream, or career..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
            />
          </div>
          <div className="overflow-x-auto rounded-2xl bg-[#0b102c] border border-indigo-900/70">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-indigo-950 text-slate-400">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Stream / 12th</th>
                <th className="p-4">Latest RF Career</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-950 text-slate-200">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    No matching students found.
                  </td>
                </tr>
              ) : filteredStudents.map((s) => (
                <tr key={s.id}>
                  <td className="p-4">
                    <div className="font-bold text-white">{s.name}</div>
                    <div className="text-slate-400">{s.email}</div>
                  </td>
                  <td className="p-4">
                    {s.stream} ({s.twelfth_marks ?? '--'}%)
                  </td>
                  <td className="p-4 text-sky-300">{s.latest_career || 'Not assessed'}</td>
                  <td className="p-4">
                    <span className={s.is_active ? 'text-emerald-300' : 'text-rose-300'}>
                      {s.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="p-4 flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const detail = await adminApi.studentDetail(s.id);
                        setSelectedStudent(detail);
                      }}
                      className="px-3 py-1 rounded-lg bg-indigo-600/25 border border-indigo-500/40 text-xs text-sky-300 hover:bg-indigo-600/40"
                    >
                      View Profile
                    </button>
                    <button
                      onClick={() => handleToggleStudent(s)}
                      className="px-3 py-1 rounded-lg bg-[#070b20] border border-indigo-900 text-xs hover:border-sky-400"
                    >
                      {s.is_active ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
        );
      })()}

      {tab === 'tickets' && (() => {
        const tq = ticketSearch.trim().toLowerCase();
        const filteredTickets = tickets.filter(
          (t) =>
            !tq ||
            t.subject.toLowerCase().includes(tq) ||
            t.message.toLowerCase().includes(tq) ||
            (t.student_name || '').toLowerCase().includes(tq) ||
            (t.student_email || '').toLowerCase().includes(tq) ||
            t.status.toLowerCase().includes(tq)
        );
        return (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              aria-label="Search tickets"
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
              placeholder="Search tickets by subject, student, or status..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
            />
          </div>
          {filteredTickets.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-400 text-center">
              No matching tickets found.
            </div>
          ) : filteredTickets.map((t) => (
            <div key={t.id} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-white text-sm">{t.subject}</span>
                  <span className="text-slate-400 ml-2">
                    by {t.student_name} ({t.student_email})
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-sky-300 uppercase text-[10px] font-bold">
                  {t.status}
                </span>
              </div>
              <p className="text-xs text-slate-300">{t.message}</p>
              {t.admin_reply && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-200 text-xs">
                  <strong>Saved Reply:</strong> {t.admin_reply}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  aria-label={`Reply to ticket ${t.id}`}
                  value={replyDrafts[t.id] ?? ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [t.id]: e.target.value })}
                  placeholder="Write admin reply..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                />
                <button
                  onClick={() => handleReplyTicket(t.id, 'in_progress')}
                  className="px-3.5 py-2 rounded-xl bg-amber-600/80 hover:bg-amber-600 text-white text-xs font-semibold"
                >
                  Mark In-Progress
                </button>
                <button
                  onClick={() => handleReplyTicket(t.id, 'resolved')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Send Reply &amp; Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
        );
      })()}

      {tab === 'colleges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddCollege} className="lg:col-span-5 min-w-0 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3 h-fit">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-400" />
              Add Verified Institution
            </h2>
            <input
              type="text"
              aria-label="Full institution name"
              required
              placeholder="Full Institution Name"
              value={newCollege.name}
              onChange={(e) => setNewCollege({ ...newCollege, name: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                aria-label="Institution short name"
                required
                placeholder="Short Name"
                value={newCollege.short_name}
                onChange={(e) => setNewCollege({ ...newCollege, short_name: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <select
                aria-label="Institution type"
                value={newCollege.institution_type}
                onChange={(e) => setNewCollege({ ...newCollege, institution_type: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              >
                <option value="Private">Private</option>
                <option value="Deemed">Deemed</option>
                <option value="Government">Government</option>
                <option value="Autonomous">Autonomous</option>
              </select>
              <input
                type="text"
                aria-label="Institution state"
                required
                placeholder="State"
                value={newCollege.state}
                onChange={(e) => setNewCollege({ ...newCollege, state: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <input
                type="text"
                aria-label="Institution city"
                required
                placeholder="City"
                value={newCollege.city}
                onChange={(e) => setNewCollege({ ...newCollege, city: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
            </div>
            <input
              type="text"
              aria-label="Annual fee in INR"
              placeholder="Annual Fee (INR)"
              value={newCollege.annual_fee_inr}
              onChange={(e) => setNewCollege({ ...newCollege, annual_fee_inr: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            />
            <Button3D type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
              Add College Record
            </Button3D>
          </form>

          <div className="lg:col-span-7 min-w-0 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Search colleges in admin directory"
                value={collegeSearch}
                onChange={(e) => setCollegeSearch(e.target.value)}
                placeholder="Search 513 colleges to verify or remove..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
              />
            </div>
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {colleges.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{c.name}</div>
                    <div className="text-slate-400">
                      {c.institution_type} • {c.city}, {c.state} • {c.verification_status}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setEditModal({
                          kind: 'college',
                          id: c.id,
                          title: c.name,
                          draft: {
                            annual_fee_inr: c.annual_fee_inr || '',
                            fee_numeric_lakh: c.fee_numeric_lakh ?? 0,
                            highest_ctc: c.highest_ctc || '',
                            avg_ctc: c.avg_ctc || '',
                            website_url: c.website_url || '',
                            admissions_url: c.admissions_url || '',
                            contact_info: c.contact_info || '',
                            ranking_year: c.ranking_year ?? '',
                            hostel_info: c.hostel_info || '',
                            scholarship_notes: c.scholarship_notes || '',
                            campus_facilities: c.campus_facilities || '',
                            verification_status: c.verification_status || 'aicte_ugc_listed',
                            source_reference: c.source_reference || '',
                            verified_at: c.verified_at || ''
                          }
                        })
                      }
                      aria-label={`Edit college ${c.short_name}`}
                      className="p-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 text-sky-300 hover:border-sky-400"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleVerifyCollege(c)}
                      title="Toggle Verified Status"
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {c.verification_status === 'verified' ? 'Verified' : 'Verify'}
                    </button>
                    <button
                      onClick={() => handleDeleteCollege(c)}
                      aria-label={`Delete ${c.short_name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddCourse} className="lg:col-span-5 min-w-0 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3 h-fit">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-400" />
              Add Curated Course
            </h2>
            <input
              type="text"
              aria-label="Course title"
              required
              placeholder="Course Title"
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                aria-label="Course provider"
                required
                placeholder="Provider (e.g. NPTEL)"
                value={newCourse.provider}
                onChange={(e) => setNewCourse({ ...newCourse, provider: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <input
                type="text"
                aria-label="Course domain"
                required
                placeholder="Domain"
                value={newCourse.domain}
                onChange={(e) => setNewCourse({ ...newCourse, domain: e.target.value })}
                className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
            </div>
            <input
              type="text"
              aria-label="Course skills comma-separated"
              placeholder="Skills (comma-separated)"
              value={newCourse.skills}
              onChange={(e) => setNewCourse({ ...newCourse, skills: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            />
            <Button3D type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
              Add Course
            </Button3D>
          </form>

          <div className="lg:col-span-7 min-w-0 space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {courses.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-white">{c.title}</div>
                  <div className="text-slate-400">
                    {c.provider} • {c.domain} • {c.duration} • {c.verification_status || 'unverified'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setEditModal({
                        kind: 'course',
                        id: c.id,
                        title: c.title,
                        draft: {
                          duration: c.duration || '',
                          eligibility_summary: c.eligibility_summary || '',
                          min_marks_pct: c.min_marks_pct ?? 0,
                          fee_info: c.fee_info || '',
                          url: c.url || '',
                          verification_status: c.verification_status || 'unverified',
                          source_reference: c.source_reference || '',
                          verified_at: c.verified_at || ''
                        }
                      })
                    }
                    aria-label={`Edit course ${c.title}`}
                    className="p-1.5 rounded-lg bg-[#070b20] border border-indigo-900/70 text-sky-300 hover:border-sky-400"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = c.verification_status === 'verified' ? 'unverified' : 'verified';
                      await adminApi.verifyCourse(c.id, next);
                      setNotice(`Course verification updated -> ${next}`);
                      loadAll();
                    }}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      c.verification_status === 'verified' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {c.verification_status === 'verified' ? 'Verified' : 'Verify'}
                  </button>
                  <button
                    onClick={() => handleDeleteCourse(c.id)}
                    aria-label={`Delete course ${c.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'ml' && modelMeta && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            {[
              ['Test Accuracy', `${modelMeta.test_accuracy}%`],
              ['Macro Precision', `${modelMeta.macro_precision ?? '--'}%`],
              ['Macro Recall', `${modelMeta.macro_recall ?? '--'}%`],
              ['Macro F1', `${modelMeta.macro_f1}%`],
              ['5-Fold CV', `${modelMeta.cv_5fold_accuracy}%`]
            ].map(([lbl, val]) => (
              <div key={lbl} className="p-4 rounded-xl bg-[#0b102c] border border-indigo-900/70">
                <div className="text-slate-400">{lbl}</div>
                <div className="text-xl font-bold text-sky-300 mt-1">{val}</div>
              </div>
            ))}
          </div>

          {modelMeta.per_class_metrics && (
            <div className="overflow-x-auto rounded-2xl bg-[#0b102c] border border-indigo-900/70">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-indigo-950 text-slate-400">
                  <tr>
                    <th className="p-3.5">Career Class</th>
                    <th className="p-3.5">Precision</th>
                    <th className="p-3.5">Recall</th>
                    <th className="p-3.5">F1 Score</th>
                    <th className="p-3.5">Held-Out Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-950 text-slate-200">
                  {Object.entries(modelMeta.per_class_metrics).map(([cls, m]) => (
                    <tr key={cls}>
                      <td className="p-3.5 font-semibold text-white">{cls}</td>
                      <td className="p-3.5">{m.precision}%</td>
                      <td className="p-3.5">{m.recall}%</td>
                      <td className="p-3.5 text-emerald-300 font-semibold">{m.f1_score}%</td>
                      <td className="p-3.5">{m.support}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {modelMeta.dataset_limitations && (
            <div className="p-4 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-300">
              <strong className="text-white">Dataset Scope &amp; Limitations:</strong> {modelMeta.dataset_limitations}
            </div>
          )}
        </div>
      )}

      {tab === 'ecosystem' && (
        <div className="space-y-6">
          {/* Add Verified Exam */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              try {
                await adminApi.addExam({
                  ...newExam,
                  eligible_streams: newExam.eligible_streams.split(',').map((s) => s.trim()).filter(Boolean)
                });
                setNewExam({ ...newExam, short_name: '', name: '', conducting_body: '' });
                setNotice('Added new entrance exam.');
                loadAll();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Unable to add exam');
              }
            }}
            className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3"
          >
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-400" />
              Add Verified Entrance Examination
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                aria-label="Exam short name"
                required
                placeholder="Short Name (e.g., WBJEE)"
                value={newExam.short_name}
                onChange={(e) => setNewExam({ ...newExam, short_name: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <input
                type="text"
                aria-label="Full exam name"
                required
                placeholder="Full Exam Name"
                value={newExam.name}
                onChange={(e) => setNewExam({ ...newExam, name: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white sm:col-span-2"
              />
              <input
                type="text"
                aria-label="Exam conducting body"
                required
                placeholder="Conducting Body"
                value={newExam.conducting_body}
                onChange={(e) => setNewExam({ ...newExam, conducting_body: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <select
                aria-label="Exam category"
                value={newExam.category}
                onChange={(e) => setNewExam({ ...newExam, category: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              >
                <option value="Engineering">Engineering</option>
                <option value="Medical">Medical</option>
                <option value="General UG">General UG</option>
                <option value="Management">Management</option>
                <option value="University">University</option>
              </select>
              <input
                type="text"
                aria-label="Exam typical window"
                placeholder="Typical Window"
                value={newExam.typical_window}
                onChange={(e) => setNewExam({ ...newExam, typical_window: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <input
                type="url"
                aria-label="Exam official portal URL"
                placeholder="Official Portal URL"
                value={newExam.official_url}
                onChange={(e) => setNewExam({ ...newExam, official_url: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <Button3D type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
                Save Exam
              </Button3D>
            </div>
          </form>

          {/* Manage Entrance Exams */}
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <h3 className="text-sm font-bold text-white">Verified Entrance Exams ({exams.length})</h3>
            <div className="space-y-2">
              {exams.map((ex) => (
                <div key={ex.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <strong className="text-white">{ex.short_name}</strong> — <span className="text-slate-300">{ex.name}</span>
                    <div className="text-[11px] text-slate-400">
                      {ex.conducting_body} • {ex.stage_level || 'after_12th'} • {ex.typical_window}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditModal({
                          kind: 'exam',
                          id: ex.id,
                          title: `${ex.short_name} — ${ex.name}`,
                          draft: {
                            typical_window: ex.typical_window || '',
                            application_deadline_iso: ex.application_deadline_iso || '',
                            exam_date_iso: ex.exam_date_iso || '',
                            application_procedure: ex.application_procedure || '',
                            required_documents_csv: (ex.required_documents || []).join(', '),
                            official_url: ex.official_url || '',
                            registration_url: ex.registration_url || '',
                            verification_status: ex.verification_status || 'verified',
                            source_reference: ex.source_reference || '',
                            verified_at: ex.verified_at || ''
                          }
                        })
                      }
                      aria-label={`Edit exam ${ex.short_name}`}
                      className="p-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-sky-300 hover:border-sky-400"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = ex.verification_status === 'verified' ? 'pending_verification' : 'verified';
                        await adminApi.verifyExam(ex.id, next);
                        setNotice(`${ex.short_name} -> ${next}`);
                        loadAll();
                      }}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        ex.verification_status === 'verified' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {ex.verification_status}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Remove ${ex.short_name}?`)) return;
                        await adminApi.deleteExam(ex.id);
                        loadAll();
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Verified Scholarship */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              try {
                await adminApi.addScholarship(newScholarship);
                setNewScholarship({ ...newScholarship, title: '', provider: '', award_amount_display: '' });
                setNotice('Added new scholarship scheme.');
                loadAll();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Unable to add scholarship');
              }
            }}
            className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3"
          >
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Add Verified Scholarship Scheme
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                aria-label="Scholarship title"
                required
                placeholder="Scholarship Title"
                value={newScholarship.title}
                onChange={(e) => setNewScholarship({ ...newScholarship, title: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white sm:col-span-2"
              />
              <input
                type="text"
                aria-label="Scholarship provider or ministry"
                required
                placeholder="Provider / Ministry"
                value={newScholarship.provider}
                onChange={(e) => setNewScholarship({ ...newScholarship, provider: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <input
                type="text"
                aria-label="Scholarship award amount"
                required
                placeholder="Award (e.g. ₹50,000/yr)"
                value={newScholarship.award_amount_display}
                onChange={(e) => setNewScholarship({ ...newScholarship, award_amount_display: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
              />
              <input
                type="url"
                aria-label="Official scholarship URL"
                placeholder="Official Scholarship URL"
                value={newScholarship.official_url}
                onChange={(e) => setNewScholarship({ ...newScholarship, official_url: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white sm:col-span-3"
              />
              <Button3D type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold">
                Save Scholarship
              </Button3D>
            </div>
          </form>

          {/* Manage Scholarships */}
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <h3 className="text-sm font-bold text-white">Verified Scholarships ({scholarships.length})</h3>
            <div className="space-y-2">
              {scholarships.map((sc) => (
                <div key={sc.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <strong className="text-white">{sc.title}</strong>
                    <div className="text-[11px] text-slate-400">{sc.provider} • {sc.award_amount_display}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditModal({
                          kind: 'scholarship',
                          id: sc.id,
                          title: sc.title,
                          draft: {
                            award_amount_display: sc.award_amount_display || '',
                            annual_benefit_lakh: sc.annual_benefit_lakh ?? 0,
                            application_window: sc.application_window || '',
                            deadline_iso: sc.deadline_iso || '',
                            official_url: sc.official_url || '',
                            verification_status: sc.verification_status || 'verified',
                            source_reference: sc.source_reference || '',
                            verified_at: sc.verified_at || ''
                          }
                        })
                      }
                      aria-label={`Edit scholarship ${sc.title}`}
                      className="p-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-sky-300 hover:border-sky-400"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = sc.verification_status === 'verified' ? 'pending_verification' : 'verified';
                        await adminApi.verifyScholarship(sc.id, next);
                        setNotice(`Scholarship -> ${next}`);
                        loadAll();
                      }}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        sc.verification_status === 'verified' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {sc.verification_status}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete scholarship ${sc.title}`}
                      onClick={async () => {
                        if (!window.confirm(`Remove "${sc.title}"?`)) return;
                        await adminApi.deleteScholarship(sc.id);
                        loadAll();
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Manage Official Internship Portals */}
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-3">
            <h3 className="text-sm font-bold text-white">Official Internship Portals &amp; Cycles ({internships.length})</h3>
            <div className="space-y-2">
              {internships.map((opp) => (
                <div key={opp.id} className="p-3 rounded-xl bg-[#070b20] border border-indigo-950 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <strong className="text-white">{opp.title}</strong>
                    <div className="text-[11px] text-slate-400">
                      {opp.organization} • {opp.domain} • {opp.source_reference}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditModal({
                          kind: 'internship',
                          id: opp.id,
                          title: opp.title,
                          draft: {
                            application_url: opp.application_url || '',
                            expires_at: opp.expires_at || '',
                            verification_status: opp.verification_status || 'unverified',
                            source_reference: opp.source_reference || '',
                            verified_at: opp.verified_at || ''
                          }
                        })
                      }
                      aria-label={`Edit internship ${opp.title}`}
                      className="p-1.5 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-sky-300 hover:border-sky-400"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <select
                      aria-label={`Verification state for ${opp.title}`}
                      value={opp.verification_status}
                      onChange={async (e) => {
                        await adminApi.updateInternshipStatus(opp.id, e.target.value);
                        setNotice(`Internship "${opp.title}" -> ${e.target.value}`);
                        loadAll();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0b102c] border border-indigo-900/70 text-xs text-white"
                    >
                      <option value="verified">verified</option>
                      <option value="unverified">unverified</option>
                      <option value="expired">expired</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'evaluations' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Student Feedback &amp; AI Evaluation Log ({evaluations.length})</h3>
              <p className="text-xs text-slate-400">Structured student ratings across ML predictions, AI counselor, roadmaps, and admissions outcomes.</p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#070b20] border border-amber-500/35 text-xs font-bold text-amber-300">
              Average Satisfaction: {stats.avg_student_rating ? `${stats.avg_student_rating} / 5 ★` : 'N/A'}
            </div>
          </div>
          {evaluations.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-400 text-center">
              No student evaluations recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {evaluations.map((ev) => (
                <div key={ev.id} className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-white">{ev.student_name}</strong> ({ev.student_email}) •{' '}
                      <span className="text-sky-300 uppercase font-semibold">{ev.target_type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-300 font-bold">{'★'.repeat(ev.rating)}{'☆'.repeat(5 - ev.rating)}</span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px]">
                        {ev.helpful_accuracy.replace('_', ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px]">
                        {ev.outcome_status}
                      </span>
                    </div>
                  </div>
                  {ev.comment && <p className="text-slate-300">{ev.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="overflow-x-auto rounded-2xl bg-[#0b102c] border border-indigo-900/70">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-indigo-950 text-slate-400">
              <tr>
                <th className="p-3.5">Actor</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Resource</th>
                <th className="p-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-950 text-slate-300">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3.5 text-white">{l.actor_email}</td>
                  <td className="p-3.5 font-semibold text-sky-300">{l.action}</td>
                  <td className="p-3.5">{l.resource}</td>
                  <td className="p-3.5 text-slate-400">{new Date(l.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[#0c1130] border border-indigo-500/40 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Student Profile: {(selectedStudent.student as { name: string }).name}
              </h3>
              <button onClick={() => setSelectedStudent(null)} className="text-xs text-slate-400 hover:text-white">
                Close ✕
              </button>
            </div>
            {selectedStudent.profile ? (
              <div className="space-y-2 text-xs text-slate-300 bg-[#070b20] p-4 rounded-xl border border-indigo-950">
                <div>
                  Stream: <strong className="text-white">{(selectedStudent.profile as { stream: string }).stream}</strong> •{' '}
                  10th: <strong className="text-white">{(selectedStudent.profile as { tenth_marks: number }).tenth_marks}%</strong> •{' '}
                  12th: <strong className="text-white">{(selectedStudent.profile as { twelfth_marks: number }).twelfth_marks}%</strong>
                </div>
                <div>
                  Math: {(selectedStudent.profile as { math_score: number }).math_score} | Physics:{' '}
                  {(selectedStudent.profile as { physics_score: number }).physics_score} | CS:{' '}
                  {(selectedStudent.profile as { cs_score: number }).cs_score}
                </div>
                <div>
                  Higher Ed: {(selectedStudent.profile as { higher_ed_preference: string }).higher_ed_preference} | Budget: ₹
                  {(selectedStudent.profile as { budget_lpa_max: number }).budget_lpa_max}L/yr
                </div>
                <div>
                  Skills: {((selectedStudent.profile as { skills: string[] }).skills || []).join(', ') || 'None listed'}
                </div>
              </div>
            ) : null}
            <div className="text-xs text-slate-400">
              Recent Predictions: {((selectedStudent.predictions as Array<{ predicted_career: string; readiness_score: number }>) || []).map((p) => `${p.predicted_career} (${p.readiness_score}%)`).join(' • ') || 'None yet'}
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setEditModal(null)}
        >
          <form
            onSubmit={handleSaveEditModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[#0c1130] border border-indigo-500/40 p-6 space-y-4 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-white truncate">Edit {editModal.kind}: {editModal.title}</h3>
              <button type="button" onClick={() => setEditModal(null)} className="text-xs text-slate-400 hover:text-white">
                Close ✕
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {Object.entries(editModal.draft).map(([k, val]) => (
                <label key={k} className="space-y-1">
                  <span className="text-[11px] text-slate-300 uppercase tracking-wide">{k.replace(/_/g, ' ')}</span>
                  {k === 'verification_status' ? (
                    <select
                      value={String(val)}
                      onChange={(e) =>
                        setEditModal((prev) =>
                          prev ? { ...prev, draft: { ...prev.draft, [k]: e.target.value } } : null
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                    >
                      {editModal.kind === 'college' ? (
                        <>
                          <option value="verified">verified</option>
                          <option value="aicte_ugc_listed">aicte_ugc_listed</option>
                          <option value="pending_verification">pending_verification</option>
                        </>
                      ) : editModal.kind === 'course' ? (
                        <>
                          <option value="verified">verified</option>
                          <option value="unverified">unverified</option>
                        </>
                      ) : editModal.kind === 'internship' ? (
                        <>
                          <option value="verified">verified</option>
                          <option value="unverified">unverified</option>
                          <option value="expired">expired</option>
                        </>
                      ) : (
                        <>
                          <option value="verified">verified</option>
                          <option value="pending_verification">pending_verification</option>
                          <option value="unverified">unverified</option>
                        </>
                      )}
                    </select>
                  ) : ['application_procedure', 'hostel_info', 'scholarship_notes', 'campus_facilities', 'required_documents_csv'].includes(k) ? (
                    <textarea
                      rows={2}
                      value={String(val)}
                      placeholder={k === 'required_documents_csv' ? 'Comma-separated list (e.g. Photo ID, 12th Marksheet)' : ''}
                      onChange={(e) =>
                        setEditModal((prev) =>
                          prev ? { ...prev, draft: { ...prev.draft, [k]: e.target.value } } : null
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                    />
                  ) : (
                    <input
                      type={k.includes('_iso') ? 'date' : k === 'ranking_year' || typeof val === 'number' ? 'number' : 'text'}
                      step={typeof val === 'number' ? '0.05' : undefined}
                      value={String(val)}
                      onChange={(e) =>
                        setEditModal((prev) =>
                          prev ? { ...prev, draft: { ...prev.draft, [k]: e.target.value } } : null
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-4 py-2 rounded-xl bg-[#070b20] border border-indigo-900 text-xs text-slate-300"
              >
                Cancel
              </button>
              <Button3D type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                Save Changes
              </Button3D>
            </div>
          </form>
        </div>
      )}
    </PageTransition>
  );
}
