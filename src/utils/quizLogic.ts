import type { QuizQuestion } from '../data/hardwareData';

export interface GradedQuestionResult {
  questionId: string;
  question: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizGradeSummary {
  score: number;
  totalQuestions: number;
  percentage: number;
  results: GradedQuestionResult[];
}

export interface QuizHistoryRecord {
  id: string | number;
  topic: string;
  difficulty: string;
  score: number;
  total_questions: number;
  completed_at: string;
}

export interface ProgressRecord {
  topic_id: string;
  completion_status: 'not_started' | 'in_progress' | 'completed';
  updated_at: string;
}

export interface LearningAnalyticsSummary {
  totalComponents: number;
  totalTopics: number;
  topicsExplored: number;
  topicsCompleted: number;
  quizAttempts: number;
  averageQuizScore: number;
  learningProgressPercent: number;
  learningStreakDays: number;
  assemblyCompletedSteps: number;
  assemblyTotalSteps: number;
}

export function selectFallbackQuizQuestions(
  bank: QuizQuestion[],
  topic: string,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  count: number,
): QuizQuestion[] {
  const safeCount = Math.max(1, Math.min(count, bank.length));
  const topicLower = topic.trim().toLowerCase();
  const isAllTopics = topicLower === 'all topics' || topicLower === 'all' || topicLower === '';

  const exactMatches = bank.filter(
    (q) =>
      (isAllTopics || q.topic.toLowerCase().includes(topicLower) || topicLower.includes(q.topic.toLowerCase())) &&
      q.difficulty === difficulty,
  );

  const topicMatches = bank.filter(
    (q) =>
      (isAllTopics || q.topic.toLowerCase().includes(topicLower) || topicLower.includes(q.topic.toLowerCase())) &&
      !exactMatches.some((e) => e.id === q.id),
  );

  const difficultyMatches = bank.filter(
    (q) =>
      q.difficulty === difficulty &&
      !exactMatches.some((e) => e.id === q.id) &&
      !topicMatches.some((t) => t.id === q.id),
  );

  const remaining = bank.filter(
    (q) =>
      !exactMatches.some((e) => e.id === q.id) &&
      !topicMatches.some((t) => t.id === q.id) &&
      !difficultyMatches.some((d) => d.id === q.id),
  );

  return [...exactMatches, ...topicMatches, ...difficultyMatches, ...remaining].slice(0, safeCount);
}

export function gradeQuizAnswers(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, string>,
): QuizGradeSummary {
  if (questions.length === 0) {
    return { score: 0, totalQuestions: 0, percentage: 0, results: [] };
  }

  let score = 0;
  const results: GradedQuestionResult[] = questions.map((q) => {
    const selected = selectedAnswers[q.id] ?? '';
    const isCorrect = selected.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
    if (isCorrect) score += 1;
    return {
      questionId: q.id,
      question: q.question,
      selectedAnswer: selected,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const percentage = Math.round((score / questions.length) * 100);
  return {
    score,
    totalQuestions: questions.length,
    percentage,
    results,
  };
}

export function calculateStreakDays(isoTimestamps: string[], referenceDate = new Date()): number {
  if (isoTimestamps.length === 0) return 0;

  const uniqueDays = new Set<string>();
  for (const ts of isoTimestamps) {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      uniqueDays.add(d.toISOString().slice(0, 10));
    }
  }
  if (uniqueDays.size === 0) return 0;

  const sortedDays = Array.from(uniqueDays).sort().reverse();
  const todayStr = referenceDate.toISOString().slice(0, 10);
  const yesterday = new Date(referenceDate.getTime() - 86_400_000).toISOString().slice(0, 10);

  if (sortedDays[0] !== todayStr && sortedDays[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = new Date(`${sortedDays[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${sortedDays[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((prev - curr) / 86_400_000);
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function computeLearningStats(params: {
  totalComponents: number;
  totalTopics: number;
  progressRecords: ProgressRecord[];
  quizResults: QuizHistoryRecord[];
  assemblyCompletedSteps: number;
  assemblyTotalSteps?: number;
  activityTimestamps?: string[];
}): LearningAnalyticsSummary {
  const {
    totalComponents,
    totalTopics,
    progressRecords,
    quizResults,
    assemblyCompletedSteps,
    assemblyTotalSteps = 8,
    activityTimestamps = [],
  } = params;

  const topicsCompleted = progressRecords.filter((p) => p.completion_status === 'completed').length;
  const topicsExplored = progressRecords.filter(
    (p) => p.completion_status === 'completed' || p.completion_status === 'in_progress',
  ).length;

  const quizAttempts = quizResults.length;
  const averageQuizScore =
    quizAttempts === 0
      ? 0
      : Math.round(
          quizResults.reduce((acc, q) => {
            const pct = q.total_questions > 0 ? (q.score / q.total_questions) * 100 : 0;
            return acc + pct;
          }, 0) / quizAttempts,
        );

  // Overall learning progress blends topic completion (60%), assembly progress (25%), and quiz engagement (15%)
  const topicRatio = totalTopics > 0 ? Math.min(1, topicsCompleted / totalTopics) : 0;
  const assemblyRatio = assemblyTotalSteps > 0 ? Math.min(1, assemblyCompletedSteps / assemblyTotalSteps) : 0;
  const quizRatio = Math.min(1, quizAttempts / 3);
  const learningProgressPercent = Math.round(topicRatio * 60 + assemblyRatio * 25 + quizRatio * 15);

  const allDates = [
    ...progressRecords.map((p) => p.updated_at),
    ...quizResults.map((q) => q.completed_at),
    ...activityTimestamps,
  ];
  const learningStreakDays = calculateStreakDays(allDates);

  return {
    totalComponents,
    totalTopics,
    topicsExplored,
    topicsCompleted,
    quizAttempts,
    averageQuizScore,
    learningProgressPercent,
    learningStreakDays,
    assemblyCompletedSteps,
    assemblyTotalSteps,
  };
}
