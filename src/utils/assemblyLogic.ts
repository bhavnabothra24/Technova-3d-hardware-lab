export interface AssemblyStepDef {
  stepNumber: number;
  id: string;
  title: string;
  shortLabel: string;
  targetSlotId: string;
  targetSlotLabel: string;
  requiredPartId: string;
  instruction: string;
  compatibilityNote: string;
  successMessage: string;
}

export interface AssemblyPartOption {
  id: string;
  name: string;
  specBadge: string;
  category: string;
  compatible: boolean;
  incompatibilityReason?: string;
  forStepNumber: number;
}

export interface AssemblyValidationResult {
  valid: boolean;
  message: string;
  nextCompletedSteps: number[];
  completedAll: boolean;
}

export const ASSEMBLY_STEPS: AssemblyStepDef[] = [
  {
    stepNumber: 1,
    id: 'step-motherboard',
    title: 'Select and Mount the Motherboard',
    shortLabel: 'Motherboard',
    targetSlotId: 'chassis_tray',
    targetSlotLabel: 'ATX Standoff Tray',
    requiredPartId: 'part-atx-mobo',
    instruction: 'Align the ATX motherboard with the brass chassis standoffs and rear I/O shield.',
    compatibilityNote: 'ATX Form Factor · LGA 1700 Socket · DDR5 DIMM Slots',
    successMessage: 'ATX Motherboard mounted securely on brass standoffs. Platform foundation ready.',
  },
  {
    stepNumber: 2,
    id: 'step-cpu',
    title: 'Place the CPU in the Motherboard Socket',
    shortLabel: 'CPU',
    targetSlotId: 'cpu_socket',
    targetSlotLabel: 'LGA 1700 CPU Socket',
    requiredPartId: 'part-lga1700-cpu',
    instruction: 'Match the golden triangle corner key and gently drop the LGA 1700 CPU into the socket.',
    compatibilityNote: 'Must match LGA 1700 motherboard socket pin layout.',
    successMessage: 'LGA 1700 CPU seated and locked cleanly under the retention arm.',
  },
  {
    stepNumber: 3,
    id: 'step-ram',
    title: 'Install RAM in the Memory Slots',
    shortLabel: 'RAM',
    targetSlotId: 'dimm_slots',
    targetSlotLabel: 'DDR5 DIMM Slots (A2 / B2)',
    requiredPartId: 'part-ddr5-ram',
    instruction: 'Align the center key notch and press DDR5 modules into slots A2 and B2 until latches click.',
    compatibilityNote: 'Requires DDR5 desktop DIMMs matching the motherboard memory standard.',
    successMessage: 'Dual-Channel DDR5 RAM clicked into slots A2 and B2 for full memory bandwidth.',
  },
  {
    stepNumber: 4,
    id: 'step-cooler',
    title: 'Mount the CPU Cooler',
    shortLabel: 'CPU Cooler',
    targetSlotId: 'cooler_mount',
    targetSlotLabel: 'CPU Thermal Mount',
    requiredPartId: 'part-tower-cooler',
    instruction: 'Apply thermal paste and fasten the tower heatpipe cooler evenly over the CPU IHS.',
    compatibilityNote: 'Prevents immediate thermal throttling during initial power-on.',
    successMessage: 'Tower CPU cooler mounted with thermal interface contact and PWM fan header wired.',
  },
  {
    stepNumber: 5,
    id: 'step-storage',
    title: 'Install NVMe SSD Storage',
    shortLabel: 'Storage',
    targetSlotId: 'm2_slot',
    targetSlotLabel: 'M.2 NVMe PCIe Slot',
    requiredPartId: 'part-nvme-ssd',
    instruction: 'Insert the M.2 2280 NVMe SSD at a 30° angle and fasten the retention standoff screw.',
    compatibilityNote: 'Direct PCIe 4.0 x4 storage slot for fast OS boot and app loading.',
    successMessage: 'NVMe SSD installed in M.2_1 slot—ready to host the operating system.',
  },
  {
    stepNumber: 6,
    id: 'step-gpu',
    title: 'Install the Graphics Card (GPU)',
    shortLabel: 'GPU',
    targetSlotId: 'pcie_x16',
    targetSlotLabel: 'Primary PCIe x16 Slot',
    requiredPartId: 'part-rtx-gpu',
    instruction: 'Seat the graphics card into the reinforced top PCIe x16 slot until the retention tab locks.',
    compatibilityNote: 'Uses top x16 slot wired directly to CPU PCIe lanes.',
    successMessage: 'Graphics card seated in PCIe x16 slot and secured to rear expansion bracket.',
  },
  {
    stepNumber: 7,
    id: 'step-psu',
    title: 'Connect the Power Supply Unit (PSU)',
    shortLabel: 'Power Supply',
    targetSlotId: 'psu_bay',
    targetSlotLabel: 'Lower PSU Chamber & Power Rails',
    requiredPartId: 'part-750w-psu',
    instruction: 'Mount the 750W ATX PSU and conceptually connect 24-pin ATX, 8-pin CPU, and PCIe GPU power.',
    compatibilityNote: '750W 80 PLUS Gold supplies sufficient +12V headroom for CPU and GPU.',
    successMessage: '750W Power Supply installed with 24-pin ATX, 8-pin EPS, and PCIe power rails routed.',
  },
  {
    stepNumber: 8,
    id: 'step-complete',
    title: 'Complete Computer Assembly & Run POST Check',
    shortLabel: 'Complete Build',
    targetSlotId: 'system_power',
    targetSlotLabel: 'Tempered Glass Panel & Power Switch',
    requiredPartId: 'part-final-boot',
    instruction: 'Install the tempered glass side panel and trigger the conceptual Power-On Self-Test (POST).',
    compatibilityNote: 'Verifies all 7 core hardware subsystems are seated and powered.',
    successMessage: 'POST passed! All 8 assembly steps completed—your virtual workstation booted cleanly.',
  },
];

export const ASSEMBLY_PART_TRAY: AssemblyPartOption[] = [
  {
    id: 'part-atx-mobo',
    name: 'ATX Z790 Motherboard',
    specBadge: 'LGA 1700 · DDR5 · PCIe 5.0',
    category: 'Motherboard',
    compatible: true,
    forStepNumber: 1,
  },
  {
    id: 'part-lga1700-cpu',
    name: 'Core 12-Core Processor',
    specBadge: 'LGA 1700 · 5.2 GHz Boost',
    category: 'CPU',
    compatible: true,
    forStepNumber: 2,
  },
  {
    id: 'part-legacy-cpu',
    name: 'Legacy AM3+ Processor',
    specBadge: 'PGA 942 Pin · Legacy',
    category: 'CPU',
    compatible: false,
    incompatibilityReason:
      'Socket mismatch: This legacy PGA CPU has protruding pins and does not fit an LGA 1700 motherboard socket. Select the LGA 1700 processor instead.',
    forStepNumber: 2,
  },
  {
    id: 'part-ddr5-ram',
    name: '32 GB DDR5 Memory Kit (2×16 GB)',
    specBadge: 'DDR5-6000 · Dual-Channel',
    category: 'RAM',
    compatible: true,
    forStepNumber: 3,
  },
  {
    id: 'part-ddr3-ram',
    name: '8 GB DDR3 Memory Stick',
    specBadge: 'DDR3-1600 · Legacy Notch',
    category: 'RAM',
    compatible: false,
    incompatibilityReason:
      'Memory standard mismatch: DDR3 modules have a different pin count and physical notch position than DDR5 slots. Choose the DDR5 kit.',
    forStepNumber: 3,
  },
  {
    id: 'part-tower-cooler',
    name: '4-Heatpipe Tower CPU Cooler',
    specBadge: 'LGA 1700 Bracket · PWM Fan',
    category: 'Cooling',
    compatible: true,
    forStepNumber: 4,
  },
  {
    id: 'part-nvme-ssd',
    name: '1 TB M.2 NVMe SSD',
    specBadge: 'M.2 2280 · PCIe 4.0 x4',
    category: 'Storage',
    compatible: true,
    forStepNumber: 5,
  },
  {
    id: 'part-rtx-gpu',
    name: 'Discrete 3D Graphics Card',
    specBadge: 'PCIe 4.0 x16 · 12 GB GDDR6',
    category: 'GPU',
    compatible: true,
    forStepNumber: 6,
  },
  {
    id: 'part-750w-psu',
    name: '750W Modular Power Supply',
    specBadge: '80 PLUS Gold · ATX',
    category: 'Power',
    compatible: true,
    forStepNumber: 7,
  },
  {
    id: 'part-final-boot',
    name: 'Side Panel & System Power Test',
    specBadge: 'Enclosure Seal + UEFI POST',
    category: 'Finalization',
    compatible: true,
    forStepNumber: 8,
  },
];

export function getNextRequiredStep(completedSteps: number[]): AssemblyStepDef | null {
  for (const step of ASSEMBLY_STEPS) {
    if (!completedSteps.includes(step.stepNumber)) {
      return step;
    }
  }
  return null;
}

export function getAssemblyProgressPercent(completedSteps: number[]): number {
  const uniqueValid = new Set(
    completedSteps.filter((n) => Number.isInteger(n) && n >= 1 && n <= ASSEMBLY_STEPS.length),
  );
  return Math.round((uniqueValid.size / ASSEMBLY_STEPS.length) * 100);
}

export function validateAssemblyPlacement(
  completedSteps: number[],
  partId: string,
  targetSlotId: string,
): AssemblyValidationResult {
  const normalizedCompleted = Array.from(
    new Set(completedSteps.filter((n) => n >= 1 && n <= ASSEMBLY_STEPS.length)),
  ).sort((a, b) => a - b);

  const nextStep = getNextRequiredStep(normalizedCompleted);
  if (!nextStep) {
    return {
      valid: false,
      message: 'Computer assembly is already complete. Reset the exercise to practice again.',
      nextCompletedSteps: normalizedCompleted,
      completedAll: true,
    };
  }

  const chosenPart = ASSEMBLY_PART_TRAY.find((p) => p.id === partId);
  if (!chosenPart) {
    return {
      valid: false,
      message: 'Please select a hardware component from the component tray first.',
      nextCompletedSteps: normalizedCompleted,
      completedAll: false,
    };
  }

  // Compatibility check first so learners get explicit hardware-compatibility feedback
  if (!chosenPart.compatible) {
    return {
      valid: false,
      message: chosenPart.incompatibilityReason || 'This part is incompatible with the current build.',
      nextCompletedSteps: normalizedCompleted,
      completedAll: false,
    };
  }

  // Step ordering check
  if (chosenPart.id !== nextStep.requiredPartId) {
    return {
      valid: false,
      message: `Step ${nextStep.stepNumber} comes next: ${nextStep.title}. Select the matching component before installing ${chosenPart.name}.`,
      nextCompletedSteps: normalizedCompleted,
      completedAll: false,
    };
  }

  // Target slot alignment check
  if (targetSlotId !== nextStep.targetSlotId) {
    return {
      valid: false,
      message: `Wrong placement zone: ${chosenPart.name} belongs in the ${nextStep.targetSlotLabel}, not that slot.`,
      nextCompletedSteps: normalizedCompleted,
      completedAll: false,
    };
  }

  const updatedSteps = [...normalizedCompleted, nextStep.stepNumber].sort((a, b) => a - b);
  return {
    valid: true,
    message: nextStep.successMessage,
    nextCompletedSteps: updatedSteps,
    completedAll: updatedSteps.length === ASSEMBLY_STEPS.length,
  };
}
