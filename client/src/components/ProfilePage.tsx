import { KeyRound, Save, UserCog } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { authApi, setStoredToken } from '../api/http';
import type { StudentProfile } from '../types';
import { Button3D, PageTransition } from './MotionPrimitives';

export default function ProfilePage({
  profile,
  onSaveProfile
}: {
  profile: StudentProfile | null;
  onSaveProfile: (payload: Partial<StudentProfile>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: '',
    grade_level: '12th',
    stream: 'MPC',
    tenth_marks: 85,
    twelfth_marks: 85,
    math_score: 85,
    physics_score: 80,
    chemistry_score: 78,
    biology_score: 60,
    cs_score: 85,
    problem_solving: 8,
    higher_ed_preference: 'B.Tech / Engineering',
    budget_lpa_max: 4.0,
    skillsText: '',
    locationsText: ''
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword.length < 8) {
      setPwdErr('New password must be at least 8 characters.');
      return;
    }
    setPwdSaving(true);
    try {
      const res = await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword
      });
      if (res.token) {
        setStoredToken(res.token);
      }
      setPwdMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (error: unknown) {
      setPwdErr(error instanceof Error ? error.message : 'Unable to update password');
    } finally {
      setPwdSaving(false);
    }
  };

  useEffect(() => {
    if (!profile) return;
    setForm({
      name: profile.name,
      grade_level: profile.grade_level,
      stream: profile.stream,
      tenth_marks: profile.tenth_marks,
      twelfth_marks: profile.twelfth_marks,
      math_score: profile.math_score,
      physics_score: profile.physics_score,
      chemistry_score: profile.chemistry_score,
      biology_score: profile.biology_score,
      cs_score: profile.cs_score,
      problem_solving: profile.problem_solving,
      higher_ed_preference: profile.higher_ed_preference,
      budget_lpa_max: profile.budget_lpa_max,
      skillsText: profile.skills.join(', '),
      locationsText: profile.preferred_locations.join(', ')
    });
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      await onSaveProfile({
        name: form.name,
        grade_level: form.grade_level,
        stream: form.stream,
        tenth_marks: Number(form.tenth_marks),
        twelfth_marks: Number(form.twelfth_marks),
        math_score: Number(form.math_score),
        physics_score: Number(form.physics_score),
        chemistry_score: Number(form.chemistry_score),
        biology_score: Number(form.biology_score),
        cs_score: Number(form.cs_score),
        problem_solving: Number(form.problem_solving),
        higher_ed_preference: form.higher_ed_preference,
        budget_lpa_max: Number(form.budget_lpa_max),
        skills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        preferred_locations: form.locationsText.split(',').map((s) => s.trim()).filter(Boolean)
      });
      setMsg('Academic profile saved successfully.');
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <UserCog className="w-6 h-6 text-sky-400" />
            Academic Profile &amp; Preferences
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Keep your marks, stream, science scores, budget, and higher-education goal synced for CareerAI predictions, exam eligibility, and counseling.
          </p>
        </div>

        {msg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{err}</div>}

        <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs text-slate-300 mb-1.5">Full Name</label>
              <input
                id="profile-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="profile-grade" className="block text-xs text-slate-300 mb-1.5">Grade Stage</label>
              <select
                id="profile-grade"
                value={form.grade_level}
                onChange={(e) => setForm({ ...form, grade_level: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="10th">After Class 10th</option>
                <option value="12th">Class 12th / Inter</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Graduate">Graduate</option>
              </select>
            </div>
            <div>
              <label htmlFor="profile-stream" className="block text-xs text-slate-300 mb-1.5">Stream</label>
              <select
                id="profile-stream"
                value={form.stream}
                onChange={(e) => setForm({ ...form, stream: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="MPC">MPC</option>
                <option value="BiPC">BiPC</option>
                <option value="MEC">MEC</option>
                <option value="CEC">CEC</option>
                <option value="Humanities">Humanities</option>
                <option value="Diploma">Diploma</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['tenth_marks', '10th Marks (%)', 35, 100],
              ['twelfth_marks', form.grade_level === '10th' ? 'Expected 12th (%)' : '12th Marks (%)', 35, 100],
              ['math_score', 'Math Score', 0, 100],
              ['physics_score', 'Physics Score', 0, 100],
              ['chemistry_score', 'Chemistry Score', 0, 100],
              ['biology_score', 'Biology Score', 0, 100],
              ['cs_score', 'CS / Coding Score', 0, 100],
              ['problem_solving', 'Problem Solving (1-10)', 1, 10]
            ].map(([k, label, minVal, maxVal]) => (
              <div key={String(k)}>
                <label htmlFor={`profile-${k}`} className="block text-[11px] text-slate-400 mb-1">{label}</label>
                <input
                  id={`profile-${k}`}
                  type="number"
                  step={k === 'problem_solving' ? '0.5' : '0.1'}
                  min={Number(minVal)}
                  max={Number(maxVal)}
                  value={form[k as keyof typeof form] as number}
                  onChange={(e) => setForm({ ...form, [k as string]: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
                />
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-higher-ed" className="block text-xs text-slate-300 mb-1.5">Higher Education Goal</label>
              <select
                id="profile-higher-ed"
                value={form.higher_ed_preference}
                onChange={(e) => setForm({ ...form, higher_ed_preference: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="B.Tech / Engineering">B.Tech / Engineering</option>
                <option value="MBBS / Allied Health">MBBS / Biotechnology / Allied Health</option>
                <option value="B.Sc / Research / Data">B.Sc / Research / Data Science</option>
                <option value="BBA / B.Com / Finance / Law">BBA / B.Com / Finance / Integrated Law</option>
                <option value="Postgraduate M.Tech / MBA / MS">Postgraduate M.Tech / MBA / MS / MD</option>
              </select>
            </div>
            <div>
              <label htmlFor="profile-budget" className="block text-xs text-slate-300 mb-1.5">Max Annual Tuition Budget (₹ Lakhs/yr)</label>
              <input
                id="profile-budget"
                type="number"
                step="0.1"
                min={0.1}
                max={50}
                value={form.budget_lpa_max}
                onChange={(e) => setForm({ ...form, budget_lpa_max: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-skills" className="block text-xs text-slate-300 mb-1.5">Skills (comma-separated)</label>
              <input
                id="profile-skills"
                type="text"
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="profile-locations" className="block text-xs text-slate-300 mb-1.5">Preferred States (comma-separated)</label>
              <input
                id="profile-locations"
                type="text"
                value={form.locationsText}
                onChange={(e) => setForm({ ...form, locationsText: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button3D
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </Button3D>
          </div>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="mt-6 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-sky-400" />
          Account Security — Change Password
        </h2>
        {pwdMsg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{pwdMsg}</div>}
        {pwdErr && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{pwdErr}</div>}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-cur-pwd" className="block text-xs text-slate-300 mb-1.5">Current Password</label>
            <input
              id="profile-cur-pwd"
              type="password"
              required
              minLength={4}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            />
          </div>
          <div>
            <label htmlFor="profile-new-pwd" className="block text-xs text-slate-300 mb-1.5">New Password (min 8 characters)</label>
            <input
              id="profile-new-pwd"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min 8 characters)"
              className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button3D
            type="submit"
            disabled={pwdSaving}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            {pwdSaving ? 'Updating Password...' : 'Update Password'}
          </Button3D>
        </div>
      </form>
    </PageTransition>
  );
}
