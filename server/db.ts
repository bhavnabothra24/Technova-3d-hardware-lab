import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { HARDWARE_COMPONENTS, LEARNING_TOPICS } from '../src/data/hardwareData';

export interface DbUser {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface DbQuizResult {
  id: number;
  user_id: number;
  topic: string;
  difficulty: string;
  score: number;
  total_questions: number;
  completed_at: string;
}

export interface DbLearningProgress {
  id: number;
  user_id: number;
  topic_id: string;
  completion_status: 'not_started' | 'in_progress' | 'completed';
  updated_at: string;
}

export interface DbChatHistory {
  id: number;
  user_id: number;
  question: string;
  response: string;
  is_demo: number;
  created_at: string;
}

export interface DbAssemblyProgress {
  id: number;
  user_id: number;
  completed_steps: string;
  updated_at: string;
}

const configuredDbPath = process.env.SQLITE_DB_PATH?.trim() || './data/technova.db';
const dbAbsolutePath = path.resolve(process.cwd(), configuredDbPath);
fs.mkdirSync(path.dirname(dbAbsolutePath), { recursive: true });

const db = new DatabaseSync(dbAbsolutePath);
db.exec('PRAGMA foreign_keys = ON;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS components (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      working_principle TEXT NOT NULL,
      specifications TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'Beginner',
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic_id TEXT NOT NULL,
      completion_status TEXT NOT NULL CHECK (completion_status IN ('not_started', 'in_progress', 'completed')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, topic_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      response TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assembly_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      completed_steps TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recent_components (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      component_id TEXT NOT NULL,
      viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, component_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedCoreData() {
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email) VALUES (?, ?, ?)
  `);
  insertUser.run(1, 'Guest Student', 'student@technova.edu');
  // Replace earlier placeholder demo name if untouched
  db.prepare(
    `UPDATE users SET name = ?, email = ? WHERE id = 1 AND name = ? AND email = ?`,
  ).run('Guest Student', 'student@technova.edu', 'Aarav Sharma', 'aarav.sharma@technova.edu');

  const upsertComponent = db.prepare(`
    INSERT INTO components (id, name, category, description, working_principle, specifications)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      description = excluded.description,
      working_principle = excluded.working_principle,
      specifications = excluded.specifications
  `);
  for (const c of HARDWARE_COMPONENTS) {
    upsertComponent.run(
      c.id,
      c.name,
      c.category,
      c.definition,
      c.workingPrinciple,
      JSON.stringify(c.specifications),
    );
  }

  const upsertTopic = db.prepare(`
    INSERT INTO topics (id, title, description, category)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      category = excluded.category
  `);
  for (const t of LEARNING_TOPICS) {
    upsertTopic.run(t.id, t.title, t.description, t.category);
  }

  const ensureAssembly = db.prepare(`
    INSERT OR IGNORE INTO assembly_progress (user_id, completed_steps) VALUES (?, '[]')
  `);
  ensureAssembly.run(1);
}

initSchema();
seedCoreData();

export const DEFAULT_USER_ID = 1;

export function getUser(userId = DEFAULT_USER_ID): DbUser | undefined {
  const stmt = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?');
  return stmt.get(userId) as DbUser | undefined;
}

export function updateUserProfile(
  name: string,
  email: string,
  userId = DEFAULT_USER_ID,
): DbUser | undefined {
  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, userId);
  return getUser(userId);
}

export function getIsSampleDataLoaded(): boolean {
  const row = db.prepare('SELECT value FROM app_meta WHERE key = ?').get('sample_demo_active') as
    | { value: string }
    | undefined;
  return row?.value === '1';
}

export function setSampleDataFlag(active: boolean): void {
  db.prepare(
    `INSERT INTO app_meta (key, value) VALUES ('sample_demo_active', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(active ? '1' : '0');
}

export function getProgressList(userId = DEFAULT_USER_ID): DbLearningProgress[] {
  return db
    .prepare(
      'SELECT id, user_id, topic_id, completion_status, updated_at FROM learning_progress WHERE user_id = ? ORDER BY updated_at DESC',
    )
    .all(userId) as unknown as DbLearningProgress[];
}

export function upsertTopicProgress(
  topicId: string,
  status: 'not_started' | 'in_progress' | 'completed',
  userId = DEFAULT_USER_ID,
): DbLearningProgress {
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO learning_progress (user_id, topic_id, completion_status, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, topic_id) DO UPDATE SET
       completion_status = excluded.completion_status,
       updated_at = excluded.updated_at`,
  ).run(userId, topicId, status, nowIso);

  return db
    .prepare(
      'SELECT id, user_id, topic_id, completion_status, updated_at FROM learning_progress WHERE user_id = ? AND topic_id = ?',
    )
    .get(userId, topicId) as unknown as DbLearningProgress;
}

export function recordRecentComponent(componentId: string, userId = DEFAULT_USER_ID): void {
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO recent_components (user_id, component_id, viewed_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, component_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
  ).run(userId, componentId, nowIso);
}

export function getRecentComponentIds(userId = DEFAULT_USER_ID, limit = 6): { component_id: string; viewed_at: string }[] {
  return db
    .prepare('SELECT component_id, viewed_at FROM recent_components WHERE user_id = ? ORDER BY viewed_at DESC LIMIT ?')
    .all(userId, limit) as unknown as { component_id: string; viewed_at: string }[];
}

export function saveQuizResult(params: {
  topic: string;
  difficulty: string;
  score: number;
  totalQuestions: number;
  userId?: number;
}): DbQuizResult {
  const userId = params.userId ?? DEFAULT_USER_ID;
  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO quiz_results (user_id, topic, difficulty, score, total_questions, completed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(userId, params.topic, params.difficulty, params.score, params.totalQuestions, nowIso);

  return db
    .prepare('SELECT id, user_id, topic, difficulty, score, total_questions, completed_at FROM quiz_results WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as unknown as DbQuizResult;
}

export function getQuizHistory(userId = DEFAULT_USER_ID): DbQuizResult[] {
  return db
    .prepare(
      'SELECT id, user_id, topic, difficulty, score, total_questions, completed_at FROM quiz_results WHERE user_id = ? ORDER BY completed_at DESC LIMIT 30',
    )
    .all(userId) as unknown as DbQuizResult[];
}

export function getAssemblyProgress(userId = DEFAULT_USER_ID): { completedSteps: number[]; updatedAt: string } {
  const row = db
    .prepare('SELECT completed_steps, updated_at FROM assembly_progress WHERE user_id = ?')
    .get(userId) as { completed_steps: string; updated_at: string } | undefined;

  if (!row) {
    return { completedSteps: [], updatedAt: new Date().toISOString() };
  }
  try {
    const parsed = JSON.parse(row.completed_steps);
    return {
      completedSteps: Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [],
      updatedAt: row.updated_at,
    };
  } catch {
    return { completedSteps: [], updatedAt: row.updated_at };
  }
}

export function saveAssemblyProgress(completedSteps: number[], userId = DEFAULT_USER_ID): { completedSteps: number[]; updatedAt: string } {
  const cleanSteps = Array.from(new Set(completedSteps.filter((n) => Number.isInteger(n) && n >= 1 && n <= 8))).sort(
    (a, b) => a - b,
  );
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO assembly_progress (user_id, completed_steps, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       completed_steps = excluded.completed_steps,
       updated_at = excluded.updated_at`,
  ).run(userId, JSON.stringify(cleanSteps), nowIso);

  if (cleanSteps.length === 8) {
    upsertTopicProgress('topic-assembly', 'completed', userId);
  } else if (cleanSteps.length > 0) {
    upsertTopicProgress('topic-assembly', 'in_progress', userId);
  }

  return { completedSteps: cleanSteps, updatedAt: nowIso };
}

export function saveChatMessage(
  question: string,
  response: string,
  isDemo: boolean,
  userId = DEFAULT_USER_ID,
): DbChatHistory {
  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO chat_history (user_id, question, response, is_demo, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(userId, question, response, isDemo ? 1 : 0, nowIso);

  return db
    .prepare('SELECT id, user_id, question, response, is_demo, created_at FROM chat_history WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as unknown as DbChatHistory;
}

export function getChatHistory(userId = DEFAULT_USER_ID): DbChatHistory[] {
  return db
    .prepare('SELECT id, user_id, question, response, is_demo, created_at FROM chat_history WHERE user_id = ? ORDER BY id ASC LIMIT 60')
    .all(userId) as unknown as DbChatHistory[];
}

export function clearChatHistory(userId = DEFAULT_USER_ID): void {
  db.prepare('DELETE FROM chat_history WHERE user_id = ?').run(userId);
}

export function loadSampleDemoProgress(userId = DEFAULT_USER_ID): void {
  const now = Date.now();
  const dayMs = 86_400_000;

  // Clear existing first to keep sample data deterministic
  resetUserProgress(userId);

  const sampleProgress: Array<{ topicId: string; status: 'completed' | 'in_progress'; daysAgo: number }> = [
    { topicId: 'topic-cpu', status: 'completed', daysAgo: 3 },
    { topicId: 'topic-memory', status: 'completed', daysAgo: 2 },
    { topicId: 'topic-storage', status: 'completed', daysAgo: 1 },
    { topicId: 'topic-motherboard', status: 'in_progress', daysAgo: 0 },
    { topicId: 'topic-gpu', status: 'in_progress', daysAgo: 0 },
  ];

  const insertProg = db.prepare(
    `INSERT OR REPLACE INTO learning_progress (user_id, topic_id, completion_status, updated_at)
     VALUES (?, ?, ?, ?)`,
  );
  for (const p of sampleProgress) {
    insertProg.run(userId, p.topicId, p.status, new Date(now - p.daysAgo * dayMs).toISOString());
  }

  const sampleQuizzes = [
    { topic: 'CPU Architecture', difficulty: 'Beginner', score: 4, total: 5, daysAgo: 3 },
    { topic: 'RAM & Memory', difficulty: 'Beginner', score: 5, total: 5, daysAgo: 2 },
    { topic: 'Storage (SSD & HDD)', difficulty: 'Intermediate', score: 4, total: 5, daysAgo: 1 },
    { topic: 'Motherboard & Assembly', difficulty: 'Intermediate', score: 5, total: 5, daysAgo: 0 },
  ];
  const insertQuiz = db.prepare(
    `INSERT INTO quiz_results (user_id, topic, difficulty, score, total_questions, completed_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const q of sampleQuizzes) {
    insertQuiz.run(userId, q.topic, q.difficulty, q.score, q.total, new Date(now - q.daysAgo * dayMs).toISOString());
  }

  db.prepare(
    `UPDATE assembly_progress SET completed_steps = ?, updated_at = ? WHERE user_id = ?`,
  ).run(JSON.stringify([1, 2, 3, 4, 5]), new Date(now).toISOString(), userId);

  const recentIds = ['cpu', 'ram', 'motherboard', 'gpu'];
  recentIds.forEach((cid, idx) => {
    db.prepare(
      `INSERT OR REPLACE INTO recent_components (user_id, component_id, viewed_at) VALUES (?, ?, ?)`,
    ).run(userId, cid, new Date(now - idx * 3_600_000).toISOString());
  });

  setSampleDataFlag(true);
}

export function resetUserProgress(userId = DEFAULT_USER_ID): void {
  db.prepare('DELETE FROM learning_progress WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM quiz_results WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM recent_components WHERE user_id = ?').run(userId);
  db.prepare(`UPDATE assembly_progress SET completed_steps = '[]', updated_at = ? WHERE user_id = ?`).run(
    new Date().toISOString(),
    userId,
  );
  setSampleDataFlag(false);
}
