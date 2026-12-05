import test from 'node:test';
import assert from 'node:assert/strict';
import { FALLBACK_QUIZ_BANK } from '../data/hardwareData';
import {
  calculateStreakDays,
  computeLearningStats,
  gradeQuizAnswers,
  selectFallbackQuizQuestions,
} from './quizLogic';

test('selectFallbackQuizQuestions returns exact count and prioritizes topic/difficulty match', () => {
  const qs = selectFallbackQuizQuestions(FALLBACK_QUIZ_BANK, 'CPU Architecture', 'Beginner', 3);
  assert.equal(qs.length, 3);
  assert.equal(qs[0].topic, 'CPU Architecture');
  assert.equal(qs[0].difficulty, 'Beginner');
});

test('gradeQuizAnswers calculates accurate score and percentage', () => {
  const qs = FALLBACK_QUIZ_BANK.slice(0, 4);
  const answers: Record<string, string> = {
    [qs[0].id]: qs[0].correctAnswer,
    [qs[1].id]: qs[1].correctAnswer,
    [qs[2].id]: 'Wrong Option',
    [qs[3].id]: qs[3].correctAnswer,
  };
  const graded = gradeQuizAnswers(qs, answers);
  assert.equal(graded.score, 3);
  assert.equal(graded.totalQuestions, 4);
  assert.equal(graded.percentage, 75);
  assert.equal(graded.results[2].isCorrect, false);
});

test('calculateStreakDays counts consecutive active days accurately', () => {
  const ref = new Date('2026-12-05T12:00:00Z');
  const streak = calculateStreakDays(
    ['2026-12-05T08:00:00Z', '2026-12-04T15:00:00Z', '2026-12-03T09:00:00Z', '2026-12-01T09:00:00Z'],
    ref,
  );
  assert.equal(streak, 3);
  assert.equal(calculateStreakDays([], ref), 0);
});

test('computeLearningStats returns zeroed stats when no user activity exists', () => {
  const stats = computeLearningStats({
    totalComponents: 10,
    totalTopics: 8,
    progressRecords: [],
    quizResults: [],
    assemblyCompletedSteps: 0,
  });
  assert.equal(stats.topicsCompleted, 0);
  assert.equal(stats.quizAttempts, 0);
  assert.equal(stats.averageQuizScore, 0);
  assert.equal(stats.learningProgressPercent, 0);
});
