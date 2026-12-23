import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAssemblySteps,
  normalizeDifficulty,
  normalizeQuizPayload,
  sanitizeDisplayName,
  timestampToIso,
} from './firestoreMappers';

describe('firestoreMappers', () => {
  it('converts Firestore-like timestamps, Date, and strings to ISO', () => {
    const fixed = new Date('2026-05-01T12:00:00.000Z');
    assert.equal(timestampToIso({ toDate: () => fixed }), '2026-05-01T12:00:00.000Z');
    assert.equal(timestampToIso(fixed), '2026-05-01T12:00:00.000Z');
    assert.equal(timestampToIso('2026-05-01T12:00:00.000Z'), '2026-05-01T12:00:00.000Z');
    assert.equal(timestampToIso(null, '2026-01-01T00:00:00.000Z'), '2026-01-01T00:00:00.000Z');
  });

  it('sanitizes display names to valid Firestore length bounds (2–80)', () => {
    assert.equal(sanitizeDisplayName('  Bhavna Bothra  ', 'b@example.com'), 'Bhavna Bothra');
    assert.equal(sanitizeDisplayName('A', 'student@example.edu'), 'student');
    assert.equal(sanitizeDisplayName('', ''), 'TECHNOVA Student');
    assert.equal(sanitizeDisplayName('X'.repeat(120), 'a@b.co').length, 80);
  });

  it('normalizes difficulty to strict enum values', () => {
    assert.equal(normalizeDifficulty('Intermediate'), 'Intermediate');
    assert.equal(normalizeDifficulty('Advanced'), 'Advanced');
    assert.equal(normalizeDifficulty('Expert'), 'Beginner');
  });

  it('deduplicates, sorts, and clamps assembly steps to 1..8', () => {
    assert.deepEqual(normalizeAssemblySteps([3, 1, 3, 99, 0, 2, '4']), [1, 2, 3, 4]);
    assert.deepEqual(normalizeAssemblySteps('bad'), []);
  });

  it('clamps quiz payloads to match Firestore rules invariants', () => {
    assert.deepEqual(
      normalizeQuizPayload({
        topic: '  CPU Architecture  ',
        difficulty: 'Unknown',
        score: 99,
        totalQuestions: 5,
      }),
      {
        topic: 'CPU Architecture',
        difficulty: 'Beginner',
        score: 5,
        totalQuestions: 5,
      },
    );
  });
});
