import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  RefreshCw,
  Settings2,
  ShieldAlert
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { studentApi } from '../api/http';
import type { DeadlinesSummaryResponse } from '../types';
import { Button3D, PageTransition, SkeletonCard } from './MotionPrimitives';

const LEAD_OPTIONS = [30, 14, 7, 3, 1];

export default function DeadlineRemindersPage({
  onNotify
}: {
  onNotify: (msg: string) => void;
}) {
  const [data, setData] = useState<DeadlinesSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [calFilter, setCalFilter] = useState<'all' | 'dated_upcoming' | 'window_check' | 'expired' | 'completed'>('all');
  const [notifTab, setNotifTab] = useState<'unread' | 'history'>('unread');
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [prefsDraft, setPrefsDraft] = useState({
    enabled: true,
    lead_days: [30, 14, 7, 3, 1],
    timezone: 'Asia/Kolkata',
    include_exams: true,
    include_scholarships: true,
    include_applications: true
  });

  const applyResponse = useCallback((res: DeadlinesSummaryResponse) => {
    setData(res);
    setPrefsDraft({
      enabled: res.preferences.enabled,
      lead_days: res.preferences.lead_days,
      timezone: res.preferences.timezone,
      include_exams: res.preferences.include_exams,
      include_scholarships: res.preferences.include_scholarships,
      include_applications: res.preferences.include_applications
    });
  }, []);

  const loadDeadlines = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.deadlinesSummary();
      applyResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load deadline reminders.');
    } finally {
      setLoading(false);
    }
  }, [applyResponse]);

  useEffect(() => {
    loadDeadlines();
  }, [loadDeadlines]);

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const res = await studentApi.updateReminderPreferences(prefsDraft);
      applyResponse(res);
      onNotify(`Saved reminder preferences (${res.preferences.timezone_label}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSyncNow = async () => {
    try {
      const res = await studentApi.syncReminders();
      applyResponse(res);
      onNotify(`Synced deadline calendar (${res.unread_count} unread alert(s)).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Sync failed.');
    }
  };

  const handleToggleRead = async (id: number, read: boolean) => {
    try {
      const res = await studentApi.markReminderRead(id, read);
      applyResponse(res);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update notification status.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await studentApi.markAllRemindersRead();
      applyResponse(res);
      onNotify('All unread reminders marked as read.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const toggleLeadDay = (day: number) => {
    setPrefsDraft((prev) => {
      const exists = prev.lead_days.includes(day);
      const next = exists ? prev.lead_days.filter((d) => d !== day) : [...prev.lead_days, day];
      return { ...prev, lead_days: next.length ? next : [1] };
    });
  };

  const calendarItems = (data?.calendar_items || []).filter(
    (c) => calFilter === 'all' || c.lifecycle_state === calFilter
  );
  const notifications = data?.notifications || [];
  const visibleNotifications =
    notifTab === 'unread' ? notifications.filter((n) => n.status === 'unread') : notifications;

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Bell className="w-6 h-6 text-cyan-400" />
            Deadline Calendar &amp; Reminder Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Unified calendar combining your tracked applications, eligible entrance exams, and scholarships with timezone-aware in-app reminders.
          </p>
        </div>

        <Button3D
          type="button"
          onClick={handleSyncNow}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Sync Deadlines Now
        </Button3D>
      </div>

      {data?.channel_disclosure && (
        <div className="p-3.5 rounded-2xl bg-[#0b102c] border border-cyan-500/30 flex items-start gap-2.5 text-xs text-cyan-200">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-cyan-300" />
          <span>{data.channel_disclosure}</span>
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
            onClick={loadDeadlines}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading Deadlines
          </button>
        </div>
      ) : (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70">
              <div className="text-slate-400">Unread In-App Alerts</div>
              <div className="text-2xl font-extrabold text-amber-300 mt-1">{data?.unread_count ?? 0}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70">
              <div className="text-slate-400">Dated Upcoming Deadlines</div>
              <div className="text-2xl font-extrabold text-cyan-300 mt-1">{data?.upcoming_deadlines.length ?? 0}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70">
              <div className="text-slate-400">Expired / Past-Due</div>
              <div className="text-2xl font-extrabold text-rose-300 mt-1">{data?.expired_deadlines.length ?? 0}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0b102c] border border-indigo-900/70">
              <div className="text-slate-400">Active Timezone</div>
              <div className="text-sm font-bold text-white mt-2">{data?.preferences.timezone_label}</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* In-App Notification Inbox + Preferences */}
            <div className="lg:col-span-5 space-y-6">
              <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNotifTab('unread')}
                      className={`px-3 py-1.5 rounded-xl font-semibold ${
                        notifTab === 'unread' ? 'bg-indigo-600 text-white' : 'bg-[#070b20] text-slate-300'
                      }`}
                    >
                      Unread ({data?.unread_count ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTab('history')}
                      className={`px-3 py-1.5 rounded-xl font-semibold ${
                        notifTab === 'history' ? 'bg-indigo-600 text-white' : 'bg-[#070b20] text-slate-300'
                      }`}
                    >
                      History ({notifications.length})
                    </button>
                  </div>
                  {(data?.unread_count ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-sky-400 hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
                    </button>
                  )}
                </div>

                {visibleNotifications.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#070b20] border border-indigo-950 text-center text-slate-400">
                    {notifTab === 'unread'
                      ? 'No unread reminders. Add exact YYYY-MM-DD deadlines in App Tracker or review portal windows on the calendar.'
                      : 'No reminder history recorded yet.'}
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {visibleNotifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 rounded-xl border space-y-1.5 ${
                          n.status === 'unread'
                            ? 'bg-indigo-950/50 border-cyan-500/40'
                            : n.status === 'expired'
                              ? 'bg-rose-950/20 border-rose-500/30'
                              : 'bg-[#070b20] border-indigo-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="uppercase text-[10px] font-bold text-sky-400">
                            {n.source_type} • {n.status}
                          </span>
                          {(n.status === 'unread' || n.status === 'read') && (
                            <button
                              type="button"
                              onClick={() => handleToggleRead(n.id, n.status === 'unread')}
                              className="text-[11px] text-emerald-300 hover:underline inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              {n.status === 'unread' ? 'Mark Read' : 'Mark Unread'}
                            </button>
                          )}
                        </div>
                        <div className="font-bold text-white">{n.title}</div>
                        <p className="text-slate-300 text-[11px]">{n.message}</p>
                        {n.official_url && (
                          <a
                            href={n.official_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-1"
                          >
                            Official Portal <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reminder Preferences */}
              <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 text-xs">
                <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Settings2 className="w-4 h-4 text-sky-400" />
                  Reminder Preferences &amp; Timezone
                </h2>

                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#070b20] border border-indigo-950 cursor-pointer">
                  <span className="text-slate-200 font-semibold">Enable Automated In-App Reminders</span>
                  <input
                    type="checkbox"
                    aria-label="Enable automated in-app reminders"
                    checked={prefsDraft.enabled}
                    onChange={(e) => setPrefsDraft({ ...prefsDraft, enabled: e.target.checked })}
                    className="accent-cyan-400 w-4 h-4"
                  />
                </label>

                <div>
                  <label htmlFor="pref-timezone" className="block text-slate-400 mb-1">Display &amp; Evaluation Timezone</label>
                  <select
                    id="pref-timezone"
                    value={prefsDraft.timezone}
                    onChange={(e) => setPrefsDraft({ ...prefsDraft, timezone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                  >
                    {(data?.preferences.supported_timezones || []).map((tz) => (
                      <option key={tz.id} value={tz.id}>{tz.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="text-slate-400 mb-1.5">Reminder Lead Windows (Days Before Deadline)</div>
                  <div className="flex flex-wrap gap-2">
                    {LEAD_OPTIONS.map((d) => {
                      const active = prefsDraft.lead_days.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleLeadDay(d)}
                          className={`px-3 py-1 rounded-lg border font-semibold ${
                            active
                              ? 'bg-indigo-600/30 border-cyan-400 text-white'
                              : 'bg-[#070b20] border-indigo-950 text-slate-400'
                          }`}
                        >
                          {d}d before
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['include_applications', 'Applications'],
                    ['include_exams', 'Exams'],
                    ['include_scholarships', 'Scholarships']
                  ].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-1.5 p-2 rounded-xl bg-[#070b20] border border-indigo-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(prefsDraft[k as keyof typeof prefsDraft])}
                        onChange={(e) => setPrefsDraft({ ...prefsDraft, [k]: e.target.checked })}
                        className="accent-cyan-400"
                      />
                      <span className="text-[11px] text-slate-200">{lbl}</span>
                    </label>
                  ))}
                </div>

                <Button3D
                  type="button"
                  disabled={savingPrefs}
                  onClick={handleSavePrefs}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-semibold"
                >
                  {savingPrefs ? 'Saving Preferences...' : 'Save Reminder Preferences'}
                </Button3D>
              </div>
            </div>

            {/* Unified Deadline Calendar */}
            <div className="lg:col-span-7 p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-cyan-400" />
                  Unified Deadline Calendar ({calendarItems.length})
                </h2>
                <select
                  aria-label="Filter unified calendar items"
                  value={calFilter}
                  onChange={(e) => setCalFilter(e.target.value as typeof calFilter)}
                  className="px-3 py-1.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-white"
                >
                  <option value="all">All Calendar Items</option>
                  <option value="dated_upcoming">Upcoming Dated</option>
                  <option value="window_check">Portal Window Checks</option>
                  <option value="expired">Expired</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
                {calendarItems.map((item) => (
                  <div
                    key={`${item.source_type}-${item.source_id}`}
                    className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="uppercase text-[10px] font-bold text-sky-400">{item.source_type}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            item.lifecycle_state === 'dated_upcoming'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : item.lifecycle_state === 'expired'
                                ? 'bg-rose-500/15 text-rose-300'
                                : item.lifecycle_state === 'completed'
                                  ? 'bg-slate-600/30 text-slate-300'
                                  : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {item.lifecycle_state === 'dated_upcoming' && item.days_remaining !== null
                            ? `${item.days_remaining}d left (${item.deadline_iso})`
                            : item.lifecycle_state === 'expired'
                              ? `Expired (${item.deadline_iso})`
                              : item.lifecycle_state === 'completed'
                                ? 'Completed / Archived'
                                : 'Portal Window Check'}
                        </span>
                      </div>
                      <div className="font-bold text-white truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" /> {item.deadline_raw}
                      </div>
                    </div>

                    {item.official_url && (
                      <a
                        href={item.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:underline inline-flex items-center gap-1 shrink-0 font-semibold"
                      >
                        Official Portal <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
}
