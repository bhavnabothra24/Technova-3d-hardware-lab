import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSEMBLY_STEPS,
  getAssemblyProgressPercent,
  getNextRequiredStep,
  validateAssemblyPlacement,
} from './assemblyLogic';

test('assembly defines all 8 sequential steps', () => {
  assert.equal(ASSEMBLY_STEPS.length, 8);
  assert.equal(getNextRequiredStep([])?.stepNumber, 1);
  assert.equal(getAssemblyProgressPercent([]), 0);
});

test('rejects incompatible DDR3 RAM with compatibility explanation', () => {
  const result = validateAssemblyPlacement([1, 2], 'part-ddr3-ram', 'dimm_slots');
  assert.equal(result.valid, false);
  assert.match(result.message, /DDR3/i);
  assert.deepEqual(result.nextCompletedSteps, [1, 2]);
});

test('rejects incompatible PGA CPU on LGA 1700 motherboard', () => {
  const result = validateAssemblyPlacement([1], 'part-legacy-cpu', 'cpu_socket');
  assert.equal(result.valid, false);
  assert.match(result.message, /Socket mismatch/i);
});

test('rejects out-of-order component installation', () => {
  const result = validateAssemblyPlacement([], 'part-rtx-gpu', 'pcie_x16');
  assert.equal(result.valid, false);
  assert.match(result.message, /Step 1 comes next/i);
});

test('rejects wrong slot placement for valid component', () => {
  const result = validateAssemblyPlacement([1], 'part-lga1700-cpu', 'pcie_x16');
  assert.equal(result.valid, false);
  assert.match(result.message, /LGA 1700 CPU Socket/i);
});

test('completes full 8-step PC assembly flow cleanly', () => {
  let completed: number[] = [];
  for (const step of ASSEMBLY_STEPS) {
    const res = validateAssemblyPlacement(completed, step.requiredPartId, step.targetSlotId);
    assert.equal(res.valid, true, `Step ${step.stepNumber} should succeed`);
    completed = res.nextCompletedSteps;
  }
  assert.equal(completed.length, 8);
  assert.equal(getAssemblyProgressPercent(completed), 100);
  assert.equal(getNextRequiredStep(completed), null);
});
