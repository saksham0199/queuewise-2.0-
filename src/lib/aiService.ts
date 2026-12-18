import type { AIAnalysisResponse, UserRole } from '../types/queuewise';
import { runRuleBasedAIAnalysis, type OutletAIContext } from './aiFallback';
import { supabase } from './supabase';

const AI_ENDPOINT = import.meta.env.VITE_AI_API_ENDPOINT || '/api/ai/analyze';

export async function requestQueueIntelligence(params: {
  question: string;
  actorRole: UserRole;
  context: OutletAIContext;
}): Promise<AIAnalysisResponse> {
  const { question, actorRole, context } = params;

  if (actorRole === 'student') {
    throw new Error('Unauthorized: students cannot access private operator AI analytics.');
  }

  try {
    let authHeader: string | undefined;
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        authHeader = `Bearer ${data.session.access_token}`;
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: JSON.stringify({
        question,
        actor: { role: actorRole },
        context: {
          organizationId: context.organizationId,
          organizationName: context.organizationName,
          outlet: {
            id: context.outlet.id,
            name: context.outlet.name,
            activeCounters: context.outlet.activeCounters,
            defaultServiceTime: context.outlet.defaultServiceTime,
            breakSchedule: context.outlet.breakSchedule,
          },
          observations: context.observations.slice(0, 20),
        },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return runRuleBasedAIAnalysis(question, context);
    }

    const data = await res.json();
    if (data.fallbackRequired || !data.summary) {
      return runRuleBasedAIAnalysis(question, context);
    }

    return {
      provider: data.provider || 'external-ai',
      isFallback: false,
      summary: data.summary,
      observedFacts: Array.isArray(data.observedFacts) ? data.observedFacts : [],
      hypotheses: Array.isArray(data.hypotheses) ? data.hypotheses : [],
      recommendations: Array.isArray(data.recommendations)
        ? data.recommendations.map((r: Record<string, string>, idx: number) => ({
            id: r.id || `ai-rec-${idx}`,
            identifiedProblem: r.identifiedProblem || 'Queue congestion pattern',
            supportingData: r.supportingData || 'Derived from authorized outlet observations',
            suggestedAction: r.suggestedAction || '',
            expectedImpact: r.expectedImpact || '',
            confidenceLevel: (r.confidenceLevel as 'High' | 'Medium' | 'Low') || 'Medium',
            howToMeasure: r.howToMeasure || '',
          }))
        : [],
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return runRuleBasedAIAnalysis(question, context);
  }
}
