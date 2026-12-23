import type { ComponentId, QuizQuestion } from '../data/hardwareData';
import type { LearningAnalyticsSummary, ProgressRecord, QuizHistoryRecord } from '../utils/quizLogic';

export interface DashboardPayload {
  user: { id: string | number; name: string; email: string; created_at: string };
  stats: LearningAnalyticsSummary;
  recentComponents: Array<{ id: ComponentId; name: string; category: string; viewedAt: string }>;
  recommendedTopics: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    estimatedMinutes: number;
    relatedComponentId?: ComponentId;
    completionStatus: 'not_started' | 'in_progress' | 'completed';
  }>;
  quizHistory: QuizHistoryRecord[];
  progressRecords: ProgressRecord[];
  assembly: { completedSteps: number[]; updatedAt: string };
  isSampleDataLoaded: boolean;
  aiConfigured: boolean;
}

export interface ChatHistoryItem {
  id: string | number;
  question: string;
  response: string;
  is_demo: number;
  created_at: string;
}

export interface TutorHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth: () => requestJson<{ status: string; aiConfigured: boolean }>('/api/health'),

  sendTutorMessage: (question: string, contextComponent?: string, history?: TutorHistoryTurn[]) =>
    requestJson<{
      id: string | number;
      question: string;
      response: string;
      mode: 'live' | 'demo';
      notice?: string;
      created_at: string;
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question, contextComponent, history }),
    }),

  explainConcept: (topic: string, modeType: 'simple' | 'revision_notes' | 'wrong_answer', details?: string) =>
    requestJson<{ explanation: string; mode: 'live' | 'demo'; notice?: string }>('/api/ai/explain', {
      method: 'POST',
      body: JSON.stringify({ topic, modeType, details }),
    }),

  generateQuiz: (topic: string, difficulty: 'Beginner' | 'Intermediate' | 'Advanced', count: number) =>
    requestJson<{ questions: QuizQuestion[]; mode: 'live' | 'demo'; notice?: string }>('/api/ai/generate-quiz', {
      method: 'POST',
      body: JSON.stringify({ topic, difficulty, count }),
    }),
};
