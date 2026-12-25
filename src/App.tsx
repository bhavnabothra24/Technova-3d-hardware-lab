import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Box,
  ClipboardCheck,
  Cpu,
  Home,
  Info,
  LogIn,
  LogOut,
  MailCheck,
  Menu,
  MessageSquare,
  Pencil,
  Search,
  ShieldCheck,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import {
  HARDWARE_COMPONENTS,
  LEARNING_TOPICS,
  STUDENT_AVATAR_URL,
  type ComponentId,
} from './data/hardwareData';
import { api, type DashboardPayload } from './services/api';
import {
  buildEmptyDashboard,
  deleteQuizResultInDb,
  loadDashboardFromDb,
  loadSampleDemoDataInDb,
  recordComponentViewInDb,
  resetUserProgressInDb,
  saveAssemblyProgressInDb,
  saveQuizResultInDb,
  updateUserProfileInDb,
  upsertTopicProgressInDb,
} from './services/firestoreDb';
import { useAuth } from './context/AuthContext';
import { HomeDashboardPage, type NavSection } from './pages/HomeDashboardPage';
import { HardwareLabPage } from './pages/HardwareLabPage';
import { ComponentExplorerPage } from './pages/ComponentExplorerPage';
import { VirtualAssemblyPage } from './pages/VirtualAssemblyPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { QuizPage } from './pages/QuizPage';
import { ProgressPage } from './pages/ProgressPage';
import { AboutPage } from './pages/AboutPage';
import { AdminLogsPage } from './pages/AdminLogsPage';
import { EditProfileModal } from './components/EditProfileModal';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { AuthModal } from './components/AuthModal';
import { getAuthProviderType, type AuthFormMode } from './utils/authErrors';
import { recordActivityEvent, recordPageView } from './services/analyticsDb';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'lab3d', label: '3D Hardware Lab', icon: Box },
  { id: 'explorer', label: 'Component Explorer', icon: Cpu },
  { id: 'assembly', label: 'Virtual Assembly Lab', icon: Wrench },
  { id: 'tutor', label: 'AI Hardware Assistant', icon: MessageSquare },
  { id: 'quizzes', label: 'Learning Quizzes', icon: ClipboardCheck },
  { id: 'progress', label: 'My Learning Progress', icon: BarChart3 },
  { id: 'about', label: 'About TECHNOVA', icon: Info },
];

export default function App() {
  const {
    user,
    isAdmin,
    authReady,
    signingIn,
    authError,
    signInWithGoogle,
    resendVerificationEmail,
    refreshAuthUser,
    signOutUser,
    clearAuthError,
  } = useAuth();
  const isVerifiedUser = Boolean(user && user.emailVerified);

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global lab state synchronized with Firebase Cloud Firestore
  const [aiConfigured, setAiConfigured] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [selected3DComponent, setSelected3DComponent] = useState<ComponentId | null>(null);
  const [selectedExplorerComponent, setSelectedExplorerComponent] = useState<ComponentId>('cpu');
  const [explorerTab, setExplorerTab] = useState<'components' | 'compare' | 'dataflow'>('components');
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<string | null>(null);

  // Header search, notification drawers, and profile modal
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthFormMode>('login');
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  // Fetch server-side Gemini health status once
  useEffect(() => {
    api
      .getHealth()
      .then((h) => setAiConfigured(Boolean(h.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, []);

  const refreshDashboard = useCallback(async () => {
    if (!authReady) return;
    setLoadingDashboard(true);
    try {
      if (!user || !user.emailVerified) {
        setDashboard(buildEmptyDashboard(aiConfigured));
        return;
      }
      const data = await loadDashboardFromDb(user, aiConfigured);
      setDashboard(data);
    } catch (err) {
      console.error('Failed to load dashboard from Firestore:', err);
      setSyncNotice('Unable to sync your Cloud Firestore data right now.');
    } finally {
      setLoadingDashboard(false);
    }
  }, [authReady, user, aiConfigured]);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

  // Clear any sign-in banner once signed in and verified
  useEffect(() => {
    if (isVerifiedUser) {
      setSyncNotice(null);
      setVerifyFeedback(null);
      clearAuthError();
    }
  }, [isVerifiedUser, clearAuthError]);

  // Privacy-safe page view & visitor session tracking (throttled)
  useEffect(() => {
    if (!authReady) return;
    if (activeSection === 'admin' && !isAdmin) return;
    void recordPageView(activeSection, user);
  }, [authReady, activeSection, user, isAdmin]);

  // Redirect away from protected admin view if user signs out or lacks admin privileges
  useEffect(() => {
    if (authReady && activeSection === 'admin' && !isAdmin) {
      setActiveSection('home');
    }
  }, [authReady, activeSection, isAdmin]);

  // Close popovers on outside click
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const openAuthModal = useCallback(
    (mode: AuthFormMode = 'login') => {
      clearAuthError();
      setAuthModalMode(mode);
      setAuthModalOpen(true);
      setMobileMenuOpen(false);
    },
    [clearAuthError],
  );

  const requireAuth = useCallback(
    (actionLabel: string): boolean => {
      if (isVerifiedUser) return true;
      if (user && !user.emailVerified) {
        setSyncNotice(`Verify your email address to ${actionLabel} permanently in Cloud Firestore.`);
        setAuthModalMode('login');
        setAuthModalOpen(true);
        return false;
      }
      setSyncNotice(`Sign in or create an account to ${actionLabel} permanently in Cloud Firestore.`);
      setAuthModalMode('login');
      setAuthModalOpen(true);
      return false;
    },
    [isVerifiedUser, user],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { components: [], topics: [] };
    return {
      components: HARDWARE_COMPONENTS.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.shortName.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q),
      ).slice(0, 5),
      topics: LEARNING_TOPICS.filter(
        (t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q),
      ).slice(0, 4),
    };
  }, [searchQuery]);

  const handleGoogleSignIn = useCallback(async () => {
    const result = await signInWithGoogle();
    if (result.user) {
      setSyncNotice(null);
      setActiveSection('home');
      setMobileMenuOpen(false);
    }
  }, [signInWithGoogle]);

  const notifications = useMemo(() => {
    const list: Array<{ id: string; title: string; detail: string; action: () => void }> = [];
    const stats = dashboard?.stats;
    if (!user) {
      list.push({
        id: 'notif-signin',
        title: 'Cloud Sync Available',
        detail: 'Sign in with Email or Google to permanently save your quizzes, assembly steps, and AI tutor history.',
        action: () => {
          setNotificationsOpen(false);
          openAuthModal('login');
        },
      });
    } else if (!user.emailVerified) {
      list.push({
        id: 'notif-verify',
        title: 'Verify Your Email Address',
        detail: 'Confirm your inbox link to unlock permanent Cloud Firestore syncing.',
        action: () => {
          setNotificationsOpen(false);
          openAuthModal('login');
        },
      });
    }
    if (stats) {
      if (stats.assemblyCompletedSteps < 8) {
        list.push({
          id: 'notif-assembly',
          title: `Virtual Assembly: ${stats.assemblyCompletedSteps}/8 steps complete`,
          detail: 'Continue mounting hardware components to complete your virtual PC.',
          action: () => {
            setNotificationsOpen(false);
            setActiveSection('assembly');
          },
        });
      } else {
        list.push({
          id: 'notif-assembly-done',
          title: 'Virtual PC Assembly Completed',
          detail: 'All 8 build steps passed compatibility and POST verification.',
          action: () => {
            setNotificationsOpen(false);
            setActiveSection('lab3d');
          },
        });
      }

      if (stats.quizAttempts === 0) {
        list.push({
          id: 'notif-quiz',
          title: 'Take your first Hardware Quiz',
          detail: 'Test your CPU, RAM, and storage fundamentals and save your score.',
          action: () => {
            setNotificationsOpen(false);
            setActiveSection('quizzes');
          },
        });
      } else {
        list.push({
          id: 'notif-quiz-avg',
          title: `Quiz Average: ${stats.averageQuizScore}% across ${stats.quizAttempts} attempt(s)`,
          detail: 'View your detailed score trend inside My Learning Progress.',
          action: () => {
            setNotificationsOpen(false);
            setActiveSection('progress');
          },
        });
      }
    }
    return list;
  }, [dashboard, user, openAuthModal]);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const trackComponentView = (id: ComponentId) => {
    void recordActivityEvent({
      action: 'component_explored',
      route: activeSection,
      user,
      componentId: id,
    });
    if (!isVerifiedUser || !user) return;
    void recordComponentViewInDb(user.uid, id)
      .then(() => refreshDashboard())
      .catch((err) => console.error('Failed to record component view:', err));
  };

  const handleSelect3DComponent = (id: ComponentId | null) => {
    setSelected3DComponent(id);
    if (id) {
      trackComponentView(id);
    }
  };

  const handleInspectIn3D = (id: ComponentId) => {
    setSelected3DComponent(id);
    setActiveSection('lab3d');
    setMobileMenuOpen(false);
    trackComponentView(id);
  };

  const handleOpenExplorer = (id: ComponentId, tab: 'components' | 'compare' | 'dataflow' = 'components') => {
    setSelectedExplorerComponent(id);
    setExplorerTab(tab);
    setActiveSection('explorer');
    setMobileMenuOpen(false);
    trackComponentView(id);
  };

  const handleAskTutor = (prompt: string) => {
    setPendingTutorPrompt(prompt);
    setActiveSection('tutor');
    setMobileMenuOpen(false);
    void recordActivityEvent({
      action: 'ai_tutor_prompt',
      route: 'tutor',
      user,
    });
  };

  const handleUpdateTopicStatus = async (
    topicId: string,
    status: 'not_started' | 'in_progress' | 'completed',
  ) => {
    if (!requireAuth('update topic progress')) return;
    await upsertTopicProgressInDb(user!.uid, topicId, status);
    void recordActivityEvent({
      action: 'topic_studied',
      route: activeSection,
      user,
      topicId,
    });
    await refreshDashboard();
  };

  const handleSaveAssembly = async (nextSteps: number[]) => {
    if (!requireAuth('save assembly progress')) return;
    await saveAssemblyProgressInDb(user!.uid, nextSteps);
    void recordActivityEvent({
      action: 'assembly_step',
      route: 'assembly',
      user,
      topicId: 'topic-assembly',
    });
    await refreshDashboard();
  };

  const handleSaveQuizResult = async (
    topic: string,
    difficulty: string,
    score: number,
    totalQuestions: number,
  ) => {
    if (!requireAuth('save quiz results')) return;
    await saveQuizResultInDb(user!.uid, { topic, difficulty, score, totalQuestions, isDemo: false });
    void recordActivityEvent({
      action: 'quiz_completed',
      route: 'quizzes',
      user,
    });
    await refreshDashboard();
  };

  const handleDeleteQuizResult = async (quizId: string) => {
    if (!requireAuth('delete quiz results')) return;
    await deleteQuizResultInDb(user!.uid, quizId);
    await refreshDashboard();
  };

  const handleLoadSampleDemo = async () => {
    if (!requireAuth('load sample demo data')) return;
    await loadSampleDemoDataInDb(user!.uid);
    await refreshDashboard();
  };

  const handleResetProgress = async () => {
    if (!requireAuth('reset progress')) return;
    await resetUserProgressInDb(user!.uid);
    await refreshDashboard();
  };

  const handleSaveProfile = async (name: string, email: string) => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in and verify your email first to save your profile.');
    }
    const provider = getAuthProviderType((user.providerData ?? []).map((p) => p.providerId));
    await updateUserProfileInDb(user.uid, name, email, provider);
    await refreshDashboard();
  };

  const handleQuickResendVerify = async () => {
    const res = await resendVerificationEmail();
    setVerifyFeedback(
      res.ok ? 'Verification email sent. Check your inbox and spam folder.' : res.error || 'Could not send email.',
    );
  };

  const handleQuickCheckVerify = async () => {
    const isNowVerified = await refreshAuthUser();
    if (isNowVerified) {
      setVerifyFeedback(null);
      setSyncNotice(null);
      await refreshDashboard();
    } else {
      setVerifyFeedback('Not verified yet. Open the link in your email inbox, then try again.');
    }
  };

  const visibleNavItems = useMemo(
    () =>
      isAdmin
        ? [...NAV_ITEMS, { id: 'admin' as NavSection, label: 'Admin / Activity Logs', icon: ShieldCheck }]
        : NAV_ITEMS,
    [isAdmin],
  );
  const activeNavTitle = visibleNavItems.find((n) => n.id === activeSection)?.label ?? 'TECHNOVA';
  const activeBanner = authError || syncNotice;

  return (
    <div className="flex min-h-screen bg-[#070B14] text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/90 bg-[#0A0F1D] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Wordmark */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800/90 px-5">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Cpu className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              TECHNOVA
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/18 text-white'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Student Profile / Google Auth Area */}
        <div className="border-t border-slate-800/90 p-4 space-y-2">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-800/80 bg-[#0E1525] p-2.5">
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-90"
                >
                  <img
                    src={user.photoURL || STUDENT_AVATAR_URL}
                    alt={dashboard?.user?.name || 'Student'}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">
                      {dashboard?.user?.name || user.displayName || 'Student'}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {dashboard?.user?.email || user.email || ''}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  aria-label="Edit student profile"
                  title="Edit Profile"
                  className="shrink-0 rounded-lg border border-slate-700/80 bg-slate-800/80 p-1.5 text-slate-300 transition-colors hover:border-blue-500/60 hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#0E1525] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <div className="rounded-xl border border-slate-800/80 bg-[#0E1525] p-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={STUDENT_AVATAR_URL}
                  alt="Guest Student"
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">Guest Student</p>
                  <p className="truncate text-[11px] text-slate-400">Cloud sync disabled</p>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  disabled={!authReady}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  disabled={!authReady}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:opacity-60"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Register
                </button>
              </div>
              <div className="my-2.5 flex items-center gap-2">
                <span className="h-px flex-1 bg-slate-800" />
                <span className="text-[10px] font-semibold tracking-wider text-slate-500">OR</span>
                <span className="h-px flex-1 bg-slate-800" />
              </div>
              <GoogleSignInButton
                onClick={() => void handleGoogleSignIn()}
                loading={signingIn}
                disabled={!authReady}
                className="px-3 py-2 text-xs"
              />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0A0F1D]/95 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-800 bg-[#0E1525] p-2 text-slate-300 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{activeNavTitle}</p>
            </div>
          </div>

          {/* Search + Notifications */}
          <div className="flex items-center gap-3">
            {/* Live Component & Topic Search */}
            <div ref={searchRef} className="relative hidden w-64 sm:block md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <label htmlFor="global-hardware-search" className="sr-only">
                Search hardware components and topics
              </label>
              <input
                id="global-hardware-search"
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search CPU, RAM, GPU, topics…"
                className="w-full rounded-lg border border-slate-800 bg-[#0E1525] py-1.5 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute top-full right-0 left-0 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-slate-700 bg-[#0E1525] p-2 shadow-2xl">
                  {searchResults.components.length === 0 && searchResults.topics.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-400">
                      No matching hardware components or topics.
                    </p>
                  ) : (
                    <>
                      {searchResults.components.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                            Hardware Components
                          </p>
                          {searchResults.components.map((comp) => (
                            <button
                              key={comp.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                setSearchQuery('');
                                handleOpenExplorer(comp.id);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800"
                            >
                              <span className="font-medium">{comp.name}</span>
                              <span className="text-[11px] text-cyan-400">Explorer</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.topics.length > 0 && (
                        <div className="mt-1 border-t border-slate-800 pt-1">
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                            Learning Topics
                          </p>
                          {searchResults.topics.map((topic) => (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                setSearchQuery('');
                                if (topic.id === 'topic-assembly') {
                                  handleNavigate('assembly');
                                } else if (topic.relatedComponentId) {
                                  handleOpenExplorer(topic.relatedComponentId);
                                } else {
                                  handleOpenExplorer('cpu', 'dataflow');
                                }
                              }}
                              className="block w-full rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800"
                            >
                              {topic.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Notification Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="View learning notifications"
                aria-expanded={notificationsOpen}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#0E1525] text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <Bell className="h-4 w-4" />
              </button>

              {notificationsOpen && (
                <div className="absolute top-full right-0 mt-2 w-80 rounded-xl border border-slate-700 bg-[#0E1525] p-3 shadow-2xl">
                  <p className="px-1 text-xs font-semibold text-white">Lab Notifications</p>
                  <div className="mt-2 space-y-1.5">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={n.action}
                        className="block w-full rounded-lg border border-slate-800 bg-[#090E1A] p-2.5 text-left transition-colors hover:border-blue-500/60"
                      >
                        <p className="text-xs font-semibold text-slate-100">{n.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{n.detail}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Top Header Login / Account Control */}
            {user ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  title="Edit student profile"
                  className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0E1525] px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
                >
                  <img
                    src={user.photoURL || STUDENT_AVATAR_URL}
                    alt={dashboard?.user?.name || 'Student'}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-md object-cover"
                  />
                  <span className="hidden max-w-[110px] truncate md:inline">
                    {dashboard?.user?.name?.split(' ')[0] || user.displayName?.split(' ')[0] || 'Student'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#0E1525] text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  disabled={!authReady}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E1525] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-blue-500/60 hover:bg-slate-800/80 disabled:opacity-60 whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5 text-blue-400" />
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  disabled={!authReady}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                >
                  <UserPlus className="h-3.5 w-3.5 text-cyan-400" />
                  Register
                </button>
              </div>
            )}

            {/* Single Primary Header Action */}
            <button
              type="button"
              onClick={() => handleNavigate(activeSection === 'lab3d' ? 'tutor' : 'lab3d')}
              className="hidden sm:inline-flex rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              {activeSection === 'lab3d' ? 'Ask AI Tutor' : '3D Hardware Lab'}
            </button>
          </div>
        </header>

        {/* Unverified Email Banner */}
        {user && !user.emailVerified && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100 sm:px-6">
            <div className="flex items-center gap-2 min-w-0">
              <MailCheck className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="truncate sm:whitespace-normal">
                Verify <strong>{user.email}</strong> to enable permanent Cloud Firestore sync.
                {verifyFeedback ? ` ${verifyFeedback}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleQuickCheckVerify()}
                disabled={signingIn}
                className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-60"
              >
                I&apos;ve Verified
              </button>
              <button
                type="button"
                onClick={() => void handleQuickResendVerify()}
                disabled={signingIn}
                className="rounded-lg border border-amber-400/30 px-2.5 py-1 text-xs font-medium text-amber-100 hover:bg-amber-500/15 disabled:opacity-60"
              >
                Resend
              </button>
            </div>
          </div>
        )}

        {/* Contextual Cloud Sync / Auth Notice */}
        {activeBanner && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-100 sm:px-6">
            <span>{activeBanner}</span>
            <div className="flex items-center gap-2 shrink-0">
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  disabled={!authReady}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Login / Register
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSyncNotice(null);
                  clearAuthError();
                }}
                aria-label="Dismiss notice"
                className="rounded p-1 text-blue-200 hover:bg-blue-500/20 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1">
          {activeSection === 'home' && (
            <HomeDashboardPage
              dashboard={dashboard}
              loading={loadingDashboard}
              onNavigate={handleNavigate}
              onInspectComponentIn3D={handleInspectIn3D}
              onOpenExplorerComponent={(id) => handleOpenExplorer(id, 'components')}
            />
          )}

          {activeSection === 'lab3d' && (
            <HardwareLabPage
              selectedComponentId={selected3DComponent}
              onSelectComponent={handleSelect3DComponent}
              onAskTutorAbout={(name) =>
                handleAskTutor(`Explain the ${name} in simple English with its main function and a practical example.`)
              }
              onOpenExplorerFor={(id) => handleOpenExplorer(id, 'components')}
            />
          )}

          {activeSection === 'explorer' && (
            <ComponentExplorerPage
              selectedComponentId={selectedExplorerComponent}
              onSelectComponent={(id) => {
                setSelectedExplorerComponent(id);
                trackComponentView(id);
              }}
              initialTab={explorerTab}
              progressRecords={dashboard?.progressRecords ?? []}
              onMarkTopicStatus={(topicId, status) => {
                void handleUpdateTopicStatus(topicId, status);
              }}
              onInspectIn3D={handleInspectIn3D}
              onAskTutorAbout={(name) =>
                handleAskTutor(`Explain ${name} clearly with bullet points and a real-world example.`)
              }
            />
          )}

          {activeSection === 'assembly' && (
            <VirtualAssemblyPage
              completedSteps={dashboard?.assembly.completedSteps ?? []}
              isAuthenticated={isVerifiedUser}
              onSaveProgress={handleSaveAssembly}
              onNavigateTo3D={() => handleNavigate('lab3d')}
            />
          )}

          {activeSection === 'tutor' && (
            <AiTutorPage
              userId={isVerifiedUser ? user!.uid : null}
              initialPrompt={pendingTutorPrompt}
              onConsumeInitialPrompt={() => setPendingTutorPrompt(null)}
              aiConfigured={dashboard?.aiConfigured ?? aiConfigured}
              onPromptSubmitted={() => {
                void recordActivityEvent({
                  action: 'ai_tutor_prompt',
                  route: 'tutor',
                  user,
                });
              }}
            />
          )}

          {activeSection === 'quizzes' && (
            <QuizPage
              quizHistory={dashboard?.quizHistory ?? []}
              isAuthenticated={isVerifiedUser}
              onSaveQuizResult={handleSaveQuizResult}
              onDeleteQuizResult={handleDeleteQuizResult}
              onAskTutorAboutMissed={handleAskTutor}
            />
          )}

          {activeSection === 'progress' && (
            <ProgressPage
              dashboard={dashboard}
              onUpdateTopicStatus={handleUpdateTopicStatus}
              onLoadSampleDemo={handleLoadSampleDemo}
              onResetProgress={handleResetProgress}
            />
          )}

          {activeSection === 'about' && <AboutPage onNavigate={handleNavigate} />}

          {activeSection === 'admin' && (
            <AdminLogsPage isAdmin={isAdmin} userEmail={user?.email} />
          )}
        </main>
      </div>

      <EditProfileModal
        open={editProfileOpen}
        initialName={dashboard?.user?.name ?? user?.displayName ?? 'Student'}
        initialEmail={dashboard?.user?.email ?? user?.email ?? ''}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          setSyncNotice(null);
          setActiveSection('home');
          setMobileMenuOpen(false);
        }}
      />
    </div>
  );
}
