import React from 'react';
import { ArrowRight, Box, Cpu, Database, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import type { NavSection } from './HomeDashboardPage';

interface AboutPageProps {
  onNavigate: (section: NavSection) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const objectives = [
    'Make computer hardware education interactive and visual rather than static text.',
    'Render internal desktop computer components in real-time 3D with camera orbit and exploded inspection.',
    'Explain definitions, working principles, specifications, and inter-component relationships.',
    'Demonstrate conceptual inter-component data flow (Input → RAM → CPU → Output).',
    'Provide a Gemini-powered AI Hardware Tutor with structured explanations and revision notes.',
    'Enable guided 8-step virtual PC assembly with hardware compatibility validation.',
    'Evaluate student mastery with AI-generated and curated multi-format quizzes.',
    'Track persistent learning analytics and quiz performance in a relational SQLite database.',
  ];

  const architectureLayers = [
    {
      title: 'Frontend & 3D Visualization',
      icon: Box,
      items: ['React 19 + TypeScript + Vite', 'Tailwind CSS v4 obsidian lab UI', 'Three.js procedural PBR 3D PC model + Studio RoomEnvironment', 'Recharts learning analytics visualizations'],
    },
    {
      title: 'Backend API & Persistence',
      icon: Database,
      items: ['Node.js + Express REST API (adapted for AI Studio runtime)', 'Persistent SQLite database (node:sqlite) with 7 core relational tables', 'Prepared parameterized queries and strict request validation', 'Clean repository abstraction ready for PostgreSQL migration'],
    },
    {
      title: 'Artificial Intelligence Engine',
      icon: Sparkles,
      items: ['Server-side Google Gemini SDK (@google/genai)', 'Structured JSON schema quiz generation', 'Hardware-focused conversational tutor with context awareness', 'Transparent Demo Mode educational fallback when API key is absent'],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {/* Hero Summary */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6 sm:p-8">
        <p className="text-xs font-medium text-cyan-400">
          Third-Year B.Tech Computer Engineering Individual Project
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
          About TECHNOVA Virtual Hardware Lab
        </h1>
        <p className="mt-2 text-base font-medium text-blue-300">
          Explore Hardware. Understand Technology. Build Intelligence.
        </p>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">
          TECHNOVA is an interactive virtual computer laboratory combining 3D web graphics,
          computer architecture pedagogy, guided hardware assembly, and Google Gemini AI tutoring.
          Students inspect internal components in 3D, separate subsystems in exploded view, trace
          data flow across buses, validate real socket and memory compatibility during virtual
          assembly, and measure mastery through persistent analytics.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('lab3d')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Open 3D Hardware Lab
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assembly')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
          >
            Try Virtual Assembly
          </button>
        </div>
      </section>

      {/* Architecture Layers */}
      <section>
        <h2 className="text-xl font-semibold text-white">System Architecture & Technology Stack</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {architectureLayers.map((layer) => {
            const Icon = layer.icon;
            return (
              <div key={layer.title} className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
                <Icon className="h-5 w-5 text-cyan-400" />
                <h3 className="mt-3 text-base font-semibold text-white">{layer.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {layer.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Objectives + Database & Future Scope */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-400" />
            <h2 className="text-base font-semibold text-white">Main Project Objectives</h2>
          </div>
          <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
            {objectives.map((obj, idx) => (
              <li key={obj} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-cyan-400 tabular-nums">
                  0{idx + 1}.
                </span>
                <span>{obj}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">Database Schema (SQLite)</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Normalized relational tables stored locally in <code className="font-mono text-cyan-300">data/technova.db</code>:
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs text-slate-200">
              {['users', 'components', 'topics', 'quiz_results', 'learning_progress', 'chat_history', 'assembly_progress', 'recent_components'].map(
                (tbl) => (
                  <div key={tbl} className="rounded-lg border border-slate-800 bg-[#090E1A] px-3 py-2">
                    {tbl}
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-violet-400" />
              <h2 className="text-base font-semibold text-white">Planned Future Enhancements</h2>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-400">
              <li>• Multi-user university authentication & instructor classroom dashboards</li>
              <li>• Importable custom Blender GLB/glTF server rack and laptop models</li>
              <li>• Cycle-accurate ALU & CPU pipeline instruction simulator</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
