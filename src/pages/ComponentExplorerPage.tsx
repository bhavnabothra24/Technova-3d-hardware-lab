import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  GitCompare,
  Layers,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Cpu,
} from 'lucide-react';
import {
  COMPONENT_COMPARISONS,
  DATA_FLOW_SCENARIOS,
  HARDWARE_COMPONENTS,
  getComponentById,
  type ComponentId,
} from '../data/hardwareData';
import type { ProgressRecord } from '../utils/quizLogic';

type ExplorerTab = 'components' | 'compare' | 'dataflow';

interface ComponentExplorerPageProps {
  selectedComponentId: ComponentId;
  onSelectComponent: (id: ComponentId) => void;
  initialTab?: ExplorerTab;
  progressRecords: ProgressRecord[];
  onMarkTopicStatus: (topicId: string, status: 'in_progress' | 'completed') => void;
  onInspectIn3D: (id: ComponentId) => void;
  onAskTutorAbout: (componentName: string) => void;
}

const ComponentSchematicSvg: React.FC<{ id: ComponentId; accent: string }> = ({ id, accent }) => {
  return (
    <svg
      viewBox="0 0 320 170"
      className="h-full w-full"
      role="img"
      aria-label={`Technical schematic diagram of ${id}`}
    >
      <defs>
        <pattern id={`grid-${id}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(148,163,184,0.09)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="320" height="170" fill="#090E1A" />
      <rect width="320" height="170" fill={`url(#grid-${id})`} />

      {id === 'cpu' && (
        <g transform="translate(88, 22)">
          <rect x="0" y="0" width="144" height="126" rx="8" fill="#0f766e" fillOpacity="0.25" stroke={accent} strokeWidth="1.5" />
          <rect x="20" y="18" width="104" height="90" rx="6" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="30" y="28" width="38" height="28" rx="3" fill={accent} fillOpacity="0.2" stroke={accent} />
          <text x="49" y="46" fill="#e2e8f0" fontSize="9" textAnchor="middle" fontFamily="monospace">ALU</text>
          <rect x="76" y="28" width="38" height="28" rx="3" fill="#8b5cf6" fillOpacity="0.2" stroke="#8b5cf6" />
          <text x="95" y="46" fill="#e2e8f0" fontSize="9" textAnchor="middle" fontFamily="monospace">CU</text>
          <rect x="30" y="64" width="84" height="16" rx="3" fill="#334155" />
          <text x="72" y="75" fill="#cbd5e1" fontSize="8" textAnchor="middle" fontFamily="monospace">L1 / L2 / L3 CACHE</text>
          <rect x="30" y="86" width="84" height="14" rx="3" fill="#0f172a" stroke="#475569" />
          <text x="72" y="96" fill="#94a3b8" fontSize="8" textAnchor="middle" fontFamily="monospace">REGISTERS · CORES</text>
          <polygon points="8,118 22,118 8,104" fill="#eab308" />
        </g>
      )}

      {id === 'ram' && (
        <g transform="translate(30, 42)">
          {[0, 46].map((yOff, idx) => (
            <g key={idx} transform={`translate(0, ${yOff})`}>
              <rect x="0" y="0" width="260" height="34" rx="4" fill="#1e293b" stroke={accent} strokeWidth="1.4" />
              {[14, 48, 82, 116, 150, 184, 218].map((xChip) => (
                <rect key={xChip} x={xChip} y="7" width="24" height="18" rx="2" fill="#0f172a" stroke="#64748b" />
              ))}
              <rect x="10" y="31" width="108" height="4" fill="#eab308" />
              <rect x="130" y="31" width="120" height="4" fill="#eab308" />
            </g>
          ))}
          <text x="130" y="102" fill="#94a3b8" fontSize="10" textAnchor="middle" fontFamily="monospace">DUAL-CHANNEL DDR5 DIMM KIT</text>
        </g>
      )}

      {id === 'gpu' && (
        <g transform="translate(28, 34)">
          <rect x="0" y="10" width="264" height="86" rx="8" fill="#1e2536" stroke={accent} strokeWidth="1.5" />
          {[76, 188].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="53" r="30" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
              <circle cx={cx} cy="53" r="10" fill={accent} fillOpacity="0.35" stroke={accent} />
            </g>
          ))}
          <rect x="44" y="96" width="110" height="10" rx="2" fill="#eab308" />
          <text x="132" y="122" fill="#94a3b8" fontSize="9" textAnchor="middle" fontFamily="monospace">PCIe x16 · PARALLEL CORES + VRAM</text>
        </g>
      )}

      {id === 'motherboard' && (
        <g transform="translate(65, 16)">
          <rect x="0" y="0" width="190" height="138" rx="6" fill="#0f172a" stroke={accent} strokeWidth="1.5" />
          <rect x="46" y="20" width="46" height="46" rx="4" fill="#1e293b" stroke="#06b6d4" />
          <text x="69" y="46" fill="#e2e8f0" fontSize="8" textAnchor="middle" fontFamily="monospace">SOCKET</text>
          {[112, 124, 136, 148].map((x) => (
            <rect key={x} x={x} y="18" width="6" height="54" rx="1" fill="#8b5cf6" fillOpacity="0.7" />
          ))}
          <rect x="24" y="84" width="102" height="10" rx="2" fill="#3b82f6" fillOpacity="0.65" />
          <rect x="24" y="104" width="102" height="8" rx="2" fill="#475569" />
          <rect x="138" y="88" width="36" height="32" rx="3" fill="#1e293b" stroke="#64748b" />
          <text x="156" y="107" fill="#cbd5e1" fontSize="7" textAnchor="middle" fontFamily="monospace">PCH</text>
        </g>
      )}

      {!['cpu', 'ram', 'gpu', 'motherboard'].includes(id) && (
        <g transform="translate(56, 30)">
          <rect x="0" y="0" width="208" height="110" rx="10" fill="#111827" stroke={accent} strokeWidth="1.5" />
          <circle cx="58" cy="55" r="28" fill="#0f172a" stroke={accent} strokeWidth="1.5" />
          <circle cx="58" cy="55" r="9" fill={accent} fillOpacity="0.4" />
          <line x1="104" y1="36" x2="184" y2="36" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
          <line x1="104" y1="54" x2="170" y2="54" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="104" y1="72" x2="156" y2="72" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <text x="104" y="96" fill="#94a3b8" fontSize="9" fontFamily="monospace">
            {id.replace('_', ' ').toUpperCase()} SUBSYSTEM
          </text>
        </g>
      )}
    </svg>
  );
};

export const ComponentExplorerPage: React.FC<ComponentExplorerPageProps> = ({
  selectedComponentId,
  onSelectComponent,
  initialTab = 'components',
  progressRecords,
  onMarkTopicStatus,
  onInspectIn3D,
  onAskTutorAbout,
}) => {
  const [activeTab, setActiveTab] = useState<ExplorerTab>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedComparisonId, setSelectedComparisonId] = useState<string>(COMPONENT_COMPARISONS[0].id);

  // Data-flow visualization state
  const [selectedFlowId, setSelectedFlowId] = useState<string>(DATA_FLOW_SCENARIOS[0].id);
  const [activeFlowStep, setActiveFlowStep] = useState<number>(0);
  const [isFlowPlaying, setIsFlowPlaying] = useState<boolean>(true);

  const selectedComp = getComponentById(selectedComponentId) ?? HARDWARE_COMPONENTS[0];
  const selectedComparison =
    COMPONENT_COMPARISONS.find((c) => c.id === selectedComparisonId) ?? COMPONENT_COMPARISONS[0];
  const selectedFlow = DATA_FLOW_SCENARIOS.find((f) => f.id === selectedFlowId) ?? DATA_FLOW_SCENARIOS[0];

  const categories = ['All', 'Processing', 'Memory & Storage', 'Core Platform', 'Power & Thermal', 'Enclosure'];
  const filteredComponents =
    categoryFilter === 'All'
      ? HARDWARE_COMPONENTS
      : HARDWARE_COMPONENTS.filter((c) => c.category === categoryFilter);

  const currentTopicProgress = progressRecords.find((p) => p.topic_id === selectedComp.topicId);
  const isTopicCompleted = currentTopicProgress?.completion_status === 'completed';

  useEffect(() => {
    if (activeTab !== 'dataflow' || !isFlowPlaying) return;
    const timer = window.setInterval(() => {
      setActiveFlowStep((prev) => (prev + 1) % selectedFlow.steps.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [activeTab, isFlowPlaying, selectedFlow]);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Sub-View Tabs */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/90 pb-5 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Component Explorer & Architecture</h1>
          <p className="mt-1 text-sm text-slate-400">
            Inspect internal working principles, compare hardware technologies, and trace live data flow.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Explorer sections"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0E1525] p-1 self-start"
        >
          {(
            [
              { id: 'components', label: 'Hardware Guide', icon: Cpu },
              { id: 'compare', label: 'Compare Parts', icon: GitCompare },
              { id: 'dataflow', label: 'Data-Flow Lab', icon: Layers },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: COMPONENT EXPLORER */}
      {activeTab === 'components' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Component Directory */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-[#0E1525] text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredComponents.map((comp) => {
                const active = comp.id === selectedComp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => onSelectComponent(comp.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      active
                        ? 'border-blue-500/70 bg-[#121D34]'
                        : 'border-slate-800/90 bg-[#0E1525] hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs text-slate-400">{comp.category}</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{comp.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">{comp.tagline}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Detailed Hardware Study Guide */}
          <article className="space-y-6 rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6 lg:col-span-8">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-start">
              <div>
                <p className="text-xs font-medium text-cyan-400">
                  {selectedComp.category} · Hardware Reference
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white">{selectedComp.name}</h2>
                <p className="mt-1 text-sm text-slate-400">{selectedComp.tagline}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectIn3D(selectedComp.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
                >
                  <Box className="h-3.5 w-3.5" />
                  Inspect in 3D
                </button>
                <button
                  type="button"
                  onClick={() => onAskTutorAbout(selectedComp.name)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask AI Tutor
                </button>
              </div>
            </div>

            {/* Visual Schematic + Specifications */}
            <div className="grid gap-5 md:grid-cols-12">
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#090E1A] md:col-span-6">
                <ComponentSchematicSvg id={selectedComp.id} accent={selectedComp.accentColor} />
              </div>

              <div className="md:col-span-6">
                <h3 className="text-xs font-semibold text-slate-400">Important Specifications</h3>
                <dl className="mt-2 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#090E1A]">
                  {selectedComp.specifications.map((s) => (
                    <div key={s.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <dt className="text-slate-400">{s.label}</dt>
                      <dd className="text-right font-mono font-medium text-slate-100 tabular-nums">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Definition, Function & Working Principle */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Definition</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{selectedComp.definition}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Main Function</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{selectedComp.mainFunction}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Working Principle</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{selectedComp.workingPrinciple}</p>
              </div>
            </div>

            {/* Internal Architecture Sub-Concepts */}
            <div>
              <h3 className="text-sm font-semibold text-white">Key Architectural Concepts</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {selectedComp.subConcepts.map((sc) => (
                  <div key={sc.name} className="rounded-xl border border-slate-800 bg-[#090E1A] p-4">
                    <p className="text-sm font-semibold text-cyan-300">{sc.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{sc.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Advantages & Real-World Applications */}
            <div className="grid gap-5 border-t border-slate-800 pt-5 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-white">Key Advantages</h3>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-300">
                  {selectedComp.advantages.map((adv) => (
                    <li key={adv} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                      <span>{adv}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Real-World Applications</h3>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-300">
                  {selectedComp.realWorldApplications.map((app) => (
                    <li key={app} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                      <span>{app}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Relationships with Other Components */}
            <div className="border-t border-slate-800 pt-5">
              <h3 className="text-sm font-semibold text-white">Relationship with Other Components</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {selectedComp.relationships.map((rel) => {
                  const target = getComponentById(rel.componentId);
                  return (
                    <button
                      key={`${rel.componentId}-${rel.label}`}
                      type="button"
                      onClick={() => onSelectComponent(rel.componentId)}
                      className="rounded-xl border border-slate-800 bg-[#090E1A] p-3.5 text-left transition-colors hover:border-blue-500/60"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">{target?.shortName ?? rel.componentId}</span>
                        <span className="text-cyan-400">{rel.label}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{rel.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Study Completion Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
              <p className="text-xs text-slate-400">
                Status:{' '}
                <span className={isTopicCompleted ? 'font-semibold text-emerald-400' : 'text-slate-300'}>
                  {isTopicCompleted ? 'Completed in Learning Progress' : 'In Progress / Studying'}
                </span>
              </p>
              <button
                type="button"
                onClick={() =>
                  onMarkTopicStatus(selectedComp.topicId, isTopicCompleted ? 'in_progress' : 'completed')
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isTopicCompleted
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20'
                    : 'bg-blue-600 text-white hover:bg-blue-500'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isTopicCompleted ? 'Marked as Completed' : 'Mark Topic Completed'}
              </button>
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: COMPONENT COMPARISONS */}
      {activeTab === 'compare' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {COMPONENT_COMPARISONS.map((cmp) => (
              <button
                key={cmp.id}
                type="button"
                onClick={() => setSelectedComparisonId(cmp.id)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  selectedComparison.id === cmp.id
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-800 bg-[#0E1525] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {cmp.title}
              </button>
            ))}
          </div>

          <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-white">{selectedComparison.title}</h2>
                <p className="mt-0.5 text-sm text-slate-400">{selectedComparison.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onAskTutorAbout(`Comparison of ${selectedComparison.title}`)}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
                Ask AI Tutor to Compare
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">{selectedComparison.summary}</p>

            {/* Structured Comparison Matrix */}
            <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#090E1A] text-xs font-semibold text-slate-400">
                    <th className="px-4 py-3">Architectural Factor</th>
                    <th className="px-4 py-3 text-cyan-300">{selectedComparison.leftName}</th>
                    <th className="px-4 py-3 text-violet-300">{selectedComparison.rightName}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {selectedComparison.metrics.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-900/40">
                      <td className="px-4 py-3.5 font-medium text-slate-200">{row.feature}</td>
                      <td className="px-4 py-3.5 text-slate-300">{row.leftValue}</td>
                      <td className="px-4 py-3.5 text-slate-300">{row.rightValue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Practical Guidance */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#090E1A] p-4">
                <h3 className="text-sm font-semibold text-cyan-300">
                  When to rely on {selectedComparison.leftName}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {selectedComparison.whenToUseLeft}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#090E1A] p-4">
                <h3 className="text-sm font-semibold text-violet-300">
                  When to rely on {selectedComparison.rightName}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {selectedComparison.whenToUseRight}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: INTERACTIVE DATA-FLOW VISUALIZATION */}
      {activeTab === 'dataflow' && (
        <div className="space-y-6">
          {/* Scenario Selector */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DATA_FLOW_SCENARIOS.map((sc) => {
              const active = sc.id === selectedFlow.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSelectedFlowId(sc.id);
                    setActiveFlowStep(0);
                  }}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-blue-500 bg-[#121D34]'
                      : 'border-slate-800/90 bg-[#0E1525] hover:border-slate-700'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">{sc.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{sc.subtitle}</p>
                </button>
              );
            })}
          </div>

          <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-white">{selectedFlow.title}</h2>
                <p className="mt-1 text-sm text-slate-300">{selectedFlow.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFlowPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
                >
                  {isFlowPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isFlowPlaying ? 'Pause Flow' : 'Play Flow'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFlowPlaying(false);
                    setActiveFlowStep((prev) => (prev + 1) % selectedFlow.steps.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Step
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFlowStep(0);
                    setIsFlowPlaying(true);
                  }}
                  aria-label="Reset data flow animation"
                  className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Pipeline Stage */}
            <div className="mt-6 grid gap-4 md:grid-cols-4">
              {selectedFlow.steps.map((step, idx) => {
                const isActive = idx === activeFlowStep;
                const isVisited = idx < activeFlowStep;
                return (
                  <div key={step.id} className="relative flex flex-col">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlowPlaying(false);
                        setActiveFlowStep(idx);
                      }}
                      className={`flex h-full flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                        isActive
                          ? 'border-cyan-400 bg-[#11203B] shadow-lg shadow-blue-950/50'
                          : isVisited
                            ? 'border-blue-500/40 bg-[#0B1324]'
                            : 'border-slate-800 bg-[#090E1A] hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                            Stage 0{idx + 1}
                          </span>
                          <span className={isActive ? 'text-cyan-300 font-medium' : 'text-slate-500'}>
                            {isActive ? 'Active Signal' : isVisited ? 'Completed' : 'Pending'}
                          </span>
                        </div>
                        <h3 className="mt-2.5 text-base font-semibold text-white">{step.nodeLabel}</h3>
                        <p className="mt-0.5 text-xs font-medium text-blue-300">{step.role}</p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-400">{step.detail}</p>
                      </div>

                      {step.componentId && (
                        <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-slate-300">
                          Hardware unit: {getComponentById(step.componentId)?.shortName}
                        </span>
                      )}
                    </button>

                    {idx < selectedFlow.steps.length - 1 && (
                      <div
                        aria-hidden="true"
                        className="my-2 flex items-center justify-center md:absolute md:top-1/2 md:-right-3 md:z-10 md:my-0 md:-translate-y-1/2"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                            idx === activeFlowStep
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                              : 'border-slate-700 bg-[#0E1525] text-slate-500'
                          }`}
                        >
                          <ArrowRight className="h-3.5 w-3.5 rotate-90 md:rotate-0" />
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Stage Highlight Callout + Conceptual Disclaimer */}
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#090E1A] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-cyan-400">
                  Active Stage Explanation — {selectedFlow.steps[activeFlowStep]?.nodeLabel}
                </p>
                <p className="mt-1 text-sm text-slate-200">
                  {selectedFlow.steps[activeFlowStep]?.detail}
                </p>
                <p className="mt-2 text-xs text-slate-500">{selectedFlow.conceptualNote}</p>
              </div>
              {selectedFlow.steps[activeFlowStep]?.componentId && (
                <button
                  type="button"
                  onClick={() => onInspectIn3D(selectedFlow.steps[activeFlowStep].componentId!)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 whitespace-nowrap"
                >
                  <Box className="h-3.5 w-3.5 text-cyan-400" />
                  Inspect in 3D
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
