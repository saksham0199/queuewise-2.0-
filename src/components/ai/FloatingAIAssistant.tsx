import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, ExternalLink, Send, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { requestQueueIntelligence } from '../../lib/aiService';
import type { AIAnalysisResponse } from '../../types/queuewise';
import { Button, ProvenanceBadge } from '../ui';

export const FloatingAIAssistant: React.FC = () => {
  const { currentUser, activeOutlet, organizations, authorizedObservations } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<AIAnalysisResponse | null>(null);

  if (!currentUser || currentUser.role === 'student' || !activeOutlet) {
    return null;
  }

  const outletObs = authorizedObservations.filter((o) => o.outletId === activeOutlet.id);
  const org = organizations.find((o) => o.id === activeOutlet.organizationId);

  const ask = async (question: string) => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const res = await requestQueueIntelligence({
        question,
        actorRole: currentUser.role,
        context: {
          organizationId: activeOutlet.organizationId,
          organizationName: org?.name || 'Authorized Organization',
          outlet: activeOutlet,
          observations: outletObs,
        },
      });
      setReply(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print">
      <button
        onClick={() => setOpen(true)}
        aria-label="Open QueueWise Intelligence Assistant"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full border border-cyan-400/40 bg-gradient-to-r from-cyan-500/90 via-teal-500/90 to-violet-500/90 px-4 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_32px_rgba(0,229,255,0.35)] transition hover:scale-105 cursor-pointer"
      >
        <Sparkles className="h-4 w-4" />
        <span className="hidden sm:inline">QueueWise AI</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed bottom-20 right-5 z-50 flex w-[calc(100vw-2.5rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    QUEUEWISE INTELLIGENCE
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Scoped to {activeOutlet.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Link
                  to="/app/ai"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-cyan-400"
                  title="Open Full AI Workspace"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close AI drawer"
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-80 space-y-3 overflow-y-auto p-4 text-xs">
              {!reply && !loading && (
                <div className="space-y-2">
                  <p className="text-[var(--text-secondary)]">
                    Ask a question about {activeOutlet.name} ({outletObs.length} recorded
                    observations):
                  </p>
                  {[
                    'Why is our queue increasing during peak breaks?',
                    'What if we have 2 active counters instead of 1?',
                    'How can we reduce ordering and payment delay?',
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => {
                        setInput(q);
                        void ask(q);
                      }}
                      className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-[var(--text-secondary)] transition hover:border-cyan-400/40 hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {loading && (
                <div className="flex items-center gap-2 text-cyan-400">
                  <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" />
                  <span>Analyzing authorized outlet observations...</span>
                </div>
              )}

              {reply && !loading && (
                <div className="space-y-2.5">
                  {reply.isFallback && <ProvenanceBadge kind="fallback" />}
                  <p className="leading-relaxed text-[var(--text-primary)]">{reply.summary}</p>
                  {reply.recommendations[0] && (
                    <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3">
                      <p className="font-semibold text-cyan-400">
                        Top Action: {reply.recommendations[0].identifiedProblem}
                      </p>
                      <p className="mt-1 text-[var(--text-secondary)]">
                        {reply.recommendations[0].suggestedAction}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
                setInput('');
              }}
              className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask QueueWise Intelligence..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-cyan-400/60 focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={loading || !input.trim()}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
