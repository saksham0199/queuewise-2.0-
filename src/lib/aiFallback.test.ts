import { describe, expect, it } from 'vitest';
import { runRuleBasedAIAnalysis } from './aiFallback';
import { INITIAL_OBSERVATIONS, INITIAL_ORGANIZATIONS, INITIAL_OUTLETS } from './demoData';
import { solveWhatIfScenario } from './queueEngine';

describe('QUEUEWISE 2.0 AI Fallback & What-If Decision Support', () => {
  it('returns clearly labeled rule-based fallback insights with 6-part recommendations', () => {
    const outlet = INITIAL_OUTLETS[0];
    const org = INITIAL_ORGANIZATIONS[0];
    const obs = INITIAL_OBSERVATIONS.filter((o) => o.outletId === outlet.id);

    const res = runRuleBasedAIAnalysis('What if we have 2 active counters instead of 1?', {
      organizationId: org.id,
      organizationName: org.name,
      outlet,
      observations: obs,
    });

    expect(res.isFallback).toBe(true);
    expect(res.summary).toContain('Rule-based insights — AI provider unavailable.');
    expect(res.observedFacts.length).toBeGreaterThan(0);
    expect(res.hypotheses.length).toBeGreaterThan(0);
    expect(res.recommendations.length).toBeGreaterThan(0);
    for (const rec of res.recommendations) {
      expect(rec.identifiedProblem).toBeTruthy();
      expect(rec.supportingData).toBeTruthy();
      expect(rec.suggestedAction).toBeTruthy();
      expect(rec.expectedImpact).toBeTruthy();
      expect(rec.confidenceLevel).toBeTruthy();
      expect(rec.howToMeasure).toBeTruthy();
    }
  });

  it('handles sparse-data outlets honestly without fabricating historical trends', () => {
    const emptyOutlet = { ...INITIAL_OUTLETS[1], id: 'out-empty', name: 'Empty Test Kiosk' };
    const res = runRuleBasedAIAnalysis('Why is queue increasing?', {
      organizationId: 'org-jain',
      organizationName: 'Jain Campus Dining Collective',
      outlet: emptyOutlet,
      observations: [],
    });

    expect(res.isFallback).toBe(true);
    expect(res.summary).toContain('No field observations have been recorded yet');
    expect(res.observedFacts[0]).toContain('0 recorded observations');
  });

  it('solves mathematical What-If break capacity accurately', () => {
    const res = solveWhatIfScenario({
      studentsAhead: 8,
      serviceTimeMinutes: 1.5,
      activeCounters: 2,
      breakDurationMinutes: 10,
      arrivalCount: 20,
    });
    expect(res.estimate.valid).toBe(true);
    expect(res.estimate.estimatedWaitMinutes).toBe(6);
    expect(res.estimate.category).toBe('MODERATE');
    expect(res.maxStudentsServedInBreak).toBe(13); // floor((10*2)/1.5) = 13
  });
});
