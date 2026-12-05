import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Box,
  ClipboardCheck,
  Cpu,
  Home,
  Info,
  Menu,
  MessageSquare,
  Pencil,
  Search,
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
import { HomeDashboardPage, type NavSection } from './pages/HomeDashboardPage';
import { HardwareLabPage } from './pages/HardwareLabPage';
import { ComponentExplorerPage } from './pages/ComponentExplorerPage';
import { VirtualAssemblyPage } from './pages/VirtualAssemblyPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { QuizPage } from './pages/QuizPage';
import { ProgressPage } from './pages/ProgressPage';
import { AboutPage } from './pages/AboutPage';
import { EditProfileModal } from './components/EditProfileModal';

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
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global lab state synchronized with SQLite backend
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [selected3DComponent, setSelected3DComponent] = useState<ComponentId | null>(null);
  const [selectedExplorerComponent, setSelectedExplorerComponent] = useState<ComponentId>('cpu');
  const [explorerTab, setExplorerTab] = useState<'components' | 'compare' | 'dataflow'>('components');
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<string | null>(null);

  // Header search, notification drawers, and profile modal
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await api.getDashboard();
      setDashboard(data);
    } catch (err) {
      console.error('Failed to refresh dashboard:', err);
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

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

  const notifications = useMemo(() => {
    const list: Array<{ id: string; title: string; detail: string; action: () => void }> = [];
    const stats = dashboard?.stats;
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
  }, [dashboard]);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const handleSelect3DComponent = (id: ComponentId | null) => {
    setSelected3DComponent(id);
    if (id) {
      void api.recordComponentView(id).then(() => refreshDashboard());
    }
  };

  const handleInspectIn3D = (id: ComponentId) => {
    setSelected3DComponent(id);
    setActiveSection('lab3d');
    setMobileMenuOpen(false);
    void api.recordComponentView(id).then(() => refreshDashboard());
  };

  const handleOpenExplorer = (id: ComponentId, tab: 'components' | 'compare' | 'dataflow' = 'components') => {
    setSelectedExplorerComponent(id);
    setExplorerTab(tab);
    setActiveSection('explorer');
    setMobileMenuOpen(false);
    void api.recordComponentView(id).then(() => refreshDashboard());
  };

  const handleAskTutor = (prompt: string) => {
    setPendingTutorPrompt(prompt);
    setActiveSection('tutor');
    setMobileMenuOpen(false);
  };

  const handleUpdateTopicStatus = async (
    topicId: string,
    status: 'not_started' | 'in_progress' | 'completed',
  ) => {
    await api.updateTopicProgress(topicId, status);
    await refreshDashboard();
  };

  const handleSaveAssembly = async (nextSteps: number[]) => {
    await api.saveAssemblyProgress(nextSteps);
    await refreshDashboard();
  };

  const handleLoadSampleDemo = async () => {
    await api.loadSampleDemoData();
    await refreshDashboard();
  };

  const handleResetProgress = async () => {
    await api.resetProgress();
    await refreshDashboard();
  };

  const handleSaveProfile = async (name: string, email: string) => {
    await api.updateProfile(name, email);
    await refreshDashboard();
  };

  const activeNavTitle = NAV_ITEMS.find((n) => n.id === activeSection)?.label ?? 'TECHNOVA';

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
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/90 bg-[#0A0F1D] transition-transform duration-200 lg:static lg:translate-x-0 ${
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
          {NAV_ITEMS.map((item) => {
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

        {/* Student Profile Area */}
        <div className="border-t border-slate-800/90 p-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800/80 bg-[#0E1525] p-2.5">
            <button
              type="button"
              onClick={() => setEditProfileOpen(true)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-90"
            >
              <img
                src={STUDENT_AVATAR_URL}
                alt={dashboard?.user?.name || 'Guest Student'}
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {dashboard?.user?.name || 'Guest Student'}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {dashboard?.user?.email || 'student@technova.edu'}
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

            {/* Single Primary Header Action */}
            <button
              type="button"
              onClick={() => handleNavigate(activeSection === 'lab3d' ? 'tutor' : 'lab3d')}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              {activeSection === 'lab3d' ? 'Ask AI Tutor' : '3D Hardware Lab'}
            </button>
          </div>
        </header>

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
                void api.recordComponentView(id).then(() => refreshDashboard());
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
              onSaveProgress={handleSaveAssembly}
              onNavigateTo3D={() => handleNavigate('lab3d')}
            />
          )}

          {activeSection === 'tutor' && (
            <AiTutorPage
              initialPrompt={pendingTutorPrompt}
              onConsumeInitialPrompt={() => setPendingTutorPrompt(null)}
              aiConfigured={dashboard?.aiConfigured ?? false}
            />
          )}

          {activeSection === 'quizzes' && (
            <QuizPage
              quizHistory={dashboard?.quizHistory ?? []}
              onQuizSaved={refreshDashboard}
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
        </main>
      </div>

      <EditProfileModal
        open={editProfileOpen}
        initialName={dashboard?.user?.name ?? 'Guest Student'}
        initialEmail={dashboard?.user?.email ?? 'student@technova.edu'}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
