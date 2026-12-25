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
import { askTutorChat, explainHardwareConcept, generateAIQuiz } from './server/gemini';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function readHeader(req: Request, name: string): string {
  const value = req.headers[name.toLowerCase()];
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim();
  return '';
}

function sanitizeGeoValue(raw: string): string {
  const cleaned = raw.replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!cleaned || cleaned.toUpperCase() === 'XX' || cleaned.toUpperCase() === 'T1' || cleaned === '?') {
    return 'Unknown';
  }
  try {
    return decodeURIComponent(cleaned).slice(0, 80) || 'Unknown';
  } catch {
    return cleaned;
  }
}

function resolveEdgeGeo(req: Request): { country: string; region: string; source: 'header' | 'none' } {
  const countryCandidates = [
    readHeader(req, 'cf-ipcountry'),
    readHeader(req, 'x-vercel-ip-country'),
    readHeader(req, 'x-appengine-country'),
    readHeader(req, 'cloudfront-viewer-country'),
    readHeader(req, 'x-geo-country'),
  ];
  const regionCandidates = [
    readHeader(req, 'cf-region'),
    readHeader(req, 'x-vercel-ip-country-region'),
    readHeader(req, 'x-appengine-region'),
    readHeader(req, 'cloudfront-viewer-country-region'),
    readHeader(req, 'x-geo-region'),
  ];

  const rawCountry = countryCandidates.find((v) => v && v.toUpperCase() !== 'XX' && v.toUpperCase() !== 'T1') || '';
  const rawRegion = regionCandidates.find((v) => Boolean(v)) || '';

  if (!rawCountry) {
    return { country: 'Unknown', region: 'Unknown', source: 'none' };
  }

  return {
    country: sanitizeGeoValue(rawCountry),
    region: rawRegion ? sanitizeGeoValue(rawRegion) : 'Unknown',
    source: 'header',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      storage: 'firestore',
    });
  });

  // Privacy-safe edge geo lookup (never returns or stores raw IP addresses)
  app.get('/api/analytics/geo', (req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store');
    res.json(resolveEdgeGeo(req));
  });

  // 1. Hardware Components (static curriculum metadata)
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
    res.json({ component });
  });

  // 2. Topics (static curriculum metadata)
  app.get('/api/topics', (_req: Request, res: Response) => {
    const topics = LEARNING_TOPICS.map((t) => ({
      ...t,
      completionStatus: 'not_started' as const,
    }));
    res.json({ topics });
  });

  // 3. Quiz Generation (server-side Gemini AI proxy)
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

  // 4. AI Hardware Tutor Chat & Explain (server-side Gemini AI proxy)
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

  // Legacy SQLite endpoints respond cleanly without blocking server startup
  app.use(
    ['/api/user', '/api/dashboard', '/api/progress', '/api/assembly', '/api/quiz', '/api/ai/chat/history', '/api/demo'],
    (_req: Request, res: Response) => {
      res.status(410).json({
        error: 'User data storage has moved to Firebase Cloud Firestore.',
      });
    },
  );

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
