import React from 'react';
import {
  ArrowRight,
  Box,
  Cpu,
  MessageSquare,
  Wrench,
  BookOpen,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { HERO_IMAGE_URL, type ComponentId } from '../data/hardwareData';
import type { DashboardPayload } from '../services/api';

export type NavSection =
  | 'home'
  | 'lab3d'
  | 'explorer'
  | 'assembly'
  | 'tutor'
  | 'quizzes'
  | 'progress'
  | 'about'
  | 'admin';

interface HomeDashboardPageProps {
  dashboard: DashboardPayload | null;
  loading: boolean;
  onNavigate: (section: NavSection) => void;
  onInspectComponentIn3D: (id: ComponentId) => void;
  onOpenExplorerComponent: (id: ComponentId) => void;
}

export const HomeDashboardPage: React.FC<HomeDashboardPageProps> = ({
  dashboard,
  loading,
  onNavigate,
  onInspectComponentIn3D,
  onOpenExplorerComponent,
}) => {
  const stats = dashboard?.stats;
  const studentName = dashboard?.user?.name?.split(' ')[0] || 'Student';

  const quickModules: Array<{
    id: NavSection;
    title: string;
    description: string;
    cta: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      id: 'lab3d',
      title: 'Enter 3D Hardware Lab',
      description: 'Rotate, zoom, explode, and inspect all 10 desktop computer components in interactive 3D.',
      cta: 'Launch 3D Lab',
      icon: Box,
      accent: 'text-blue-400',
    },
    {
      id: 'explorer',
      title: 'Explore Components',
      description: 'Study working principles, specs, SSD vs HDD comparisons, and live data-flow animations.',
      cta: 'Open Explorer',
      icon: Cpu,
      accent: 'text-cyan-400',
    },
    {
      id: 'assembly',
      title: 'Start Virtual Assembly',
      description: 'Practice building a desktop PC step by step with hardware compatibility checks.',
      cta: 'Begin Assembly',
      icon: Wrench,
      accent: 'text-violet-400',
    },
    {
      id: 'tutor',
      title: 'Ask AI Hardware Tutor',
      description: 'Get plain-English architecture explanations, analogies, and exam revision notes.',
      cta: 'Ask AI Tutor',
      icon: MessageSquare,
      accent: 'text-sky-400',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {/* Hero Banner — Balanced 2-column split */}
      <section className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0E1525]">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-cyan-400">
                Welcome back, {studentName} · Computer Architecture Virtual Lab
              </p>
              <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Welcome to TECHNOVA Virtual Hardware Lab
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Discover the technology inside your computer through interactive 3D exploration and
                AI-powered learning.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('lab3d')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
              >
                Enter 3D Hardware Lab
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assembly')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
              >
                Start Virtual Assembly
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] bg-[#090E1A] lg:col-span-5 lg:min-h-[290px]">
            <img
              src={HERO_IMAGE_URL}
              alt="Open-frame custom desktop computer hardware workbench in the TECHNOVA lab"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1525]/95 via-[#0E1525]/35 to-transparent lg:bg-gradient-to-r lg:from-[#0E1525] lg:via-[#0E1525]/15 lg:to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#070B14]/95 to-transparent" />
            <div className="absolute right-4 bottom-3.5 left-4 flex items-center justify-between text-xs text-slate-100">
              <span className="font-medium">Explore Hardware. Understand Technology.</span>
              <span className="font-mono font-semibold text-cyan-300 tabular-nums">10 3D Parts</span>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip (Live Cloud Firestore stats) */}
      <section aria-label="Learning overview metrics">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-5">
            <p className="text-xs font-medium text-slate-400">Hardware Components</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {loading ? '—' : stats?.totalComponents ?? 10}
            </p>
            <p className="mt-1 text-xs text-slate-500">Interactive 3D & study guides</p>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-5">
            <p className="text-xs font-medium text-slate-400">Topics Completed</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {loading ? '—' : `${stats?.topicsCompleted ?? 0} / ${stats?.totalTopics ?? 8}`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats?.topicsExplored ?? 0} explored in total
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-5">
            <p className="text-xs font-medium text-slate-400">Quizzes Attempted</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {loading ? '—' : stats?.quizAttempts ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Average score:{' '}
              <span className="font-mono text-cyan-300 tabular-nums">
                {stats?.quizAttempts ? `${stats.averageQuizScore}%` : 'No attempts yet'}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Learning Progress</p>
              <span className="font-mono text-sm font-semibold text-blue-400 tabular-nums">
                {loading ? '—' : `${stats?.learningProgressPercent ?? 0}%`}
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-300"
                style={{ width: `${stats?.learningProgressPercent ?? 0}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              Assembly lab: {stats?.assemblyCompletedSteps ?? 0} / {stats?.assemblyTotalSteps ?? 8} steps
            </p>
          </div>
        </div>
      </section>

      {/* Primary Lab Modules Navigation Grid */}
      <section aria-label="Laboratory modules">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">Interactive Laboratory Modules</h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Jump directly into 3D inspection, hands-on assembly, or guided AI tutoring.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0E1525] p-5 text-left transition-colors hover:border-blue-500/60 hover:bg-[#121B30]"
              >
                <div>
                  <Icon className={`h-5 w-5 ${mod.accent}`} />
                  <h3 className="mt-4 text-base font-semibold text-white">{mod.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{mod.description}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 group-hover:text-blue-300">
                  {mod.cta}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Lower Two-Column Activity Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recently Explored Components */}
        <section className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recently Explored Components</h2>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              View all 10
            </button>
          </div>

          {dashboard && dashboard.recentComponents.length > 0 ? (
            <ul className="mt-4 divide-y divide-slate-800/80">
              {dashboard.recentComponents.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-100">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.category} · Viewed {new Date(item.viewedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectComponentIn3D(item.id)}
                      className="rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                    >
                      3D View
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenExplorerComponent(item.id)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                    >
                      Guide
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-slate-800 bg-[#090E1A] p-6 text-center">
              <p className="text-sm font-medium text-slate-300">No components explored yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Select any component in the 3D Lab or Explorer to start building your history.
              </p>
              <button
                type="button"
                onClick={() => onInspectComponentIn3D('cpu')}
                className="mt-4 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Inspect CPU in 3D
              </button>
            </div>
          )}
        </section>

        {/* Recommended Learning Topics */}
        <section className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recommended Learning Topics</h2>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Track all progress
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-800/80">
            {(dashboard?.recommendedTopics ?? []).map((topic) => (
              <div
                key={topic.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{topic.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3" />
                      {topic.estimatedMinutes} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        topic.completionStatus === 'completed'
                          ? 'text-emerald-400'
                          : topic.completionStatus === 'in_progress'
                            ? 'text-cyan-400'
                            : 'text-slate-500'
                      }
                    >
                      {topic.completionStatus === 'completed'
                        ? 'Completed'
                        : topic.completionStatus === 'in_progress'
                          ? 'In progress'
                          : 'Not started'}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-white">{topic.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">{topic.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (topic.id === 'topic-assembly') {
                      onNavigate('assembly');
                    } else if (topic.relatedComponentId) {
                      onOpenExplorerComponent(topic.relatedComponentId);
                    } else {
                      onNavigate('explorer');
                    }
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-blue-500/60 hover:bg-slate-700 sm:self-center whitespace-nowrap"
                >
                  {topic.completionStatus === 'completed' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      Review
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5 text-blue-400" />
                      Study Topic
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
