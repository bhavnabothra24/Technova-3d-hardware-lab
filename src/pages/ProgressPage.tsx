import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Database, RotateCcw } from 'lucide-react';
import { LEARNING_TOPICS } from '../data/hardwareData';
import type { DashboardPayload } from '../services/api';

interface ProgressPageProps {
  dashboard: DashboardPayload | null;
  onUpdateTopicStatus: (
    topicId: string,
    status: 'not_started' | 'in_progress' | 'completed',
  ) => Promise<void>;
  onLoadSampleDemo: () => Promise<void>;
  onResetProgress: () => Promise<void>;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  dashboard,
  onUpdateTopicStatus,
  onLoadSampleDemo,
  onResetProgress,
}) => {
  const [busyAction, setBusyAction] = useState(false);

  const stats = dashboard?.stats;
  const quizHistory = dashboard?.quizHistory ?? [];
  const progressRecords = dashboard?.progressRecords ?? [];
  const isSample = dashboard?.isSampleDataLoaded ?? false;

  const statusByTopic = new Map(progressRecords.map((p) => [p.topic_id, p.completion_status]));

  // Chart 1: Quiz Performance Over Time (chronological)
  const quizChartData = [...quizHistory]
    .reverse()
    .map((q, idx) => ({
      attempt: `#${idx + 1}`,
      topic: q.topic,
      scorePct: q.total_questions > 0 ? Math.round((q.score / q.total_questions) * 100) : 0,
      date: new Date(q.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    }));

  // Chart 2: Topic Completion by Category
  const categoryList = ['Architecture', 'Memory & Storage', 'Graphics & Buses', 'Systems & Assembly'];
  const categoryChartData = categoryList.map((cat) => {
    const topicsInCat = LEARNING_TOPICS.filter((t) => t.category === cat);
    const completed = topicsInCat.filter((t) => statusByTopic.get(t.id) === 'completed').length;
    const inProgress = topicsInCat.filter((t) => statusByTopic.get(t.id) === 'in_progress').length;
    return {
      category: cat.replace(' & ', '/'),
      completed,
      inProgress,
      total: topicsInCat.length,
    };
  });

  // Chart 3: Learning Activity Over Time (grouped by day from real DB events)
  const activityByDay = new Map<string, number>();
  for (const q of quizHistory) {
    const day = q.completed_at.slice(0, 10);
    activityByDay.set(day, (activityByDay.get(day) ?? 0) + 1);
  }
  for (const p of progressRecords) {
    const day = p.updated_at.slice(0, 10);
    activityByDay.set(day, (activityByDay.get(day) ?? 0) + 1);
  }
  const activityChartData = Array.from(activityByDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([day, count]) => ({
      day: new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      events: count,
    }));

  const runAction = async (fn: () => Promise<void>) => {
    setBusyAction(true);
    try {
      await fn();
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header + Explicit Demo Sample Data Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/90 pb-5 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">My Learning Progress</h1>
          <p className="mt-1 text-sm text-slate-400">
            Persistent analytics tracked from your actual hardware exploration, assembly, and quiz attempts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction}
            onClick={() => runAction(onLoadSampleDemo)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
          >
            <Database className="h-3.5 w-3.5 text-cyan-400" />
            Load Sample Demo Data
          </button>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => runAction(onResetProgress)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0E1525] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Progress
          </button>
        </div>
      </div>

      {isSample && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          Demo Sample Mode: Displaying clearly labelled sample student data for demonstration. Click &ldquo;Reset Progress&rdquo; anytime to start fresh.
        </div>
      )}

      {/* 6-Metric KPI Grid */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <p className="text-xs text-slate-400">Topics Explored</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {stats?.topicsExplored ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <p className="text-xs text-slate-400">Completed Topics</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {stats?.topicsCompleted ?? 0}/{stats?.totalTopics ?? 8}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <p className="text-xs text-slate-400">Quiz Attempts</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {stats?.quizAttempts ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <p className="text-xs text-slate-400">Average Score</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
            {stats?.quizAttempts ? `${stats.averageQuizScore}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <p className="text-xs text-slate-400">Learning Streak</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-violet-300 tabular-nums">
            {stats?.learningStreakDays ?? 0}d
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <p className="text-xs text-slate-400">Assembly Lab</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-blue-400 tabular-nums">
            {stats?.assemblyCompletedSteps ?? 0}/8
          </p>
        </div>
      </section>

      {/* Recharts Analytics Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart 1: Quiz Performance */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
          <h2 className="text-sm font-semibold text-white">Quiz Performance (%)</h2>
          <p className="mt-0.5 text-xs text-slate-400">Score percentage across completed assessments</p>

          <div className="mt-4 h-56 w-full">
            {quizChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={quizChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="attempt" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="scorePct"
                    name="Score %"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#38bdf8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#090E1A] px-4 text-center text-xs text-slate-500">
                Complete a quiz (or load sample data) to chart your score progression.
              </div>
            )}
          </div>
        </section>

        {/* Chart 2: Topic Completion by Category */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
          <h2 className="text-sm font-semibold text-white">Topic Completion by Category</h2>
          <p className="mt-0.5 text-xs text-slate-400">Completed vs. in-progress topics across modules</p>

          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={10} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090e1a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="completed" name="Completed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="inProgress" name="In Progress" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 3: Learning Activity Over Time */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
          <h2 className="text-sm font-semibold text-white">Learning Activity Over Time</h2>
          <p className="mt-0.5 text-xs text-slate-400">Recorded study and quiz actions per day</p>

          <div className="mt-4 h-56 w-full">
            {activityChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="events" name="Activities" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#090E1A] px-4 text-center text-xs text-slate-500">
                Your daily activity chart will populate as you mark topics or submit quizzes.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Topic Mastery Checklist */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Curriculum Topic Mastery</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Update your study status for each Computer Hardware module below.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-800/80">
          {LEARNING_TOPICS.map((topic) => {
            const status = statusByTopic.get(topic.id) ?? 'not_started';
            return (
              <div
                key={topic.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        status === 'completed' ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                    />
                    <h3 className="text-sm font-semibold text-white">{topic.title}</h3>
                  </div>
                  <p className="mt-0.5 pl-6 text-xs text-slate-400">
                    {topic.category} · {topic.description}
                  </p>
                </div>

                <div className="flex items-center gap-1 self-start rounded-lg border border-slate-800 bg-[#090E1A] p-1 sm:self-center shrink-0">
                  {(
                    [
                      { val: 'not_started', label: 'Not Started' },
                      { val: 'in_progress', label: 'In Progress' },
                      { val: 'completed', label: 'Completed' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => void onUpdateTopicStatus(topic.id, opt.val)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        status === opt.val
                          ? opt.val === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : opt.val === 'in_progress'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
