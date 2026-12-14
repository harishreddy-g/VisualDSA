import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  ChevronDown,
  Code2,
  Home,
  Layers,
  LogOut,
  Map,
  Menu,
  PanelRight,
  X,
} from 'lucide-react';

import { ToastProvider } from './context/ToastContext';
import { AccessProvider, useAccess } from './context/AccessContext';
import AuthPage from './pages/AuthPage';
import CheatsheetPage from './pages/CheatsheetPage';
import DashboardPage from './pages/DashboardPage';
import GraphVisualizer from './pages/GraphVisualizer';
import HomePage from './pages/HomePage';
import LinkedListVisualizer from './pages/LinkedListVisualizer';
import NotFoundPage from './pages/NotFoundPage';
import ProblemsPage from './pages/ProblemsPage';
import QueueVisualizer from './pages/QueueVisualizer';
import RoadmapPage from './pages/RoadmapPage';
import SearchingPage from './pages/SearchingPage';
import SortingPage from './pages/SortingPage';
import SortingVisualizerPage from './pages/SortingVisualizerPage';
import StackVisualizer from './pages/StackVisualizer';
import StackLessonPage from './pages/StackLessonPage';
import { arraysLesson, stackLesson, twoPointersLesson } from './data/guidedLessons';
import { syncAccountProgress } from './utils/learningProgress';
import StudyPlansPage from './pages/StudyPlansPage';
import TreeVisualizer from './pages/TreeVisualizer';
import VisualizerLabPage from './pages/VisualizerLabPage';
import AiAssistant from './components/AiAssistant';

const ArraysHashingLessonPage = lazy(() => import('./pages/ArraysHashingLessonPage'));
const TwoPointersLessonPage = lazy(() => import('./pages/TwoPointersLessonPage'));
const AlgorithmLessonPage = lazy(() => import('./pages/AlgorithmLessonPage'));
const ProblemDetailPage = lazy(() => import('./pages/ProblemDetailPage'));
const Studio = lazy(() => import('./studio/Studio'));

const primaryNav = [
  { to: '/', label: 'Today', icon: Home, exact: true },
  { to: '/roadmap', label: 'Roadmap', icon: Map },
  { to: '/problems', label: 'Problems', icon: Code2 },
];

const visualizerLinks = [
  { to: '/study-plans', label: 'Study plans' },
  { to: '/cheatsheet', label: 'Cheatsheet' },
  { to: '/visualizers', label: 'Visualizer Lab' },
  { to: '/studio', label: 'Guided practice tools' },
  { to: '/studio/lab', label: 'Real-world DSA Lab' },
];

function VisualizerDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  const isActive = visualizerLinks.some(item => location.pathname.startsWith(item.to));

  useEffect(() => {
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((value) => !value)}
        className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition ${
          isActive ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
        }`}
      >
        Explore
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-lg border border-slate-800 bg-slate-950 shadow-2xl shadow-black/40"
          >
            {visualizerLinks.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive: active }) =>
                  `block px-4 py-2.5 text-sm transition ${
                    active ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  if (!token) {
    return (
      <Link
        to="/auth"
        className="flex h-9 items-center rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-500/40"
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-sm text-slate-100 transition hover:border-slate-700"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-400 text-xs font-bold text-slate-950">
          {user.name?.[0]?.toUpperCase() || 'U'}
        </span>
        <span className="hidden max-w-[110px] truncate sm:block">{user.name || 'User'}</span>
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-lg border border-slate-800 bg-slate-950 shadow-2xl shadow-black/40"
          >
            <div className="border-b border-slate-800 px-4 py-3">
              <p className="text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            {[
              { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
              { to: '/roadmap', label: 'Roadmap', icon: Map },
            ].map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-900 hover:text-white"
              >
                <Icon size={14} />
                {label}
              </NavLink>
            ))}
            <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10">
              <LogOut size={14} />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function App() {
  return <ToastProvider><AccessProvider><AppShell /></AccessProvider></ToastProvider>;
}

function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  useEffect(() => {
    const warn = () => setStorageWarning(true);
    window.addEventListener('studio-storage-error', warn);
    return () => window.removeEventListener('studio-storage-error', warn);
  }, []);
  const [, refreshProgress] = useState(0);
  const location = useLocation();
  const isWorkspace = location.pathname.startsWith('/problems/');
  const { token } = useAccess();

  useEffect(() => {
    if (!token) return undefined;
    let mounted = true;
    let syncing = false;
    const syncProgress = async () => {
      if (syncing || localStorage.getItem('token') !== token) return;
      syncing = true;
      try {
        await syncAccountProgress();
      } catch {
        // The browser copy is still available. Retry when the learner returns.
      } finally {
        syncing = false;
        if (mounted) refreshProgress((version) => version + 1);
      }
    };
    syncProgress();
    window.addEventListener('online', syncProgress);
    window.addEventListener('focus', syncProgress);
    return () => {
      mounted = false;
      window.removeEventListener('online', syncProgress);
      window.removeEventListener('focus', syncProgress);
    };
  }, [token]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <header className="site-header sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
          <nav className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 lg:px-6">
            <Link to="/" className="brand flex items-center font-black text-white">
              <img src="/favicon.svg" width="44" height="44" alt="" />
              VisualDSA
            </Link>

            <div className="primary-nav hidden items-center lg:flex">
              {primaryNav.map(({ to, label, exact }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={exact}
                  className={({ isActive }) =>
                    `flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition ${
                      isActive ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <VisualizerDropdown />
            </div>

            <div className="account-nav flex items-center gap-2">
              <Link
                to="/dashboard"
                className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-500/40 md:flex"
              >
                <BarChart3 size={15} />
                Dashboard
              </Link>
              <UserMenu />
              <button
                onClick={() => setMenuOpen((value) => !value)}
                className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:text-white lg:hidden"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X size={16} /> : <Menu size={16} />}
              </button>
            </div>
          </nav>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="max-h-[78vh] overflow-y-auto border-t border-slate-800 bg-slate-950 lg:hidden"
              >
                <div className="space-y-1 p-4">
                  {[...primaryNav, { to: '/dashboard', label: 'Dashboard', icon: BarChart3 }].map(({ to, label, icon: Icon, exact }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={exact}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-4 py-3 text-sm ${
                          isActive ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-300'
                        }`
                      }
                    >
                      <Icon size={16} />
                      {label}
                    </NavLink>
                  ))}
                  <div className="my-2 border-t border-slate-800 pt-2">
                    <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Explore</p>
                    {visualizerLinks.map(({ to, label }) => (
                      <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm ${
                            isActive ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-300'
                          }`
                        }
                      >
                        <Layers size={15} />
                        {label}
                      </NavLink>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        <main className={isWorkspace ? 'mx-auto max-w-[1600px] px-4 py-4 lg:px-6' : 'mx-auto max-w-7xl px-4 py-6 lg:px-8'}>
          {storageWarning && <p role="alert" className="p-3 text-amber-200">Could not save studio history. Check your browser storage.</p>}
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<PageFrame><HomePage /></PageFrame>} />
              <Route path="/studio/:mode?/:slug?" element={<PageFrame><Suspense fallback={<p role="status">Loading practice studio…</p>}><Studio /></Suspense></PageFrame>} />
              <Route path="/learning" element={<Navigate to="/roadmap" replace />} />
              <Route path="/roadmap" element={<PageFrame><RoadmapPage /></PageFrame>} />
              <Route path={arraysLesson.path} element={<PageFrame>
                <Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading lesson…</p>}>
                  <ArraysHashingLessonPage />
                </Suspense>
              </PageFrame>} />
              <Route path={twoPointersLesson.path} element={<PageFrame>
                <Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading lesson…</p>}>
                  <TwoPointersLessonPage />
                </Suspense>
              </PageFrame>} />
              <Route path={stackLesson.path} element={<PageFrame><StackLessonPage /></PageFrame>} />
              <Route path="/learn/:lessonId/:exerciseSlug?" element={<PageFrame>
                <Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading lesson…</p>}>
                  <AlgorithmLessonPage />
                </Suspense>
              </PageFrame>} />
              <Route path="/practice" element={<Navigate to="/problems" replace />} />
              <Route path="/problems" element={<PageFrame><ProblemsPage /></PageFrame>} />
              <Route path="/problems/:slug" element={<Suspense fallback={<p role="status" className="text-sm text-slate-300">Loading problem…</p>}><ProblemDetailPage /></Suspense>} />
              <Route path="/study-plans" element={<PageFrame><StudyPlansPage /></PageFrame>} />
              <Route path="/dashboard" element={<PageFrame><DashboardPage /></PageFrame>} />
              <Route path="/cheatsheet" element={<PageFrame><CheatsheetPage /></PageFrame>} />
              <Route path="/visualizers" element={<PageFrame><VisualizerLabPage /></PageFrame>} />
              <Route path="/visualizers/sorting" element={<PageFrame><SortingPage /></PageFrame>} />
              <Route path="/visualizers/sorting/:algorithm" element={<SortingVisualizerPage />} />
              <Route path="/visualizers/searching" element={<PageFrame><SearchingPage /></PageFrame>} />
              <Route path="/visualizers/linked-list" element={<PageFrame><LinkedListVisualizer /></PageFrame>} />
              <Route path="/visualizers/stack" element={<PageFrame><StackVisualizer /></PageFrame>} />
              <Route path="/visualizers/queue" element={<PageFrame><QueueVisualizer /></PageFrame>} />
              <Route path="/visualizers/trees" element={<PageFrame><TreeVisualizer /></PageFrame>} />
              <Route path="/visualizers/graphs" element={<PageFrame><GraphVisualizer /></PageFrame>} />
              <Route path="/sorting" element={<Navigate to="/visualizers/sorting" replace />} />
              <Route path="/searching" element={<Navigate to="/visualizers/searching" replace />} />
              <Route path="/linked-list" element={<Navigate to="/visualizers/linked-list" replace />} />
              <Route path="/stack" element={<Navigate to="/visualizers/stack" replace />} />
              <Route path="/queue" element={<Navigate to="/visualizers/queue" replace />} />
              <Route path="/trees" element={<Navigate to="/visualizers/trees" replace />} />
              <Route path="/graphs" element={<Navigate to="/visualizers/graphs" replace />} />
              <Route path="/modules" element={<Navigate to="/visualizers" replace />} />
              <Route path="/leaderboard" element={<Navigate to="/dashboard" replace />} />
              <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
              <Route path="/auth" element={<PageFrame><AuthPage /></PageFrame>} />
              <Route path="*" element={<PageFrame><NotFoundPage /></PageFrame>} />
            </Routes>
          </AnimatePresence>
        </main>
        {!isWorkspace && <AiAssistant key={location.pathname} />}
      </div>
  );
}

function PageFrame({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
    >
      {children}
    </motion.div>
  );
}

export default App;
