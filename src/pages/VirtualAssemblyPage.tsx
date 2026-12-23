import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Layers,
  Power,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  ASSEMBLY_PART_TRAY,
  ASSEMBLY_STEPS,
  getAssemblyProgressPercent,
  getNextRequiredStep,
  validateAssemblyPlacement,
} from '../utils/assemblyLogic';

interface VirtualAssemblyPageProps {
  completedSteps: number[];
  isAuthenticated?: boolean;
  onSaveProgress: (nextSteps: number[]) => Promise<void>;
  onNavigateTo3D: () => void;
}

export const VirtualAssemblyPage: React.FC<VirtualAssemblyPageProps> = ({
  completedSteps,
  isAuthenticated = false,
  onSaveProgress,
  onNavigateTo3D,
}) => {
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [draggedPartId, setDraggedPartId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string }>({
    type: 'info',
    text: 'Select a component from the hardware tray (or drag it) and place it into the highlighted zone inside the PC chassis.',
  });
  const [saving, setSaving] = useState(false);

  const nextStep = getNextRequiredStep(completedSteps);
  const progressPct = getAssemblyProgressPercent(completedSteps);
  const isComplete = completedSteps.length === ASSEMBLY_STEPS.length;

  const attemptPlacement = async (partId: string, targetSlotId: string) => {
    const result = validateAssemblyPlacement(completedSteps, partId, targetSlotId);
    if (!result.valid) {
      setFeedback({ type: 'error', text: result.message });
      return;
    }

    setFeedback({ type: 'success', text: result.message });
    setSelectedPartId(null);
    setDraggedPartId(null);
    setSaving(true);
    try {
      await onSaveProgress(result.nextCompletedSteps);
    } finally {
      setSaving(false);
    }
  };

  const handleRestart = async () => {
    setSelectedPartId(null);
    setDraggedPartId(null);
    setFeedback({
      type: 'info',
      text: 'Assembly workbench reset. Start with Step 1: Select and Mount the ATX Motherboard.',
    });
    setSaving(true);
    try {
      await onSaveProgress([]);
    } finally {
      setSaving(false);
    }
  };

  const isStepDone = (stepNum: number) => completedSteps.includes(stepNum);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Progress Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/90 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Virtual Computer Assembly Lab</h1>
          <p className="mt-1 text-sm text-slate-400">
            Install hardware components in the correct engineering order and verify compatibility.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-sm font-semibold text-white tabular-nums">
              {completedSteps.length} / {ASSEMBLY_STEPS.length} Steps ({progressPct}%)
            </p>
            <p className="text-xs text-slate-400">
              {saving
                ? 'Saving progress…'
                : isAuthenticated
                  ? 'Saved to Cloud Firestore'
                  : 'Sign in with Google to save'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart Exercise
          </button>
        </div>
      </div>

      {/* Progress Track */}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" aria-label="Assembly steps progress">
        {ASSEMBLY_STEPS.map((step) => {
          const done = isStepDone(step.stepNumber);
          const current = nextStep?.stepNumber === step.stepNumber;
          return (
            <div
              key={step.id}
              className={`rounded-lg border px-2.5 py-2 text-xs ${
                done
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : current
                    ? 'border-blue-500 bg-blue-500/15 text-blue-200'
                    : 'border-slate-800 bg-[#0E1525] text-slate-500'
              }`}
            >
              <span className="block font-mono text-[10px] tabular-nums">Step {step.stepNumber}</span>
              <span className="mt-0.5 block truncate font-medium">{step.shortLabel}</span>
            </div>
          );
        })}
      </div>

      {/* Feedback Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
          feedback.type === 'success'
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
            : feedback.type === 'error'
              ? 'border-amber-500/50 bg-amber-500/10 text-amber-200'
              : 'border-slate-800 bg-[#0E1525] text-slate-200'
        }`}
      >
        {feedback.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />}
        {feedback.type === 'error' && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />}
        {feedback.type === 'info' && <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />}
        <div className="flex-1">
          <p className="font-medium">{feedback.text}</p>
        </div>
      </div>

      {/* Main Two-Zone Assembly Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Zone (7 cols): Interactive Desktop Chassis Blueprint */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">ATX Mid-Tower Assembly Workspace</h2>
              <p className="text-xs text-slate-400">
                {selectedPartId
                  ? 'Now click a target zone inside the chassis to install your selected component.'
                  : 'Click or drag a component from the tray on the right into its matching chassis slot.'}
              </p>
            </div>
            {isComplete && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                POST Verified
              </span>
            )}
          </div>

          {/* Visual PC Chassis Frame */}
          <div className="relative rounded-2xl border-2 border-slate-700 bg-[#080D18] p-4 sm:p-5">
            {/* Upper Main Chamber: Motherboard + Internal Slots */}
            <div className="grid gap-3 md:grid-cols-12">
              {/* Motherboard Zone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                  if (pid && !isStepDone(1)) attemptPlacement(pid, 'chassis_tray');
                }}
                className={`rounded-xl border p-4 transition-all md:col-span-12 ${
                  isStepDone(1)
                    ? 'border-blue-500/50 bg-[#0E1A30]'
                    : nextStep?.targetSlotId === 'chassis_tray'
                      ? 'border-dashed border-cyan-400 bg-cyan-500/5'
                      : 'border-dashed border-slate-700 bg-[#0B1120]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-400" />
                    <span className="text-xs font-semibold text-white">
                      {isStepDone(1) ? 'ATX Z790 Motherboard Installed' : 'Zone 1: ATX Standoff Tray'}
                    </span>
                  </div>
                  {!isStepDone(1) && (
                    <button
                      type="button"
                      onClick={() => attemptPlacement(selectedPartId ?? '', 'chassis_tray')}
                      className="rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Place in ATX Tray
                    </button>
                  )}
                </div>

                {/* Sub-slots on the Motherboard */}
                <div className="mt-4 grid gap-3 sm:grid-cols-12">
                  {/* CPU Socket & Cooler Mount */}
                  <div className="space-y-2 sm:col-span-6">
                    <button
                      type="button"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                        if (pid) attemptPlacement(pid, isStepDone(2) ? 'cooler_mount' : 'cpu_socket');
                      }}
                      onClick={() =>
                        attemptPlacement(selectedPartId ?? '', isStepDone(2) ? 'cooler_mount' : 'cpu_socket')
                      }
                      className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                        isStepDone(4)
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : isStepDone(2)
                            ? nextStep?.targetSlotId === 'cooler_mount'
                              ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                              : 'border-blue-500/50 bg-blue-500/10'
                            : nextStep?.targetSlotId === 'cpu_socket'
                              ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                              : 'border-slate-700/80 bg-[#0A101E] hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                          LGA 1700 CPU & Cooler Zone
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {isStepDone(4) ? 'CPU + Cooler' : isStepDone(2) ? 'CPU Seated' : 'Empty'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-400">
                        {isStepDone(4)
                          ? 'Processor seated with 4-heatpipe tower cooler locked.'
                          : isStepDone(2)
                            ? 'Step 4 target: Mount CPU Cooler over the installed processor.'
                            : 'Step 2 target: Seat LGA 1700 CPU before mounting cooler.'}
                      </p>
                    </button>

                    {/* M.2 NVMe Storage Slot */}
                    <button
                      type="button"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                        if (pid) attemptPlacement(pid, 'm2_slot');
                      }}
                      onClick={() => attemptPlacement(selectedPartId ?? '', 'm2_slot')}
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        isStepDone(5)
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : nextStep?.targetSlotId === 'm2_slot'
                            ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                            : 'border-slate-700/80 bg-[#0A101E] hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                          <HardDrive className="h-3.5 w-3.5 text-sky-400" />
                          M.2 NVMe Slot (PCIe 4.0 x4)
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {isStepDone(5) ? '1 TB SSD Installed' : 'Empty'}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* DDR5 RAM DIMM Slots */}
                  <button
                    type="button"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                      if (pid) attemptPlacement(pid, 'dimm_slots');
                    }}
                    onClick={() => attemptPlacement(selectedPartId ?? '', 'dimm_slots')}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all sm:col-span-6 ${
                      isStepDone(3)
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : nextStep?.targetSlotId === 'dimm_slots'
                          ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                          : 'border-slate-700/80 bg-[#0A101E] hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">DDR5 DIMM Slots (A2 / B2)</span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {isStepDone(3) ? '32 GB DDR5' : 'Empty'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Dual-channel memory channels wired to the CPU memory controller.
                      </p>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {[0, 1, 2, 3].map((slot) => (
                        <div
                          key={slot}
                          className={`h-14 flex-1 rounded border ${
                            isStepDone(3) && (slot === 1 || slot === 3)
                              ? 'border-violet-400 bg-violet-500/35'
                              : 'border-slate-700 bg-slate-900'
                          }`}
                        />
                      ))}
                    </div>
                  </button>

                  {/* Primary PCIe x16 GPU Slot */}
                  <button
                    type="button"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                      if (pid) attemptPlacement(pid, 'pcie_x16');
                    }}
                    onClick={() => attemptPlacement(selectedPartId ?? '', 'pcie_x16')}
                    className={`rounded-xl border p-3.5 text-left transition-all sm:col-span-12 ${
                      isStepDone(6)
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : nextStep?.targetSlotId === 'pcie_x16'
                          ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                          : 'border-slate-700/80 bg-[#0A101E] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">Primary PCIe 4.0 x16 Graphics Slot</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {isStepDone(6) ? 'Discrete GPU Seated' : 'Empty'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Reinforced metallic expansion slot linking the GPU directly to 16 CPU PCIe lanes.
                    </p>
                  </button>
                </div>
              </div>

              {/* Lower Shroud Chamber: Power Supply & Final Boot Panel */}
              <button
                type="button"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                  if (pid) attemptPlacement(pid, 'psu_bay');
                }}
                onClick={() => attemptPlacement(selectedPartId ?? '', 'psu_bay')}
                className={`rounded-xl border p-4 text-left transition-all md:col-span-7 ${
                  isStepDone(7)
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : nextStep?.targetSlotId === 'psu_bay'
                      ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                      : 'border-slate-700/80 bg-[#0A101E] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Lower Chamber: Power Supply Bay</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {isStepDone(7) ? '750W Wired' : 'Empty'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Routes 24-pin ATX, 8-pin CPU EPS, and PCIe +12V power lines.
                </p>
              </button>

              <button
                type="button"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const pid = draggedPartId || e.dataTransfer.getData('text/plain');
                  if (pid) attemptPlacement(pid, 'system_power');
                }}
                onClick={() => attemptPlacement(selectedPartId ?? '', 'system_power')}
                className={`rounded-xl border p-4 text-left transition-all md:col-span-5 ${
                  isStepDone(8)
                    ? 'border-emerald-500/50 bg-emerald-500/15'
                    : nextStep?.targetSlotId === 'system_power'
                      ? 'border-dashed border-cyan-400 bg-cyan-500/10'
                      : 'border-slate-700/80 bg-[#0A101E] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Power className="h-3.5 w-3.5 text-amber-400" />
                    Case Panel & Power Test
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {isStepDone(8) ? 'Boot OK' : 'Pending'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">Final Step 8 verification & UEFI POST.</p>
              </button>
            </div>
          </div>

          {isComplete && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div>
                <p className="text-sm font-semibold text-emerald-200">Desktop Computer Assembly Completed</p>
                <p className="text-xs text-emerald-300/80">
                  Every major hardware subsystem is installed, compatible, and verified in your progress log.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateTo3D}
                className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                Inspect Assembled PC in 3D
              </button>
            </div>
          )}
        </section>

        {/* Right Zone (5 cols): Active Step Guide & Hardware Component Tray */}
        <aside className="space-y-4 lg:col-span-5">
          {/* Active Step Card */}
          <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
            {nextStep ? (
              <>
                <p className="font-mono text-xs font-semibold text-cyan-400">
                  Current Objective · Step {nextStep.stepNumber} of {ASSEMBLY_STEPS.length}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-white">{nextStep.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{nextStep.instruction}</p>
                <p className="mt-2.5 text-xs text-slate-400">
                  Compatibility rule: <span className="text-slate-200">{nextStep.compatibilityNote}</span>
                </p>
              </>
            ) : (
              <>
                <p className="font-mono text-xs font-semibold text-emerald-400">All 8 Steps Complete</p>
                <h2 className="mt-1 text-lg font-semibold text-white">Workstation Ready for Boot</h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  You successfully assembled a complete desktop PC. Click Restart Exercise anytime to practice again.
                </p>
              </>
            )}
          </div>

          {/* Component Tray */}
          <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Available Hardware Tray</h3>
              <span className="text-xs text-slate-400">Click to select or drag</span>
            </div>

            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {ASSEMBLY_PART_TRAY.map((part) => {
                const installed = part.compatible && isStepDone(part.forStepNumber);
                const selected = selectedPartId === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    disabled={installed}
                    draggable={!installed}
                    onDragStart={(e) => {
                      setDraggedPartId(part.id);
                      setSelectedPartId(part.id);
                      e.dataTransfer.setData('text/plain', part.id);
                    }}
                    onClick={() => {
                      if (installed) return;
                      setSelectedPartId(selected ? null : part.id);
                      setFeedback({
                        type: 'info',
                        text: `Selected "${part.name}". Now click its target slot in the chassis workspace to install.`,
                      });
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                      installed
                        ? 'cursor-not-allowed border-emerald-500/25 bg-emerald-500/5 opacity-60'
                        : selected
                          ? 'border-blue-400 bg-blue-600/20'
                          : 'border-slate-800 bg-[#090E1A] hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{part.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {part.category} · {part.specBadge}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium">
                      {installed ? (
                        <span className="text-emerald-400">Installed</span>
                      ) : selected ? (
                        <span className="text-cyan-300">Selected</span>
                      ) : (
                        <span className="text-slate-400">Select</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
