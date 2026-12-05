import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  MessageSquare,
  RotateCcw,
  Tag,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { HARDWARE_COMPONENTS, getComponentById, type ComponentId } from '../data/hardwareData';
import { HardwareLabCanvas, type CameraPreset } from '../components/three/HardwareLabCanvas';

interface HardwareLabPageProps {
  selectedComponentId: ComponentId | null;
  onSelectComponent: (id: ComponentId | null) => void;
  onAskTutorAbout: (componentName: string) => void;
  onOpenExplorerFor: (componentId: ComponentId) => void;
}

export const HardwareLabPage: React.FC<HardwareLabPageProps> = ({
  selectedComponentId,
  onSelectComponent,
  onAskTutorAbout,
  onOpenExplorerFor,
}) => {
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [showLabels, setShowLabels] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [cameraCommand, setCameraCommand] = useState<{ preset: CameraPreset; seq: number }>({
    preset: 'default',
    seq: 0,
  });

  const selectedComponent = selectedComponentId ? getComponentById(selectedComponentId) : null;
  const isExploded = explodeAmount > 0.05;

  const toggleExplodedView = () => {
    if (isExploded) {
      setExplodeAmount(0);
      setShowLabels(false);
    } else {
      setExplodeAmount(1);
      setShowLabels(true);
    }
  };

  const triggerCamera = (preset: CameraPreset) => {
    setCameraCommand((prev) => ({ preset, seq: prev.seq + 1 }));
  };

  return (
    <div className="relative flex h-[calc(100vh-4rem)] min-h-[580px] w-full flex-col overflow-hidden bg-[#070B14]">
      {/* Main unobstructed 3D viewport */}
      <div className="relative flex-1">
        <HardwareLabCanvas
          selectedComponentId={selectedComponentId}
          onSelectComponent={onSelectComponent}
          explodeAmount={explodeAmount}
          showLabels={showLabels}
          cameraCommand={cameraCommand}
        />

        {/* Minimal Top-Left Viewport Title (hidden when 3D labels are shown to prevent overlap) */}
        {!showLabels && (
          <div className="pointer-events-none absolute top-4 left-4 z-10 hidden sm:block">
            <div className="rounded-lg border border-slate-800 bg-[#0E1525]/92 px-3.5 py-2">
              <h1 className="text-sm font-semibold text-white">3D Desktop Computer Laboratory</h1>
              <p className="text-xs text-slate-400">
                Drag to orbit · Scroll to zoom · Click any component to inspect
              </p>
            </div>
          </div>
        )}

        {/* Right-Hand Component Information Drawer (Only opens when a component is selected) */}
        {selectedComponent && (
          <aside
            aria-label="Selected hardware component details"
            className={`absolute top-4 right-4 z-20 flex w-[min(370px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#0E1525]/97 shadow-2xl transition-[bottom] duration-200 ${
              dockOpen ? 'bottom-40' : 'bottom-16'
            }`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
              <div>
                <p className="text-xs font-medium text-cyan-400">{selectedComponent.category}</p>
                <h2 className="mt-0.5 text-lg font-semibold text-white">{selectedComponent.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectComponent(null)}
                aria-label="Close component information panel"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-400">Overview</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{selectedComponent.definition}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-400">Primary Function</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{selectedComponent.mainFunction}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-400">Key Specifications</h3>
                <dl className="mt-2 divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090E1A]">
                  {selectedComponent.specifications.map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <dt className="text-slate-400">{spec.label}</dt>
                      <dd className="text-right font-mono font-medium text-slate-100 tabular-nums">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-400">Core Concepts</h3>
                <ul className="mt-2 space-y-2">
                  {selectedComponent.subConcepts.slice(0, 4).map((sc) => (
                    <li key={sc.name} className="rounded-lg border border-slate-800/90 bg-[#090E1A] p-2.5">
                      <p className="text-xs font-semibold text-slate-100">{sc.name}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{sc.summary}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-800 bg-[#0B101D] px-4 py-3">
              <button
                type="button"
                onClick={() => onAskTutorAbout(selectedComponent.name)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Ask AI Tutor
              </button>
              <button
                type="button"
                onClick={() => onOpenExplorerFor(selectedComponent.id)}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
              >
                Full Guide
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </aside>
        )}

        {/* Unified Collapsible Bottom Control Dock (Zero Center Occlusion) */}
        <div className="pointer-events-none absolute right-0 bottom-4 left-0 z-20 flex flex-col items-center px-3">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-slate-700/80 bg-[#0E1525]/96 px-3.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:text-white"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            {dockOpen ? 'Hide Controls' : 'Show Controls'}
          </button>

          {dockOpen && (
            <div className="pointer-events-auto w-full max-w-[960px] rounded-xl border border-slate-700/80 bg-[#0E1525]/96 px-4 py-3 shadow-2xl">
              {/* Row 1: Exploded View, Slider, Labels, Camera Presets, Reset */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleExplodedView}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isExploded
                        ? 'bg-blue-600 text-white hover:bg-blue-500'
                        : 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {isExploded ? 'Restore Assembled' : 'Exploded View'}
                  </button>

                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="whitespace-nowrap">Separation</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(explodeAmount * 100)}
                      onChange={(e) => setExplodeAmount(Number(e.target.value) / 100)}
                      aria-label="Exploded view separation percentage"
                      className="h-1.5 w-24 cursor-pointer accent-blue-500"
                    />
                    <span className="w-9 font-mono text-xs text-cyan-300 tabular-nums">
                      {Math.round(explodeAmount * 100)}%
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      showLabels
                        ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5" />
                    {showLabels ? 'Labels On' : 'Labels Off'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'default', label: '3/4 View' },
                      { id: 'interior', label: 'Interior' },
                      { id: 'top', label: 'Top' },
                      { id: 'rear', label: 'Rear' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => triggerCamera(cam.id)}
                      className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white whitespace-nowrap"
                    >
                      {cam.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectComponent(null);
                      setExplodeAmount(0);
                      setShowLabels(false);
                      triggerCamera('default');
                    }}
                    className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Camera
                  </button>
                </div>
              </div>

              {/* Row 2: Quick Component Selector for all 10 hardware parts */}
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="mr-1 shrink-0 text-xs font-medium text-slate-400">Components:</span>
                {HARDWARE_COMPONENTS.map((comp) => {
                  const active = selectedComponentId === comp.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => onSelectComponent(active ? null : comp.id)}
                      className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      {comp.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
