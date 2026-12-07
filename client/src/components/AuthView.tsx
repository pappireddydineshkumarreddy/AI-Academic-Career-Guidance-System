import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  Map,
  Rocket,
  ShieldCheck,
  Target,
  TrendingUp,
  User,
  UserPlus,
  Users
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { Button3D, FloatingAmbientParticles } from './MotionPrimitives';

const HANDLES = [
  { icon: GraduationCap, label: 'Academic\nGuidance', color: 'text-sky-300', to: '/guidance' },
  { icon: Briefcase, label: 'Career\nRecommendation', color: 'text-violet-300', to: '/prediction' },
  { icon: Building2, label: 'College\nSuggestion', color: 'text-cyan-300', to: '/colleges' },
  { icon: Map, label: 'Career\nRoadmap', color: 'text-fuchsia-300', to: '/roadmap' }
];

const OBJECTIVES = [
  { icon: Target, label: 'ML Predictor', title: 'Random Forest Career Fit', color: 'text-fuchsia-300', to: '/prediction' },
  { icon: TrendingUp, label: 'Career Compare', title: 'Career Comparison & Analytics', color: 'text-sky-300', to: '/comparison' },
  { icon: Users, label: 'AI Counselor', title: 'Gemini AI Counselor', color: 'text-violet-300', to: '/counselor' },
  { icon: Rocket, label: 'Full Overview', title: 'Explore CareerAI Overview', color: 'text-cyan-300', to: '/overview' }
];

const BACKGROUNDS = [
  'radial-gradient(ellipse 55% 50% at 18% 18%, rgba(79, 70, 229, 0.24), transparent 72%), radial-gradient(ellipse 50% 45% at 85% 82%, rgba(6, 182, 212, 0.18), transparent 72%)',
  'radial-gradient(ellipse 55% 50% at 78% 18%, rgba(147, 51, 234, 0.22), transparent 72%), radial-gradient(ellipse 50% 45% at 22% 82%, rgba(56, 189, 248, 0.18), transparent 72%)'
];

export default function AuthView() {
  const { login, register, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reduce = useReducedMotion();

  const initialView = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialPortal = searchParams.get('portal') === 'admin' ? 'admin' : 'student';
  const [portal, setPortal] = useState<'student' | 'admin'>(initialPortal);
  const [view, setView] = useState<'login' | 'register' | 'forgot'>(initialView);
  const [bgIndex, setBgIndex] = useState(0);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [gradeLevel, setGradeLevel] = useState('12th');
  const [stream, setStream] = useState('MPC');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);

  useEffect(() => {
    authApi
      .health()
      .then((d) => {
        if (d && typeof d.demo_enabled === 'boolean') setDemoEnabled(d.demo_enabled);
      })
      .catch(() => setDemoEnabled(false));
  }, []);

  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => {
      setBgIndex((i) => (i + 1) % BACKGROUNDS.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [reduce]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (view === 'login') {
        const loggedUser = await login(identifier, password, portal, rememberMe);
        navigate(loggedUser.role === 'admin' ? '/admin' : '/overview');
      } else if (view === 'register') {
        await register({
          name,
          username: username || email.split('@')[0],
          email,
          password,
          grade_level: gradeLevel,
          stream
        });
        navigate('/overview');
      } else {
        const res = await authApi.forgotPassword({ identifier, new_password: newPassword });
        setNotice(res.message);
        setPassword('');
        setNewPassword('');
        setView('login');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (targetPortal: 'student' | 'admin') => {
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await loginDemo(targetPortal);
      navigate(loggedUser.role === 'admin' ? '/admin' : '/overview');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden bg-[#06081a] text-white flex items-center justify-center px-4 py-5 sm:px-8 lg:px-12 transition-all duration-1000"
      style={{
        backgroundImage: BACKGROUNDS[bgIndex],
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat'
      }}
    >
      <FloatingAmbientParticles />
      {/* Luminous Cosmic Top & Bottom Aurora Waves matching reference */}
      <svg className="pointer-events-none absolute -top-4 left-0 w-full h-72 opacity-90" viewBox="0 0 1440 280" fill="none" preserveAspectRatio="none">
        <defs>
          <linearGradient id="topWave" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="45%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <filter id="waveGlowTop" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path d="M-80,10 C160,165 440,-20 790,78 C1100,165 1290,10 1520,70" stroke="url(#topWave)" strokeWidth="4" opacity="0.4" filter="url(#waveGlowTop)" />
        <path d="M-60,30 C220,160 420,-40 760,90 C1060,200 1240,20 1500,80" stroke="url(#topWave)" strokeWidth="2.2" opacity="0.82" />
        <path d="M-40,70 C240,190 460,-10 780,120 C1100,220 1280,50 1500,110" stroke="url(#topWave)" strokeWidth="1.2" opacity="0.48" />
      </svg>

      <svg className="pointer-events-none absolute bottom-0 left-0 w-full h-60 opacity-90" viewBox="0 0 1440 240" fill="none" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bottomWave" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <filter id="waveGlowBottom" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path d="M-60,165 C270,35 560,215 910,112 C1150,40 1310,150 1520,55" stroke="url(#bottomWave)" strokeWidth="5.5" opacity="0.38" filter="url(#waveGlowBottom)" />
        <path d="M-50,150 C260,30 560,200 900,100 C1140,30 1300,140 1500,60" stroke="url(#bottomWave)" strokeWidth="2.8" opacity="0.85" />
        <path d="M-50,175 C280,60 580,210 920,120 C1160,55 1320,165 1500,90" stroke="url(#bottomWave)" strokeWidth="1.4" opacity="0.52" />
        <path d="M-50,195 C310,95 600,225 950,145 C1180,82 1340,185 1500,118" stroke="url(#bottomWave)" strokeWidth="0.9" opacity="0.35" />
      </svg>

      <div className="relative z-10 w-full max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Hero matching 2nd Login Page Screenshot — Interactive Navigation */}
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduce ? 0 : 0.45 }}
          className="lg:col-span-7 flex flex-col items-center text-center space-y-3.5"
        >
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-sky-300 shadow-[0_0_18px_rgba(99,102,241,0.45)]">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">AI-Powered</span>
            </div>
            <h1 className="text-2xl sm:text-[34px] font-extrabold tracking-tight leading-tight">
              <span className="text-white">Academic &amp; Career</span>
              <br />
              <span className="bg-gradient-to-r from-fuchsia-400 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                Guidance System
              </span>
            </h1>
            <div className="w-44 h-[3px] mx-auto rounded-full bg-gradient-to-r from-transparent via-violet-400 to-cyan-400 opacity-85" />
          </div>

          <button
            type="button"
            onClick={() => navigate('/overview')}
            aria-label="Explore CareerAI Platform Overview"
            title="Explore CareerAI Platform Overview"
            className="relative w-full max-w-[410px] mx-auto group cursor-pointer focus:outline-none py-1"
          >
            <div className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.34),rgba(56,189,248,0.14)_46%,transparent_72%)] blur-xl" />
            <img
              src="/images/students/login-center.webp"
              width={720}
              height={480}
              loading="eager"
              decoding="async"
              alt="AI Academic and Career Intelligence Illustration"
              className="relative w-full h-44 sm:h-52 object-contain mx-auto mix-blend-screen brightness-110 contrast-115 select-none group-hover:scale-[1.02] transition-transform duration-300"
              style={{
                maskImage: 'radial-gradient(ellipse 68% 66% at 50% 52%, black 38%, rgba(0,0,0,0.45) 64%, transparent 86%)',
                WebkitMaskImage: 'radial-gradient(ellipse 68% 66% at 50% 52%, black 38%, rgba(0,0,0,0.45) 64%, transparent 86%)'
              }}
            />
          </button>

          {/* Quick Start Modules */}
          <div className="w-full max-w-lg space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-indigo-400/50 to-indigo-400/80" />
              <span className="text-sm font-bold tracking-wide text-white">Start Exploring</span>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent via-indigo-400/50 to-indigo-400/80" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {HANDLES.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.label}
                    type="button"
                    onClick={() => navigate(item.to)}
                    whileHover={
                      reduce
                        ? undefined
                        : {
                            y: -5,
                            scale: 1.035,
                            boxShadow: '0 14px 28px -8px rgba(34, 211, 238, 0.32)'
                          }
                    }
                    whileTap={reduce ? undefined : { scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                    className="group relative rounded-xl bg-[#0e1334]/85 border border-indigo-400/35 shadow-[0_6px_22px_rgba(30,27,75,0.6)] hover:border-cyan-400 transition px-2.5 py-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-300/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Icon className={`w-4 h-4 ${item.color}`} />
                    </div>
                    <span className="text-[11px] font-medium text-slate-200 group-hover:text-white whitespace-pre-line leading-tight">
                      {item.label}
                    </span>
                    <ArrowRight className="w-3 h-3 text-cyan-300 absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Core AI Tools */}
          <div className="w-full max-w-lg space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-indigo-400/50 to-indigo-400/80" />
              <span className="text-sm font-bold tracking-wide text-white">Core AI Tools</span>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent via-indigo-400/50 to-indigo-400/80" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {OBJECTIVES.map((obj) => {
                const Icon = obj.icon;
                return (
                  <motion.button
                    key={obj.title}
                    type="button"
                    aria-label={obj.title}
                    title={obj.title}
                    onClick={() => navigate(obj.to)}
                    whileHover={reduce ? undefined : { y: -3, scale: 1.04 }}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                    className="min-h-[46px] px-2.5 py-2 rounded-xl bg-[#0e1334]/85 border border-indigo-400/35 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(34,211,238,0.28)] transition flex items-center justify-center gap-1.5 shadow-[0_4px_18px_rgba(30,27,75,0.55)] cursor-pointer"
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${obj.color}`} />
                    <span className="text-[11px] font-medium text-slate-200 truncate">{obj.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Right Glassmorphic Card */}
        <motion.div
          initial={reduce ? false : { opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduce ? 0 : 0.45 }}
          className="lg:col-span-5 flex justify-center lg:justify-end"
        >
          <div className="relative w-full max-w-[410px] rounded-[24px] bg-[#0b0f2c]/85 backdrop-blur-xl border border-indigo-400/40 shadow-[0_0_55px_rgba(79,70,229,0.35)] p-7 sm:p-8">
            <div className="pointer-events-none absolute -top-px left-10 right-10 h-[2px] bg-gradient-to-r from-transparent via-violet-400 to-cyan-400 opacity-85" />

            {/* Portal Switcher (Student Login / Admin Login) */}
            <div className="grid grid-cols-2 p-1 rounded-full bg-[#06081a]/90 border border-indigo-400/20 mb-5">
              <button
                type="button"
                onClick={() => {
                  setPortal('student');
                  setError('');
                }}
                className={`py-2.5 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  portal === 'student'
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Student Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortal('admin');
                  if (view === 'register') setView('login');
                  setError('');
                }}
                className={`py-2.5 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  portal === 'admin'
                    ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Login
              </button>
            </div>

            <div className="flex justify-center mb-3">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-600/35 to-indigo-600/35 border border-violet-400/60 shadow-[0_0_28px_rgba(139,92,246,0.55)] flex items-center justify-center">
                {portal === 'admin' ? (
                  <ShieldCheck className="w-8 h-8 text-fuchsia-200" />
                ) : (
                  <GraduationCap className="w-8 h-8 text-violet-200" />
                )}
              </div>
            </div>

            <div className="text-center mb-5">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {view === 'login' ? 'Welcome Back' : view === 'register' ? 'Create Account' : 'Reset Password'}
              </h2>
              <p className="text-xs text-slate-300/80 mt-1">
                {view === 'login'
                  ? portal === 'admin'
                    ? 'Sign in to Super Admin Panel'
                    : 'Sign in to your account'
                  : view === 'register'
                    ? 'Register for CareerAI Guidance'
                    : 'Enter your username/email and new password'}
              </p>
            </div>

            {error && (
              <div role="alert" aria-live="assertive" className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" aria-live="polite" className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-xs">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {view === 'register' && (
                <>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      aria-label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      aria-label="Username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Username"
                      className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-xs text-white placeholder:text-slate-400 focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      aria-label="Email Address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-xs text-white placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      aria-label="Academic Grade Stage"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-xs text-white focus:outline-none"
                    >
                      <option value="10th">After Class 10th</option>
                      <option value="12th">Class 12th / Inter</option>
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Graduate">Graduate</option>
                    </select>
                    <select
                      aria-label="Academic Stream"
                      value={stream}
                      onChange={(e) => setStream(e.target.value)}
                      className="w-full min-w-0 px-3 py-2.5 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-xs text-white focus:outline-none"
                    >
                      <option value="MPC">MPC Stream</option>
                      <option value="BiPC">BiPC Stream</option>
                      <option value="MEC">MEC Stream</option>
                      <option value="CEC">CEC Stream</option>
                      <option value="Humanities">Humanities</option>
                      <option value="Diploma">Diploma</option>
                    </select>
                  </div>
                </>
              )}

              {view !== 'register' && (
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    aria-label={portal === 'admin' ? 'Admin Username or Email' : 'Username or Email'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={portal === 'admin' ? 'Admin Username or Email' : 'Username'}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              )}

              {view !== 'forgot' ? (
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={view === 'register' ? 8 : 4}
                    aria-label="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={view === 'register' ? 'Password (min 8 characters)' : 'Password'}
                    className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-1.5 top-1.5 p-2 rounded-lg text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    aria-label="New Password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password (min 8 chars)"
                    className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#10163b]/80 border border-indigo-400/25 focus:border-cyan-400 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-1.5 top-1.5 p-2 rounded-lg text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              )}

              {view === 'login' && (
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300 select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
                    />
                    Remember me
                  </label>
                  {demoEnabled ? (
                    <button
                      type="button"
                      onClick={() => {
                        setView('forgot');
                        setError('');
                        setNotice('');
                      }}
                      className="text-sky-400 hover:text-cyan-300 font-medium"
                    >
                      Forgot password?
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">Admin reset required in prod</span>
                  )}
                </div>
              )}

              <Button3D
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400 hover:brightness-110 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_6px_25px_rgba(139,92,246,0.45)]"
              >
                <LogIn className="w-4 h-4" />
                {submitting
                  ? 'Please wait...'
                  : view === 'login'
                    ? portal === 'admin'
                      ? 'Sign In (Admin)'
                      : 'Sign In'
                    : view === 'register'
                      ? 'Create New Account'
                      : 'Update Password'}
              </Button3D>
            </form>

            {view === 'login' ? (
              <>
                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-indigo-300/15" />
                  <span className="text-xs text-slate-400">or</span>
                  <div className="h-px flex-1 bg-indigo-300/15" />
                </div>

                {portal === 'student' && (
                  <Button3D
                    type="button"
                    onClick={() => {
                      setView('register');
                      setError('');
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#11173b]/75 hover:bg-[#171f4f] border border-indigo-400/35 text-slate-100 font-medium text-sm flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4 text-sky-300" />
                    Create New Account
                  </Button3D>
                )}

                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                  {demoEnabled ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDemo('student')}
                        disabled={submitting}
                        className="text-cyan-300/90 hover:text-cyan-200 underline underline-offset-2"
                      >
                        Demo Student
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDemo('admin')}
                        disabled={submitting}
                        className="text-fuchsia-300/90 hover:text-fuchsia-200 underline underline-offset-2"
                      >
                        Demo Admin
                      </button>
                    </>
                  ) : (
                    <span className="text-[10px] text-slate-500">Protected Portal Access</span>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/overview')}
                    className="text-slate-300 hover:text-white inline-flex items-center gap-1"
                  >
                    Explore <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    setError('');
                  }}
                  className="text-xs text-cyan-300 hover:text-white font-semibold"
                >
                  ← Back to Sign In
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
