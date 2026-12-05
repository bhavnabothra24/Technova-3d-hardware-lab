import type { ComponentId, QuizQuestion } from '../data/hardwareData';
import type { LearningAnalyticsSummary, ProgressRecord, QuizHistoryRecord } from '../utils/quizLogic';

export interface DashboardPayload {
  user: { id: number; name: string; email: string; created_at: string };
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
  id: number;
  question: string;
  response: string;
  is_demo: number;
  created_at: string;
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
  getDashboard: () => requestJson<DashboardPayload>('/api/dashboard'),

  updateProfile: (name: string, email: string) =>
    requestJson<{ user: { id: number; name: string; email: string; created_at: string } }>('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ name, email }),
    }),

  recordComponentView: (componentId: ComponentId) =>
    requestJson<{ recordedComponent: string }>('/api/progress', {
      method: 'POST',
      body: JSON.stringify({ componentId }),
    }),

  updateTopicProgress: (topicId: string, completionStatus: 'not_started' | 'in_progress' | 'completed') =>
    requestJson<{ progress: ProgressRecord }>('/api/progress', {
      method: 'POST',
      body: JSON.stringify({ topicId, completionStatus }),
    }),

  getAssemblyProgress: () => requestJson<{ completedSteps: number[]; updatedAt: string }>('/api/assembly/progress'),

  saveAssemblyProgress: (completedSteps: number[]) =>
    requestJson<{ completedSteps: number[]; updatedAt: string }>('/api/assembly/progress', {
      method: 'POST',
      body: JSON.stringify({ completedSteps }),
    }),

  getChatHistory: () => requestJson<{ history: ChatHistoryItem[] }>('/api/ai/chat/history'),

  clearChatHistory: () => requestJson<{ cleared: boolean }>('/api/ai/chat/history', { method: 'DELETE' }),

  sendTutorMessage: (question: string, contextComponent?: string) =>
    requestJson<{
      id: number;
      question: string;
      response: string;
      mode: 'live' | 'demo';
      notice?: string;
      created_at: string;
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question, contextComponent }),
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

  submitQuiz: (topic: string, difficulty: string, score: number, totalQuestions: number) =>
    requestJson<{ result: QuizHistoryRecord }>('/api/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ topic, difficulty, score, totalQuestions }),
    }),

  loadSampleDemoData: () => requestJson<{ loaded: boolean }>('/api/demo/load-sample', { method: 'POST' }),

  resetProgress: () => requestJson<{ reset: boolean }>('/api/demo/reset', { method: 'POST' }),
};
