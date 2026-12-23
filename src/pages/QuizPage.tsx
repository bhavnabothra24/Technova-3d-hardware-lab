import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { QuizQuestion } from '../data/hardwareData';
import { api } from '../services/api';
import { gradeQuizAnswers, type QuizGradeSummary, type QuizHistoryRecord } from '../utils/quizLogic';

interface QuizPageProps {
  quizHistory: QuizHistoryRecord[];
  isAuthenticated: boolean;
  onSaveQuizResult: (
    topic: string,
    difficulty: string,
    score: number,
    totalQuestions: number,
  ) => Promise<void>;
  onDeleteQuizResult: (quizId: string) => Promise<void>;
  onAskTutorAboutMissed: (questionPrompt: string) => void;
}

const QUIZ_TOPICS = [
  'All Topics',
  'CPU Architecture',
  'RAM & Memory',
  'Storage (SSD & HDD)',
  'GPU & Parallel Computing',
  'Motherboard & Assembly',
];

const DIFFICULTIES: Array<'Beginner' | 'Intermediate' | 'Advanced'> = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const QuizPage: React.FC<QuizPageProps> = ({
  quizHistory,
  isAuthenticated,
  onSaveQuizResult,
  onDeleteQuizResult,
  onAskTutorAboutMissed,
}) => {
  const [topic, setTopic] = useState<string>('All Topics');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [questionCount, setQuestionCount] = useState<number>(5);

  const [generating, setGenerating] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizModeNotice, setQuizModeNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedQuestions, setRevealedQuestions] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<QuizGradeSummary | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleStartQuiz = async () => {
    setErrorMsg(null);
    setGenerating(true);
    setSummary(null);
    setSelectedAnswers({});
    setRevealedQuestions({});
    setCurrentIdx(0);

    try {
      const res = await api.generateQuiz(topic, difficulty, questionCount);
      setQuestions(res.questions);
      setQuizModeNotice(res.notice ?? null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const currentQuestion = questions[currentIdx];
  const currentSelected = currentQuestion ? selectedAnswers[currentQuestion.id] : undefined;
  const isCurrentRevealed = currentQuestion ? Boolean(revealedQuestions[currentQuestion.id]) : false;

  const handleSelectOption = (option: string) => {
    if (!currentQuestion || isCurrentRevealed) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
  };

  const handleCheckAnswer = () => {
    if (!currentQuestion || !currentSelected) {
      setErrorMsg('Please choose an answer option before validating.');
      return;
    }
    setErrorMsg(null);
    setRevealedQuestions((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleNextOrFinish = async () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((idx) => idx + 1);
      setErrorMsg(null);
      return;
    }

    const graded = gradeQuizAnswers(questions, selectedAnswers);
    setSummary(graded);
    if (!isAuthenticated) {
      setErrorMsg('Quiz graded! Sign in with Google to save your score permanently to Cloud Firestore.');
      return;
    }
    setSubmitting(true);
    try {
      await onSaveQuizResult(topic, difficulty, graded.score, graded.totalQuestions);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Quiz graded, but saving to Cloud Firestore encountered an error.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetQuiz = () => {
    setQuestions([]);
    setSummary(null);
    setSelectedAnswers({});
    setRevealedQuestions({});
    setCurrentIdx(0);
    setErrorMsg(null);
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-800/90 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">AI Hardware Quizzes</h1>
          <p className="mt-1 text-sm text-slate-400">
            Test your computer architecture knowledge with adaptive questions and instant explanations.
          </p>
        </div>
        {questions.length > 0 && (
          <button
            type="button"
            onClick={handleResetQuiz}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 sm:self-center whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Configure New Quiz
          </button>
        )}
      </div>

      {quizModeNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{quizModeNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Quiz Area */}
        <div className="lg:col-span-8">
          {/* STATE 1: QUIZ CONFIGURATOR */}
          {questions.length === 0 && !summary && (
            <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
              <h2 className="text-lg font-semibold text-white">Configure Practice Assessment</h2>
              <p className="mt-1 text-sm text-slate-400">
                Includes multiple-choice, true/false, and hardware component identification questions.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label htmlFor="quiz-topic-select" className="block text-xs font-semibold text-slate-300">
                    Hardware Topic
                  </label>
                  <select
                    id="quiz-topic-select"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-[#090E1A] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {QUIZ_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-300">Difficulty Level</span>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {DIFFICULTIES.map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setDifficulty(diff)}
                        className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                          difficulty === diff
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-slate-800 bg-[#090E1A] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-300">Number of Questions</span>
                  <div className="mt-2 flex gap-2">
                    {[3, 5, 8].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`rounded-xl border px-5 py-2 font-mono text-sm font-semibold transition-colors tabular-nums ${
                          questionCount === cnt
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-slate-800 bg-[#090E1A] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {cnt} Questions
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={handleStartQuiz}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                  >
                    {generating ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Generating Questions…
                      </>
                    ) : (
                      <>
                        <ClipboardCheck className="h-4 w-4" />
                        Generate & Start Quiz
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* STATE 2: ACTIVE QUESTION RUNNER (ONE QUESTION AT A TIME) */}
          {questions.length > 0 && !summary && currentQuestion && (
            <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4 text-xs">
                <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-slate-400">
                  {currentQuestion.topic} · {currentQuestion.difficulty} ·{' '}
                  {currentQuestion.type === 'true_false'
                    ? 'True / False'
                    : currentQuestion.type === 'component_identification'
                      ? 'Component Identification'
                      : 'Multiple Choice'}
                </span>
              </div>

              <h2 className="mt-5 text-lg font-semibold leading-snug text-white">
                {currentQuestion.question}
              </h2>

              <div className="mt-5 space-y-2.5">
                {currentQuestion.options.map((opt) => {
                  const chosen = currentSelected === opt;
                  const isCorrectOpt = opt === currentQuestion.correctAnswer;

                  let styleClass =
                    'border-slate-800 bg-[#090E1A] text-slate-200 hover:border-slate-600';
                  if (isCurrentRevealed) {
                    if (isCorrectOpt) {
                      styleClass = 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100';
                    } else if (chosen && !isCorrectOpt) {
                      styleClass = 'border-rose-500/70 bg-rose-500/15 text-rose-100';
                    } else {
                      styleClass = 'border-slate-800 bg-[#090E1A] text-slate-500';
                    }
                  } else if (chosen) {
                    styleClass = 'border-blue-500 bg-blue-600/20 text-white';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isCurrentRevealed}
                      onClick={() => handleSelectOption(opt)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-colors ${styleClass}`}
                    >
                      <span>{opt}</span>
                      {isCurrentRevealed && isCorrectOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {isCurrentRevealed && chosen && !isCorrectOpt && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Validation Explanation Panel */}
              {isCurrentRevealed && (
                <div className="mt-5 rounded-xl border border-slate-700 bg-[#090E1A] p-4">
                  <p className="text-xs font-semibold text-cyan-400">
                    {currentSelected === currentQuestion.correctAnswer
                      ? 'Correct Answer'
                      : `Incorrect — Correct Answer: ${currentQuestion.correctAnswer}`}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    {currentQuestion.explanation}
                  </p>
                  {currentSelected !== currentQuestion.correctAnswer && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutorAboutMissed(
                          `I missed this hardware quiz question: "${currentQuestion.question}". I answered "${currentSelected}", but the correct answer is "${currentQuestion.correctAnswer}". Please explain why in simple terms.`,
                        )
                      }
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Ask TECHNOVA AI Tutor to explain this concept deeper
                    </button>
                  )}
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                <p className="font-mono text-xs text-slate-400 tabular-nums">
                  Progress: {Math.round(((currentIdx + (isCurrentRevealed ? 1 : 0)) / questions.length) * 100)}%
                </p>

                {!isCurrentRevealed ? (
                  <button
                    type="button"
                    onClick={handleCheckAnswer}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    Validate Answer
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleNextOrFinish}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                  >
                    {currentIdx < questions.length - 1 ? 'Next Question' : 'Complete & Save Score'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </section>
          )}

          {/* STATE 3: SCORE SUMMARY */}
          {summary && (
            <section className="space-y-5 rounded-2xl border border-slate-800/90 bg-[#0E1525] p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/40 bg-blue-500/15 text-blue-400">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-cyan-400">
                      Assessment Saved · {topic} ({difficulty})
                    </p>
                    <h2 className="mt-0.5 text-2xl font-bold text-white tabular-nums">
                      Score: {summary.score} / {summary.totalQuestions} ({summary.percentage}%)
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
                >
                  Take Another Quiz
                </button>
              </div>

              <div className="space-y-3">
                {summary.results.map((r, i) => (
                  <div key={r.questionId} className="rounded-xl border border-slate-800 bg-[#090E1A] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-white">
                        {i + 1}. {r.question}
                      </p>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          r.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {r.isCorrect ? 'Correct' : 'Missed'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Your answer: <span className="text-slate-200">{r.selectedAnswer || 'None'}</span>
                      {!r.isCorrect && (
                        <>
                          {' '}
                          · Correct: <span className="text-emerald-300">{r.correctAnswer}</span>
                        </>
                      )}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{r.explanation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar: Persistent Saved Quiz History */}
        <aside className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5 lg:col-span-4">
          <h2 className="text-base font-semibold text-white">Saved Quiz History</h2>
          <p className="mt-1 text-xs text-slate-400">
            {isAuthenticated
              ? 'Stored permanently in Firebase Cloud Firestore.'
              : 'Sign in with Google to save and view your quiz history.'}
          </p>

          {quizHistory.length > 0 ? (
            <ul className="mt-4 divide-y divide-slate-800/80">
              {quizHistory.slice(0, 10).map((item) => {
                const pct = item.total_questions > 0 ? Math.round((item.score / item.total_questions) * 100) : 0;
                return (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">{item.topic}</p>
                      <p className="text-xs text-slate-500">
                        {item.difficulty} · {new Date(item.completed_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-sm font-semibold text-cyan-300">{pct}%</p>
                        <p className="text-[11px] text-slate-500">
                          {item.score}/{item.total_questions}
                        </p>
                      </div>
                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => void onDeleteQuizResult(String(item.id))}
                          aria-label={`Delete ${item.topic} quiz result`}
                          title="Delete quiz result"
                          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-800 bg-[#090E1A] p-5 text-center">
              <p className="text-sm font-medium text-slate-300">No quiz results yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Complete your first assessment to track score trends over time.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
