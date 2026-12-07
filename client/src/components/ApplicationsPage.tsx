import {
  Award,
  Building2,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  Plus,
  RefreshCw,
  Square,
  Trash2
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { studentApi } from '../api/http';
import type { ApplicationChecklistStep, ApplicationTrackerItem } from '../types';
import { Button3D, PageTransition } from './MotionPrimitives';

const STATUS_OPTIONS: Array<{ value: ApplicationTrackerItem['status']; label: string; badge: string }> = [
  { value: 'shortlisted', label: 'Shortlisted', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { value: 'preparing', label: 'Preparing Docs', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'applied', label: 'Applied on Portal', badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35' },
  { value: 'admitted_awarded', label: 'Admitted / Awarded', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
  { value: 'archived', label: 'Archived', badge: 'bg-slate-800 text-slate-400 border-slate-700' }
];

export default function ApplicationsPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [applications, setApplications] = useState<ApplicationTrackerItem[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'college' | 'exam' | 'scholarship'>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    item_type: 'college' as 'college' | 'exam' | 'scholarship',
    title: '',
    deadline_date: '',
    priority: 'high' as 'high' | 'medium' | 'low',
    official_url: '',
    notes: ''
  });

  const loadApps = useCallback(() => {
    setLoading(true);
    setLoadError('');
    studentApi
      .applications()
      .then((res) => setApplications(res.applications))
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Unable to load tracked applications.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || submittingAdd) return;
    setActionError('');
    setSubmittingAdd(true);
    try {
      const res = await studentApi.createApplication({
        ...form,
        status: 'shortlisted'
      });
      setApplications(res.applications);
      setForm({ item_type: 'college', title: '', deadline_date: '', priority: 'high', official_url: '', notes: '' });
      setShowAdd(false);
      onNotify('Application added to tracker.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to add application';
      setActionError(msg);
      onNotify(msg);
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleStatusChange = async (item: ApplicationTrackerItem, status: ApplicationTrackerItem['status']) => {
    setActionError('');
    try {
      const res = await studentApi.updateApplication(item.id, { status });
      setApplications(res.applications);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleToggleChecklist = async (item: ApplicationTrackerItem, idx: number) => {
    setActionError('');
    const updated: ApplicationChecklistStep[] = item.checklist.map((step, i) =>
      i === idx ? { ...step, done: !step.done } : step
    );
    try {
      const res = await studentApi.updateApplication(item.id, { checklist: updated });
      setApplications(res.applications);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update checklist');
    }
  };

  const handleDelete = async (id: number) => {
    setActionError('');
    try {
      const res = await studentApi.deleteApplication(id);
      setApplications(res.applications);
      onNotify('Removed from tracker.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove application');
    }
  };

  const visible = applications.filter((a) => filterType === 'all' || a.item_type === filterType);

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0b102c] via-[#101842] to-[#0b102c] border border-indigo-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-sky-400" />
            Application &amp; Progress Tracker
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Organize shortlisted colleges, entrance exams, and scholarship applications in one unified checklist.
          </p>
        </div>
        <Button3D
          onClick={() => setShowAdd((s) => !s)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Cancel' : 'Add Application'}
        </Button3D>
      </div>

      {/* Stage Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Tracked', val: applications.length, cls: 'text-white' },
          { label: 'Preparing Docs', val: applications.filter((a) => a.status === 'preparing').length, cls: 'text-amber-300' },
          { label: 'Applied', val: applications.filter((a) => a.status === 'applied').length, cls: 'text-indigo-300' },
          { label: 'Admitted / Awarded', val: applications.filter((a) => a.status === 'admitted_awarded').length, cls: 'text-emerald-300' }
        ].map((m) => (
          <div key={m.label} className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70">
            <div className="text-[11px] text-slate-400">{m.label}</div>
            <div className={`text-2xl font-black mt-1 ${m.cls}`}>{m.val}</div>
          </div>
        ))}
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="p-5 rounded-2xl bg-[#0b102c] border border-sky-500/40 space-y-4">
          <div className="text-sm font-bold text-white">New Application Checklist Item</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <select
              value={form.item_type}
              onChange={(e) => setForm({ ...form, item_type: e.target.value as 'college' | 'exam' | 'scholarship' })}
              className="px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
            >
              <option value="college">College Admission</option>
              <option value="exam">Entrance Examination</option>
              <option value="scholarship">Scholarship Scheme</option>
            </select>
            <input
              type="text"
              required
              placeholder="Title (e.g., NIT Trichy JoSAA Counselling)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Target Deadline / Window (e.g., April 2027)"
              value={form.deadline_date}
              onChange={(e) => setForm({ ...form, deadline_date: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as 'high' | 'medium' | 'low' })}
              className="px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
            <input
              type="url"
              placeholder="Official Application URL (optional)"
              value={form.official_url}
              onChange={(e) => setForm({ ...form, official_url: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
            />
            <input
              type="text"
              placeholder="Notes / Required fee / Counselling round..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white sm:col-span-2 lg:col-span-3"
            />
          </div>
          <Button3D
            type="submit"
            disabled={submittingAdd}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold"
          >
            {submittingAdd ? 'Saving...' : 'Save to Tracker'}
          </Button3D>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${applications.length})` },
          { key: 'college', label: `Colleges (${applications.filter((a) => a.item_type === 'college').length})` },
          { key: 'exam', label: `Exams (${applications.filter((a) => a.item_type === 'exam').length})` },
          { key: 'scholarship', label: `Scholarships (${applications.filter((a) => a.item_type === 'scholarship').length})` }
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilterType(f.key as typeof filterType)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              filterType === f.key
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">{actionError}</div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-400">Loading your tracked applications...</div>
      ) : loadError ? (
        <div className="p-6 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-center space-y-3">
          <p className="text-xs text-rose-200 font-semibold">{loadError}</p>
          <button
            type="button"
            onClick={loadApps}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading Applications
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-center text-xs text-slate-400">
          No applications tracked in this category yet. Add from Colleges, Entrance Exams, Scholarships, or click "Add Application".
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((item) => {
            const st = STATUS_OPTIONS.find((s) => s.value === item.status) || STATUS_OPTIONS[0];
            const Icon = item.item_type === 'college' ? Building2 : item.item_type === 'exam' ? GraduationCap : Award;
            const doneCount = item.checklist.filter((c) => c.done).length;

            return (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 min-w-0"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 uppercase font-bold inline-flex items-center gap-1">
                        <Icon className="w-3 h-3 text-sky-400" />
                        {item.item_type}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full border font-semibold ${st.badge}`}>{st.label}</span>
                      <span className="px-2 py-0.5 rounded bg-[#070b20] border border-indigo-950 text-slate-300 uppercase">
                        Priority: {item.priority}
                      </span>
                      {item.deadline_date && (
                        <span className="text-cyan-300 inline-flex items-center gap-1">
                          <CalendarClock className="w-3 h-3" /> {item.deadline_date}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-white break-words">{item.title}</h2>
                    {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={item.status}
                      aria-label={`Application status for ${item.title}`}
                      onChange={(e) => handleStatusChange(item, e.target.value as ApplicationTrackerItem['status'])}
                      className="px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {item.official_url && (
                      <a
                        href={item.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Portal
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {item.checklist.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-300">
                      Preparation Checklist ({doneCount}/{item.checklist.length} done)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.checklist.map((step, i) => (
                        <button
                          key={`${item.id}-step-${i}`}
                          type="button"
                          onClick={() => handleToggleChecklist(item, i)}
                          className={`text-left px-3 py-2 rounded-lg border text-xs flex items-center gap-2 transition ${
                            step.done
                              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200 line-through'
                              : 'bg-[#0b102c] border-indigo-900/60 text-slate-200 hover:border-sky-400/50'
                          }`}
                        >
                          {step.done ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="min-w-0 break-words">{step.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
