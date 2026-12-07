import {
  Award,
  BarChart2,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Columns2,
  Compass,
  Cpu,
  FileText,
  FolderGit2,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Route,
  Search,
  Settings,
  ShieldCheck,
  User,
  X
} from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FloatingChatbot from './FloatingChatbot';

type NavEntry = {
  to: string;
  label: string;
  icon: typeof LayoutGrid;
  badge?: string;
  group: string;
};

const STUDENT_NAV: NavEntry[] = [
  { to: '/overview', label: 'Overview', icon: LayoutGrid, group: 'Assessment & Profile' },
  { to: '/profile', label: 'Profile', icon: User, group: 'Assessment & Profile' },
  { to: '/prediction', label: 'Career Prediction', icon: Cpu, badge: 'ML', group: 'Assessment & Profile' },
  { to: '/counselor', label: 'AI Counselor', icon: MessageSquare, badge: 'Gemini', group: 'Assessment & Profile' },
  { to: '/guidance', label: 'Academic Guidance', icon: Compass, group: 'Explore Education' },
  { to: '/careers', label: 'Career Domains', icon: Briefcase, badge: '12', group: 'Explore Education' },
  { to: '/courses', label: 'Courses', icon: GraduationCap, group: 'Explore Education' },
  { to: '/course-comparison', label: 'Course Comparison', icon: Columns2, group: 'Explore Education' },
  { to: '/projects-internships', label: 'Projects & Internships', icon: FolderGit2, group: 'Explore Education' },
  { to: '/colleges', label: 'Colleges', icon: Building2, badge: '500+', group: 'Explore Education' },
  { to: '/comparison', label: 'Career Comparison', icon: Columns2, group: 'Explore Education' },
  { to: '/exams', label: 'Entrance Exams', icon: CalendarClock, group: 'Admissions, Aid & Tracker' },
  { to: '/scholarships', label: 'Scholarships & Fees', icon: Award, group: 'Admissions, Aid & Tracker' },
  { to: '/applications', label: 'App Tracker', icon: ClipboardList, group: 'Admissions, Aid & Tracker' },
  { to: '/deadlines', label: 'Deadline Reminders', icon: Bell, group: 'Admissions, Aid & Tracker' },
  { to: '/skillgap', label: 'Skill Gap Analysis', icon: BarChart2, group: 'Roadmaps & Support' },
  { to: '/roadmap', label: 'Career Roadmap', icon: Route, group: 'Roadmaps & Support' },
  { to: '/resume-interview', label: 'Resume & Mock Interview', icon: FileText, group: 'Roadmaps & Support' },
  { to: '/saved', label: 'Saved Items', icon: Bookmark, group: 'Roadmaps & Support' },
  { to: '/support', label: 'Support & Feedback', icon: HelpCircle, group: 'Roadmaps & Support' }
];

const PUBLIC_NAV = [
  { to: '/prediction', label: 'AI Prediction', icon: Cpu },
  { to: '/guidance', label: 'Guidance', icon: Compass },
  { to: '/exams', label: 'Exams', icon: CalendarClock },
  { to: '/scholarships', label: 'Scholarships', icon: Award },
  { to: '/courses', label: 'Courses', icon: GraduationCap },
  { to: '/colleges', label: '500+ Colleges', icon: Building2 },
  { to: '/counselor', label: 'AI Counselor', icon: MessageSquare }
];

export default function Layout({
  collegeSearch,
  onCollegeSearch,
  children
}: {
  collegeSearch: string;
  onCollegeSearch: (v: string) => void;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const navItems: NavEntry[] =
    user?.role === 'admin'
      ? [
          { to: '/admin', label: 'Super Admin Panel', icon: ShieldCheck, badge: 'Admin', group: 'Administration' },
          ...STUDENT_NAV.filter((n) => !['/profile', '/saved', '/support', '/skillgap', '/applications'].includes(n.to))
        ]
      : STUDENT_NAV;

  const groupedNav = navItems.reduce<Array<{ group: string; items: NavEntry[] }>>((acc, item) => {
    const existing = acc.find((g) => g.group === item.group);
    if (existing) existing.items.push(item);
    else acc.push({ group: item.group, items: [item] });
    return acc;
  }, []);

  const initial = (user?.name || 'S').trim().charAt(0).toUpperCase();

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate('/colleges');
  };

  return (
    <div className="min-h-screen bg-[#070b20] text-slate-100 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-sky-400 focus:text-slate-950 focus:font-bold focus:text-xs focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Left Sidebar when logged in (CareerAI PRO) */}
      {user && (
        <aside
          className={`hidden lg:flex flex-col justify-between bg-[#0c102b] border-r border-indigo-950/80 sticky top-0 h-screen transition-all duration-200 ${
            collapsed ? 'w-[76px]' : 'w-64'
          }`}
        >
          <div className="flex flex-col min-h-0 flex-1">
            <div className="h-16 px-4 flex items-center justify-between border-b border-indigo-950/70 shrink-0">
              <button
                type="button"
                aria-label="Go to CareerAI Overview"
                onClick={() => navigate('/overview')}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-600/25 shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                {!collapsed && (
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-bold text-base tracking-tight text-white">
                      Career<span className="text-sky-400">AI</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/25 text-indigo-300 border border-indigo-400/30">
                      PRO
                    </span>
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label="Toggle sidebar"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            </div>

            <nav aria-label="Primary sidebar navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
              {groupedNav.map((section) => (
                <div key={section.group} className="space-y-1">
                  {!collapsed && (
                    <div className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {section.group}
                    </div>
                  )}
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition ${
                            isActive
                              ? 'bg-indigo-600/25 text-white border border-indigo-500/35 shadow-sm'
                              : 'text-slate-300/85 hover:text-white hover:bg-white/5 border border-transparent'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className="flex items-center gap-3 min-w-0">
                              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                              {!collapsed && <span className="truncate">{item.label}</span>}
                            </span>
                            {!collapsed && item.badge && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800/90 text-slate-300 border border-slate-700/80 shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="p-3 border-t border-indigo-950/70 shrink-0">
            <div className="flex items-center justify-between gap-2 px-2 py-2 rounded-xl bg-[#090d22] border border-indigo-950/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  {initial}
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{user.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                  </div>
                )}
              </div>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#0c102b] border-r border-indigo-950 p-4 flex flex-col justify-between z-10 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-sky-400" />
                  <span className="font-bold text-white">CareerAI PRO</span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav aria-label="Mobile navigation" className="space-y-3">
                {user ? (
                  groupedNav.map((section) => (
                    <div key={section.group} className="space-y-1">
                      <div className="px-3 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {section.group}
                      </div>
                      {section.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) =>
                              `w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium ${
                                isActive ? 'bg-indigo-600/30 text-white' : 'text-slate-300 hover:bg-white/5'
                              }`
                            }
                          >
                            <span className="flex items-center gap-3">
                              <Icon className="w-4 h-4" />
                              {item.label}
                            </span>
                          </NavLink>
                        );
                      })}
                    </div>
                  ))
                ) : (
                  PUBLIC_NAV.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                            isActive ? 'bg-indigo-600/30 text-white' : 'text-slate-300 hover:bg-white/5'
                          }`
                        }
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </span>
                      </NavLink>
                    );
                  })
                )}
              </nav>
            </div>
            {user ? (
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
                className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-rose-300 bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/login');
                }}
                className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-white bg-indigo-600"
              >
                <LogIn className="w-4 h-4" />
                Sign In / Get Started
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-3 sm:px-6 bg-[#0d1230]/95 border-b border-indigo-950/80 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30 backdrop-blur-md">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] p-2 rounded-lg bg-slate-800/80 text-slate-200 inline-flex items-center justify-center shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Go to CareerAI Overview"
              onClick={() => navigate('/overview')}
              className="flex items-center gap-2.5 cursor-pointer text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-600/25 border border-blue-400/30 flex items-center justify-center text-sky-400">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white leading-none">
                  Career<span className="text-sky-400">AI</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
                  Academic &amp; Career Intelligence
                </div>
              </div>
            </button>

            {/* Public Top Nav matching Screenshots 1, 12 & 14 when browsing before login */}
            {!user && (
              <nav className="hidden lg:flex items-center gap-1 ml-4">
                {PUBLIC_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition ${
                          isActive
                            ? 'text-sky-300 border-b-2 border-cyan-400 bg-white/5'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`
                      }
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <form onSubmit={handleSearch} className="relative hidden md:block w-52 lg:w-60">
              <input
                type="text"
                aria-label="Search 500+ colleges"
                value={collegeSearch}
                onChange={(e) => onCollegeSearch(e.target.value)}
                placeholder="Search 500+ Colleges (Enter)..."
                className="w-full pl-3 pr-8 py-1.5 rounded-xl bg-[#151b3d] border border-indigo-900/70 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                aria-label="Search colleges"
                className="absolute right-2 top-1.5 p-0.5 text-slate-400 hover:text-white"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            {user ? (
              <>
                {user.role === 'student' && (
                  <button
                    type="button"
                    onClick={() => navigate('/deadlines')}
                    aria-label="Deadline reminders"
                    title="Deadline Reminders"
                    className="min-w-[38px] min-h-[38px] p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 inline-flex items-center justify-center"
                  >
                    <Bell className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/saved')}
                  aria-label="Saved items"
                  title="Saved Items"
                  className="min-w-[38px] min-h-[38px] p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 inline-flex items-center justify-center"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  aria-label="Profile and settings"
                  title="Profile & Settings"
                  className="hidden sm:inline-flex min-w-[38px] min-h-[38px] p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 items-center justify-center"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  aria-label="Open student profile"
                  className="min-h-[38px] flex items-center gap-2 px-1.5 sm:pl-1.5 sm:pr-3 py-1 rounded-full bg-[#151b3d] border border-indigo-900/70 hover:border-indigo-600"
                >
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-[11px] font-bold text-white flex items-center justify-center">
                    {initial}
                  </span>
                  <span className="text-xs font-medium text-slate-200 hidden sm:inline max-w-[100px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  aria-label="Sign Out"
                  title="Sign Out"
                  className="min-w-[38px] min-h-[38px] p-2 rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 inline-flex items-center justify-center"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="min-h-[38px] px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/login?mode=register')}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold shadow"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 overflow-x-clip pb-28 focus:outline-none">{children}</main>
        <FloatingChatbot />
      </div>
    </div>
  );
}
