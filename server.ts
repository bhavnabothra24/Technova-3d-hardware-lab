import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  COMPONENT_COMPARISONS,
  DATA_FLOW_SCENARIOS,
  HARDWARE_COMPONENTS,
  LEARNING_TOPICS,
  getComponentById,
} from './src/data/hardwareData';
import { computeLearningStats } from './src/utils/quizLogic';
import { validateProfileInput } from './src/utils/profileValidation';
import {
  clearChatHistory,
  getAssemblyProgress,
  getChatHistory,
  getIsSampleDataLoaded,
  getProgressList,
  getQuizHistory,
  getRecentComponentIds,
  getUser,
  loadSampleDemoProgress,
  recordRecentComponent,
  resetUserProgress,
  saveAssemblyProgress,
  saveChatMessage,
  saveQuizResult,
  updateUserProfile,
  upsertTopicProgress,
} from './server/db';
import { askTutorChat, explainHardwareConcept, generateAIQuiz } from './server/gemini';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // User Profile
  app.get('/api/user/profile', (_req: Request, res: Response) => {
    const user = getUser();
    if (!user) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    res.json({ user });
  });

  app.put('/api/user/profile', (req: Request, res: Response) => {
    const { name, email } = req.body ?? {};
    const validation = validateProfileInput(name, email);
    if (!validation.valid) {
      const firstError = validation.errors.name || validation.errors.email || 'Invalid profile input.';
      res.status(400).json({ error: firstError, errors: validation.errors });
      return;
    }
    const updated = updateUserProfile(validation.name, validation.email);
    res.json({ user: updated });
  });

  // 1. Hardware Components
  app.get('/api/components', (_req: Request, res: Response) => {
    res.json({
      components: HARDWARE_COMPONENTS,
      comparisons: COMPONENT_COMPARISONS,
      dataFlowScenarios: DATA_FLOW_SCENARIOS,
    });
  });

  app.get('/api/components/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const component = getComponentById(id);
    if (!component) {
      res.status(404).json({ error: `Hardware component '${id}' not found.` });
      return;
    }
    recordRecentComponent(component.id);
    res.json({ component });
  });

  // 2. Topics
  app.get('/api/topics', (_req: Request, res: Response) => {
    const progress = getProgressList();
    const statusMap = new Map(progress.map((p) => [p.topic_id, p.completion_status]));
    const topics = LEARNING_TOPICS.map((t) => ({
      ...t,
      completionStatus: statusMap.get(t.id) ?? 'not_started',
    }));
    res.json({ topics });
  });

  // 3. Dashboard Overview
  app.get('/api/dashboard', (_req: Request, res: Response) => {
    const user = getUser();
    const progressRecords = getProgressList();
    const quizHistory = getQuizHistory();
    const assembly = getAssemblyProgress();
    const recentRows = getRecentComponentIds(undefined, 5);
    const chatHistory = getChatHistory();

    const stats = computeLearningStats({
      totalComponents: HARDWARE_COMPONENTS.length,
      totalTopics: LEARNING_TOPICS.length,
      progressRecords,
      quizResults: quizHistory,
      assemblyCompletedSteps: assembly.completedSteps.length,
      activityTimestamps: [
        ...recentRows.map((r) => r.viewed_at),
        ...chatHistory.map((c) => c.created_at),
        assembly.completedSteps.length > 0 ? assembly.updatedAt : '',
      ].filter(Boolean),
    });

    const recentComponents = recentRows
      .map((r) => {
        const comp = getComponentById(r.component_id);
        return comp ? { id: comp.id, name: comp.shortName, category: comp.category, viewedAt: r.viewed_at } : null;
      })
      .filter(Boolean);

    const statusMap = new Map(progressRecords.map((p) => [p.topic_id, p.completion_status]));
    const recommendedTopics = LEARNING_TOPICS.map((t) => ({
      ...t,
      completionStatus: statusMap.get(t.id) ?? 'not_started',
    }))
      .sort((a, b) => {
        const weight = (s: string) => (s === 'in_progress' ? 0 : s === 'not_started' ? 1 : 2);
        return weight(a.completionStatus) - weight(b.completionStatus);
      })
      .slice(0, 4);

    res.json({
      user,
      stats,
      recentComponents,
      recommendedTopics,
      quizHistory,
      progressRecords,
      assembly,
      isSampleDataLoaded: getIsSampleDataLoaded(),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // 4. Learning Progress
  app.get('/api/progress', (_req: Request, res: Response) => {
    const progressRecords = getProgressList();
    const quizHistory = getQuizHistory();
    const assembly = getAssemblyProgress();
    const recentRows = getRecentComponentIds(undefined, 8);
    const stats = computeLearningStats({
      totalComponents: HARDWARE_COMPONENTS.length,
      totalTopics: LEARNING_TOPICS.length,
      progressRecords,
      quizResults: quizHistory,
      assemblyCompletedSteps: assembly.completedSteps.length,
      activityTimestamps: [
        ...recentRows.map((r) => r.viewed_at),
        assembly.completedSteps.length > 0 ? assembly.updatedAt : '',
      ].filter(Boolean),
    });

    res.json({
      stats,
      progressRecords,
      quizHistory,
      assembly,
      recentComponents: recentRows,
      topics: LEARNING_TOPICS,
      isSampleDataLoaded: getIsSampleDataLoaded(),
    });
  });

  app.post('/api/progress', (req: Request, res: Response) => {
    const { topicId, completionStatus, componentId } = req.body ?? {};

    if (typeof componentId === 'string' && getComponentById(componentId)) {
      recordRecentComponent(componentId);
    }

    if (typeof topicId === 'string') {
      const validTopic = LEARNING_TOPICS.some((t) => t.id === topicId);
      const validStatus =
        completionStatus === 'not_started' ||
        completionStatus === 'in_progress' ||
        completionStatus === 'completed';

      if (!validTopic) {
        res.status(400).json({ error: 'Invalid topicId provided.' });
        return;
      }
      if (!validStatus) {
        res.status(400).json({ error: 'completionStatus must be not_started, in_progress, or completed.' });
        return;
      }

      const updated = upsertTopicProgress(topicId, completionStatus);
      res.status(200).json({ progress: updated });
      return;
    }

    if (typeof componentId === 'string' && getComponentById(componentId)) {
      res.status(200).json({ recordedComponent: componentId });
      return;
    }

    res.status(400).json({ error: 'Provide a valid topicId + completionStatus, or a valid componentId.' });
  });

  // 5. Assembly Progress
  app.get('/api/assembly/progress', (_req: Request, res: Response) => {
    res.json(getAssemblyProgress());
  });

  app.post('/api/assembly/progress', (req: Request, res: Response) => {
    const { completedSteps } = req.body ?? {};
    if (!Array.isArray(completedSteps)) {
      res.status(400).json({ error: 'completedSteps must be an array of step numbers (1-8).' });
      return;
    }
    const numericSteps = completedSteps
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);

    const saved = saveAssemblyProgress(numericSteps);
    res.status(200).json(saved);
  });

  // 6. Quiz Generation & Submission
  app.post('/api/ai/generate-quiz', async (req: Request, res: Response) => {
    const { topic = 'All Topics', difficulty = 'Beginner', count = 5 } = req.body ?? {};
    const validDifficulties = ['Beginner', 'Intermediate', 'Advanced'];
    const safeDifficulty = validDifficulties.includes(String(difficulty))
      ? (String(difficulty) as 'Beginner' | 'Intermediate' | 'Advanced')
      : 'Beginner';
    const safeCount = Math.max(3, Math.min(10, Number(count) || 5));
    const safeTopic = String(topic).slice(0, 80);

    const result = await generateAIQuiz({
      topic: safeTopic,
      difficulty: safeDifficulty,
      count: safeCount,
    });
    res.json(result);
  });

  app.post('/api/quiz/submit', (req: Request, res: Response) => {
    const { topic, difficulty = 'Beginner', score, totalQuestions } = req.body ?? {};
    const numScore = Number(score);
    const numTotal = Number(totalQuestions);

    if (typeof topic !== 'string' || !topic.trim()) {
      res.status(400).json({ error: 'Quiz topic is required.' });
      return;
    }
    if (!Number.isInteger(numTotal) || numTotal < 1 || numTotal > 50) {
      res.status(400).json({ error: 'totalQuestions must be an integer between 1 and 50.' });
      return;
    }
    if (!Number.isInteger(numScore) || numScore < 0 || numScore > numTotal) {
      res.status(400).json({ error: 'score must be an integer between 0 and totalQuestions.' });
      return;
    }

    const saved = saveQuizResult({
      topic: topic.trim().slice(0, 80),
      difficulty: String(difficulty).slice(0, 24),
      score: numScore,
      totalQuestions: numTotal,
    });
    res.status(201).json({ result: saved });
  });

  app.get('/api/quiz/history', (_req: Request, res: Response) => {
    res.json({ history: getQuizHistory() });
  });

  // 7. AI Hardware Tutor Chat & Explain
  app.get('/api/ai/chat/history', (_req: Request, res: Response) => {
    res.json({ history: getChatHistory() });
  });

  app.delete('/api/ai/chat/history', (_req: Request, res: Response) => {
    clearChatHistory();
    res.json({ cleared: true });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const { question, contextComponent, history } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Please enter a hardware question.' });
      return;
    }
    const cleanQuestion = question.trim().slice(0, 1000);
    const historyTurns: Array<{ role: 'user' | 'model'; text: string }> = Array.isArray(history)
      ? history
          .slice(-8)
          .filter(
            (turn): turn is { role: 'user' | 'model'; text: string } =>
              Boolean(turn) &&
              (turn.role === 'user' || turn.role === 'model') &&
              typeof turn.text === 'string' &&
              turn.text.trim().length > 0,
          )
          .map((turn) => ({
            role: turn.role,
            text: turn.text.trim().slice(0, 4000),
          }))
      : [];

    const result = await askTutorChat({
      question: cleanQuestion,
      history: historyTurns,
      contextComponent: typeof contextComponent === 'string' ? contextComponent.slice(0, 80) : undefined,
    });

    res.json({
      id: `msg-${Date.now()}`,
      question: cleanQuestion,
      response: result.answer,
      mode: result.mode,
      notice: result.notice,
      created_at: new Date().toISOString(),
    });
  });

  app.post('/api/ai/explain', async (req: Request, res: Response) => {
    const { topic, modeType, details } = req.body ?? {};
    if (typeof topic !== 'string' || !topic.trim()) {
      res.status(400).json({ error: 'topic is required.' });
      return;
    }
    const result = await explainHardwareConcept({
      topic: topic.trim().slice(0, 200),
      modeType:
        modeType === 'revision_notes' || modeType === 'wrong_answer' || modeType === 'simple'
          ? modeType
          : 'simple',
      details: typeof details === 'string' ? details.slice(0, 600) : undefined,
    });
    res.json(result);
  });

  // 8. Demo Sample Data Helpers (Explicitly user-triggered, never silently fabricated)
  app.post('/api/demo/load-sample', (_req: Request, res: Response) => {
    loadSampleDemoProgress();
    res.json({ loaded: true });
  });

  app.post('/api/demo/reset', (_req: Request, res: Response) => {
    resetUserProgress();
    res.json({ reset: true });
  });

  // Serve Frontend (Vite middleware in dev, dist/ in production)
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TECHNOVA Lab server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TECHNOVA server:', err);
  process.exit(1);
});
