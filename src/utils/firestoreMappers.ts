export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

const VALID_DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export function timestampToIso(value: unknown, fallbackIso = new Date().toISOString()): string {
  if (!value) return fallbackIso;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? fallbackIso : parsed.toISOString();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallbackIso : value.toISOString();
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(d.getTime()) ? fallbackIso : d.toISOString();
  }
  return fallbackIso;
}

export function sanitizeDisplayName(rawName: string | null | undefined, email: string | null | undefined): string {
  const cleaned = (rawName ?? '').trim().slice(0, 80);
  if (cleaned.length >= 2) return cleaned;
  const emailPrefix = (email ?? '').split('@')[0]?.trim().slice(0, 80) ?? '';
  if (emailPrefix.length >= 2) return emailPrefix;
  return 'TECHNOVA Student';
}

export function normalizeDifficulty(raw: unknown): DifficultyLevel {
  const text = String(raw ?? '').trim();
  return VALID_DIFFICULTIES.includes(text as DifficultyLevel)
    ? (text as DifficultyLevel)
    : 'Beginner';
}

export function normalizeAssemblySteps(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const valid = raw
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);
  return Array.from(new Set(valid)).sort((a, b) => a - b).slice(0, 8);
}

export function normalizeQuizPayload(params: {
  topic: string;
  difficulty: string;
  score: number;
  totalQuestions: number;
}): {
  topic: string;
  difficulty: DifficultyLevel;
  score: number;
  totalQuestions: number;
} {
  const topic = params.topic.trim().slice(0, 80) || 'Hardware Quiz';
  const difficulty = normalizeDifficulty(params.difficulty);
  const totalQuestions = Math.max(1, Math.min(50, Math.round(params.totalQuestions)));
  const score = Math.max(0, Math.min(totalQuestions, Math.round(params.score)));
  return { topic, difficulty, score, totalQuestions };
}
