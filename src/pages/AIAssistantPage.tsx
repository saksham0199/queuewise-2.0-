import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Lightbulb,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { requestQueueIntelligence } from '../lib/aiService';
import type { AIAnalysisResponse } from '../types/queuewise';
import { Button, Card, EmptyState, ProvenanceBadge } from '../components/ui';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  analysis?: AIAnalysisResponse;
  timestamp: string;
}

const SUGGESTED_GROUPS = [
  {
    title: 'A. Queue Analysis',
    questions: [
      'Why is our queue increasing?',
      'Why is waiting time high during morning breaks?',
      'How does our current service capacity compare with demand?',
    ],
  },
  {
    title: 'B. Queue Reduction Recommendations',
    questions: [
      'How can we reduce ordering and payment delays at the counter?',
      'What flow improvements can separate pickup and waiting students?',
    ],
  },
  {
    title: 'C. Mathematical What-If Analysis',
    questions: [
      'What happens if the average service time reduces from 2 minutes to 1.5 minutes?',
      'What if we have 2 active counters instead of 1?',
      'How many students can be served during a 10-minute break?',
      'What happens if 20 students arrive within 5 minutes?',
    ],
  },
];

export const AIAssistantPage: React.FC = () => {
  const {
    currentUser,
    activeOutlet,
    organizations,
    authorizedObservations,
    pushNotification,
  } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!currentUser || currentUser.role === 'student') {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-5 w-5" />}
        title="Operator Authorization Required"
        description="Students cannot access private canteen analytics or QueueWise Intelligence operator tools."
      />
    );
  }

  if (!activeOutlet) {
    return (
      <EmptyState
        icon={<Bot className="h-5 w-5" />}
        title="No Outlet Selected"
        description="Select an authorized canteen branch from the header to run QueueWise Intelligence."
      />
    );
  }

  const org = organizations.find((o) => o.id === activeOutlet.organizationId);
  const outletObs = authorizedObservations.filter((o) => o.outletId === activeOutlet.id);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const analysis = await requestQueueIntelligence({
        question: trimmed,
        actorRole: currentUser.role,
        context: {
          organizationId: activeOutlet.organizationId,
          organizationName: org?.name || 'Authorized Organization',
          outlet: activeOutlet,
          observations: outletObs,
        },
      });

      const assistantMsg: ChatMessage = {
        id: `msg-a-${Date.now() + 1}`,
        sender: 'assistant',
        text: analysis.summary,
        analysis,
        timestamp: analysis.generatedAt,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      pushNotification({
        organizationId: activeOutlet.organizationId,
        outletId: activeOutlet.id,
        eventType: 'AI_COMPLETED',
        severity: 'info',
        title: 'AI analysis completed',
        message: `QueueWise Intelligence analyzed ${activeOutlet.name} (${analysis.isFallback ? 'rule-based fallback' : analysis.provider}).`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Context & Suggested Prompts */}
      <div className="lg:col-span-4 space-y-4">
        <Card className="border-cyan-500/25">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-violet-500/25 text-cyan-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold">QUEUEWISE INTELLIGENCE</h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Context: {activeOutlet.name} ({outletObs.length} obs)
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            Authorized decision-support engine. Separates observed canteen data from hypotheses and
            uses real Approach A & B formulas for What-If math.
          </p>
        </Card>

        {SUGGESTED_GROUPS.map((group) => (
          <Card key={group.title} className="p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              {group.title}
            </h2>
            <div className="space-y-1.5">
              {group.questions.map((q) => (
                <button
                  key={q}
                  onClick={() => void sendQuestion(q)}
                  className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs text-[var(--text-secondary)] transition hover:border-cyan-400/45 hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Main Chat Panel */}
      <Card className="lg:col-span-8 flex h-[78vh] flex-col p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-cyan-400" />
            <span className="text-xs font-semibold">
              Authorized Session · {org?.name}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMessages([])}
            disabled={messages.length === 0}
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Chat
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && !loading && (
            <EmptyState
              icon={<Bot className="h-6 w-6" />}
              title="Ask QueueWise Intelligence"
              description="Click any suggested prompt on the left or ask a custom queue-flow or What-If question below."
            />
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-cyan-500/20 to-teal-500/20 border border-cyan-400/35 text-[var(--text-primary)]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] space-y-4'
                }`}
              >
                {msg.sender === 'assistant' && msg.analysis && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <span className="font-bold text-cyan-400">QUEUEWISE INTELLIGENCE</span>
                    {msg.analysis.isFallback ? (
                      <ProvenanceBadge kind="fallback" />
                    ) : (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">
                        Live AI: {msg.analysis.provider}
                      </span>
                    )}
                  </div>
                )}

                <p>{msg.text}</p>

                {msg.analysis && (
                  <>
                    {msg.analysis.observedFacts.length > 0 && (
                      <div className="rounded-xl border border-teal-500/25 bg-teal-500/5 p-3 space-y-1.5">
                        <p className="flex items-center gap-1.5 font-bold text-teal-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Observed Facts (Recorded Data)
                        </p>
                        <ul className="space-y-1 text-[var(--text-secondary)]">
                          {msg.analysis.observedFacts.map((fact, idx) => (
                            <li key={idx}>• {fact}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.analysis.hypotheses.length > 0 && (
                      <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3 space-y-1.5">
                        <p className="flex items-center gap-1.5 font-bold text-violet-300">
                          <Lightbulb className="h-3.5 w-3.5" /> Analytical Hypotheses
                        </p>
                        <ul className="space-y-1 text-[var(--text-secondary)]">
                          {msg.analysis.hypotheses.map((hyp, idx) => (
                            <li key={idx}>• {hyp}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.analysis.recommendations.length > 0 && (
                      <div className="space-y-2.5">
                        <p className="font-bold text-cyan-400">
                          Structured Recommendations (6-Point Evidence Format)
                        </p>
                        {msg.analysis.recommendations.map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text-primary)]">
                                1. Problem: {rec.identifiedProblem}
                              </span>
                              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                                Confidence: {rec.confidenceLevel}
                              </span>
                            </div>
                            <p className="text-[var(--text-secondary)]">
                              <strong>2. Supporting Data:</strong> {rec.supportingData}
                            </p>
                            <p className="text-[var(--text-secondary)]">
                              <strong>3. Suggested Action:</strong> {rec.suggestedAction}
                            </p>
                            <p className="text-[var(--text-secondary)]">
                              <strong>4. Expected Impact:</strong> {rec.expectedImpact}
                            </p>
                            <p className="text-[var(--text-muted)]">
                              <strong>6. How to Measure:</strong> {rec.howToMeasure}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-cyan-400">
              <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" />
              <span>Evaluating authorized outlet observations & Approach A/B metrics...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask QueueWise Intelligence about congestion, service times, or What-If scenarios..."
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:border-cyan-400/70 focus:outline-none"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" /> Analyze
          </Button>
        </form>
      </Card>
    </div>
  );
};
