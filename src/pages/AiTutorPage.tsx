import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { HARDWARE_COMPONENTS, SUGGESTED_TUTOR_QUESTIONS } from '../data/hardwareData';
import { api, type ChatHistoryItem } from '../services/api';
import {
  clearChatHistoryInDb,
  deleteChatMessageInDb,
  getChatHistoryFromDb,
  saveChatMessageInDb,
} from '../services/firestoreDb';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

interface AiTutorPageProps {
  userId?: string | null;
  initialPrompt?: string | null;
  onConsumeInitialPrompt: () => void;
  aiConfigured: boolean;
  onPromptSubmitted?: () => void;
}

export const AiTutorPage: React.FC<AiTutorPageProps> = ({
  userId,
  initialPrompt,
  onConsumeInitialPrompt,
  aiConfigured,
  onPromptSubmitted,
}) => {
  const [messages, setMessages] = useState<ChatHistoryItem[]>([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modeNotice, setModeNotice] = useState<string | null>(
    aiConfigured
      ? null
      : 'Demo Mode available: Prepared educational hardware guides will be used if Gemini API is unconfigured.',
  );
  const [revisionComponent, setRevisionComponent] = useState<string>(HARDWARE_COMPONENTS[1].name);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    if (!userId) {
      setMessages([]);
      setLoadingHistory(false);
      return () => {
        active = false;
      };
    }

    setLoadingHistory(true);
    getChatHistoryFromDb(userId)
      .then((history) => {
        if (active) setMessages(history);
      })
      .catch(() => {
        if (active) setErrorMsg('Could not load saved conversation history from Cloud Firestore.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) {
      setErrorMsg('Please type a computer hardware or architecture question first.');
      return;
    }
    if (sending) return;

    setErrorMsg(null);
    setSending(true);
    setInput('');
    try {
      const historyTurns = messages.slice(-4).flatMap((row) => [
        { role: 'user' as const, text: row.question },
        { role: 'model' as const, text: row.response },
      ]);
      const res = await api.sendTutorMessage(trimmed, undefined, historyTurns);
      let newItem: ChatHistoryItem = {
        id: res.id,
        question: res.question,
        response: res.response,
        is_demo: res.mode === 'demo' ? 1 : 0,
        created_at: res.created_at,
      };
      if (userId) {
        newItem = await saveChatMessageInDb(
          userId,
          res.question,
          res.response,
          res.mode === 'demo',
        );
      }
      setMessages((prev) => [...prev, newItem]);
      onPromptSubmitted?.();
      setModeNotice(
        res.notice ??
          (!userId ? 'Sign in to save your AI tutor conversations permanently.' : null),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach TECHNOVA AI Tutor.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && !loadingHistory && !sending) {
      const promptToSend = initialPrompt;
      onConsumeInitialPrompt();
      void submitQuestion(promptToSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, loadingHistory]);

  const handleClear = async () => {
    setErrorMsg(null);
    try {
      if (userId) {
        await clearChatHistoryInDb(userId);
      }
      setMessages([]);
    } catch {
      setErrorMsg('Failed to clear conversation history.');
    }
  };

  const handleDeleteMessage = async (messageId: string | number) => {
    setErrorMsg(null);
    try {
      if (userId) {
        await deleteChatMessageInDb(userId, String(messageId));
      }
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch {
      setErrorMsg('Failed to delete message.');
    }
  };

  const handleGenerateNotes = () => {
    void submitQuestion(
      `Generate clear B.Tech Computer Engineering revision notes with bullet points and an example for: ${revisionComponent}`,
    );
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] w-full max-w-[1280px] flex-col px-4 py-5 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-800/90 pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">TECHNOVA AI TUTOR</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Interactive computer hardware & architecture assistant powered by Google Gemini.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClear}
          disabled={messages.length === 0 || sending}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45 sm:self-center whitespace-nowrap"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Conversation
        </button>
      </div>

      {modeNotice && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{modeNotice}</span>
        </div>
      )}

      {/* Main Split: Chat Workspace + Study Prompts Sidebar */}
      <div className="mt-4 grid min-h-0 flex-1 gap-5 lg:grid-cols-12">
        {/* Chat Column */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0E1525] lg:col-span-8">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {loadingHistory ? (
              <p className="text-sm text-slate-400">Loading conversation history…</p>
            ) : messages.length === 0 ? (
              <div className="mx-auto my-8 max-w-lg text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-[#090E1A] text-cyan-400">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-white">
                  Ask anything about Computer Hardware
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  Explore CPU architecture, memory hierarchy, SSD vs HDD, motherboards, boot sequences, or request exam revision notes.
                </p>
              </div>
            ) : (
              messages.map((item) => (
                <div key={item.id} className="space-y-3">
                  {/* Student Question */}
                  <div className="flex justify-end gap-3">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 px-4 py-3 text-sm text-white">
                      {item.question}
                    </div>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300">
                      <User className="h-4 w-4" />
                    </div>
                  </div>

                  {/* AI Tutor Response */}
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-800 bg-[#090E1A] p-4">
                      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-cyan-400">TECHNOVA AI TUTOR</span>
                        <div className="flex items-center gap-2">
                          <span>{item.is_demo ? 'Demo Mode Educational Guide' : 'Live Gemini Response'}</span>
                          <button
                            type="button"
                            onClick={() => void handleDeleteMessage(item.id)}
                            aria-label="Delete conversation entry"
                            title="Delete message"
                            className="rounded p-0.5 text-slate-500 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <MarkdownRenderer content={item.response} />
                    </div>
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-3 text-sm text-slate-400">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-400" />
                <span>TECHNOVA AI TUTOR is preparing your hardware explanation…</span>
              </div>
            )}
            <div ref={scrollAnchorRef} />
          </div>

          {errorMsg && (
            <div className="border-t border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-slate-800 bg-[#0A101E] p-3"
          >
            <label htmlFor="tutor-question-input" className="sr-only">
              Ask TECHNOVA AI Tutor a hardware question
            </label>
            <input
              id="tutor-question-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about CPU, RAM, cache memory, PCIe lanes, boot process…"
              disabled={sending}
              className="flex-1 rounded-lg border border-slate-700 bg-[#0E1525] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>

        {/* Suggested Questions & Revision Tools Sidebar */}
        <aside className="flex flex-col gap-4 overflow-y-auto lg:col-span-4">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
            <h2 className="text-sm font-semibold text-white">Suggested Questions</h2>
            <p className="mt-1 text-xs text-slate-400">Click any question to ask the tutor immediately.</p>
            <div className="mt-3 space-y-2">
              {SUGGESTED_TUTOR_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => void submitQuestion(q)}
                  className="w-full rounded-lg border border-slate-800 bg-[#090E1A] px-3 py-2.5 text-left text-xs text-slate-300 transition-colors hover:border-blue-500/60 hover:text-white disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
            <h2 className="text-sm font-semibold text-white">Quick Revision Notes</h2>
            <p className="mt-1 text-xs text-slate-400">
              Generate concise exam-ready hardware summary notes for any component.
            </p>
            <label htmlFor="revision-component-select" className="mt-3 block text-xs text-slate-400">
              Hardware Topic
            </label>
            <select
              id="revision-component-select"
              value={revisionComponent}
              onChange={(e) => setRevisionComponent(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              {HARDWARE_COMPONENTS.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={sending}
              onClick={handleGenerateNotes}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              Generate Revision Notes
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
