import type {
  AIAnalysisResponse,
  Outlet,
  QueueObservation,
  StructuredRecommendation,
} from '../types/queuewise';
import {
  analyzeDemandPressure,
  detectPeakPeriods,
  estimateWaitTime,
  solveWhatIfScenario,
} from './queueEngine';

export interface OutletAIContext {
  organizationId: string;
  organizationName: string;
  outlet: Outlet;
  observations: QueueObservation[];
}

function formatNum(val: number | null, digits = 2): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return val.toFixed(digits);
}

/**
 * Deterministic, math-grounded rule-based fallback engine used whenever the external
 * AI provider is unavailable or unconfigured. Never invents data; clearly labels itself.
 */
export function runRuleBasedAIAnalysis(
  question: string,
  context: OutletAIContext
): AIAnalysisResponse {
  const { outlet, observations } = context;
  const sorted = [...observations].sort(
    (a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime()
  );
  const latest = sorted[0];

  if (!latest) {
    return {
      provider: 'rule-based-fallback',
      isFallback: true,
      summary: `Rule-based insights — AI provider unavailable. No field observations have been recorded yet for ${outlet.name}. Record at least one queue observation to analyze arrival pressure and waiting times.`,
      observedFacts: [
        `Outlet "${outlet.name}" currently has 0 recorded observations.`,
        `Configured baseline: ${outlet.activeCounters} active counter(s), default service time ${outlet.defaultServiceTime} min/order.`,
      ],
      hypotheses: [
        'Once morning and afternoon break observations are logged, the engine can identify whether ordering time, payment time, or arrival surges drive queue growth.',
      ],
      recommendations: [
        {
          id: 'rec-nodata-1',
          identifiedProblem: 'Insufficient recorded observation history',
          supportingData: `0 observations found for ${outlet.name}.`,
          suggestedAction:
            'Log at least 3–5 observations across morning and afternoon breaks capturing students ahead, ordering time, payment time, and orders completed.',
          expectedImpact:
            'Enables evidence-based peak-hour detection and Approach A vs Approach B capacity comparison.',
          confidenceLevel: 'High',
          howToMeasure:
            'Verify at least 5 observations appear in Observation Management and unlock experimental trend forecasting.',
        },
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  const latestEst = estimateWaitTime(
    latest.studentsAhead,
    latest.avgServiceTimeMinutes,
    latest.activeCounters
  );
  const latestPressure = analyzeDemandPressure(
    latest.studentsArriving,
    latest.breakDurationMinutes,
    latest.ordersCompleted
  );
  const peakInfo = detectPeakPeriods(sorted);

  const avgOrderDur =
    sorted.reduce((acc, o) => acc + o.orderingDurationMinutes, 0) / sorted.length;
  const avgPayDur =
    sorted.reduce((acc, o) => acc + o.paymentDurationMinutes, 0) / sorted.length;
  const avgService =
    sorted.reduce((acc, o) => acc + o.avgServiceTimeMinutes, 0) / sorted.length;
  const avgWait =
    sorted.reduce((acc, o) => {
      const e = estimateWaitTime(o.studentsAhead, o.avgServiceTimeMinutes, o.activeCounters);
      return acc + (e.estimatedWaitMinutes ?? 0);
    }, 0) / sorted.length;

  const qLower = question.toLowerCase();

  // Check for mathematical What-If query patterns
  const whatIfResponses: string[] = [];
  if (
    qLower.includes('what if') ||
    qLower.includes('what happens') ||
    qLower.includes('how many students') ||
    qLower.includes('instead of') ||
    qLower.includes('reduces from')
  ) {
    // Parse numbers from prompt when present, otherwise use standard comparative steps
    const numbers = (question.match(/\d+(\.\d+)?/g) || []).map(Number);

    if (qLower.includes('counter') && numbers.length >= 1) {
      const targetCounters = Math.max(1, Math.round(numbers[0]));
      const baseline = estimateWaitTime(
        latest.studentsAhead,
        latest.avgServiceTimeMinutes,
        latest.activeCounters
      );
      const simulated = estimateWaitTime(
        latest.studentsAhead,
        latest.avgServiceTimeMinutes,
        targetCounters
      );
      whatIfResponses.push(
        `What-If Counter Calculation (Approach A): Keeping ${latest.studentsAhead} students ahead and ${latest.avgServiceTimeMinutes} min service time, changing from ${latest.activeCounters} counter(s) (${baseline.estimatedWaitMinutes} min, ${baseline.category}) to ${targetCounters} counter(s) yields ${simulated.estimatedWaitMinutes} min (${simulated.category}).`
      );
    }

    if (qLower.includes('service time') && numbers.length >= 2) {
      const fromT = numbers[0];
      const toT = numbers[1];
      const before = estimateWaitTime(latest.studentsAhead, fromT, latest.activeCounters);
      const after = estimateWaitTime(latest.studentsAhead, toT, latest.activeCounters);
      whatIfResponses.push(
        `What-If Service-Time Calculation (Approach A): With ${latest.studentsAhead} students ahead and ${latest.activeCounters} counter(s), reducing service time from ${fromT} min (${before.estimatedWaitMinutes} min, ${before.category}) to ${toT} min yields ${after.estimatedWaitMinutes} min (${after.category}).`
      );
    }

    if (
      (qLower.includes('how many') || qLower.includes('10-minute') || qLower.includes('minute break')) &&
      numbers.length >= 1
    ) {
      const breakLen = numbers[0];
      const cap = solveWhatIfScenario({
        studentsAhead: latest.studentsAhead,
        serviceTimeMinutes: latest.avgServiceTimeMinutes,
        activeCounters: latest.activeCounters,
        breakDurationMinutes: breakLen,
        arrivalCount: latest.studentsArriving,
      });
      whatIfResponses.push(
        `Break Capacity Calculation: At ${latest.avgServiceTimeMinutes} min/order across ${latest.activeCounters} active counter(s), up to ${cap.maxStudentsServedInBreak} students can be served during a ${breakLen}-minute break (assuming continuous even counter flow).`
      );
    }

    if (qLower.includes('arrive') && numbers.length >= 2) {
      const arrivals = numbers[0];
      const windowMin = numbers[1];
      const dp = analyzeDemandPressure(arrivals, windowMin, latest.ordersCompleted);
      const capPerWindow = Math.floor(
        (windowMin * latest.activeCounters) / latest.avgServiceTimeMinutes
      );
      const dpCap = analyzeDemandPressure(arrivals, windowMin, capPerWindow);
      whatIfResponses.push(
        `Arrival Surge Calculation (Approach B): ${arrivals} students arriving in ${windowMin} min = ${(arrivals / windowMin).toFixed(2)} students/min. At ${latest.avgServiceTimeMinutes} min/order across ${latest.activeCounters} counter(s), theoretical capacity is ${capPerWindow} orders (${dpCap.serviceRatePerMin} students/min). ${dpCap.summary}. (Compared to last recorded ${latest.ordersCompleted} orders: ${dp.summary}).`
      );
    }

    if (whatIfResponses.length === 0) {
      const twoCounters = estimateWaitTime(
        latest.studentsAhead,
        latest.avgServiceTimeMinutes,
        latest.activeCounters + 1
      );
      const fasterService = estimateWaitTime(
        latest.studentsAhead,
        Math.max(0.5, Math.round((latest.avgServiceTimeMinutes * 0.75) * 100) / 100),
        latest.activeCounters
      );
      whatIfResponses.push(
        `Comparative What-If on Latest Observation (${latest.studentsAhead} ahead): Adding 1 active counter (${latest.activeCounters + 1} total) changes estimated wait from ${latestEst.estimatedWaitMinutes} min to ${twoCounters.estimatedWaitMinutes} min (${twoCounters.category}). Reducing average service time by 25% changes estimated wait to ${fasterService.estimatedWaitMinutes} min (${fasterService.category}).`
      );
    }
  }

  const observedFacts: string[] = [
    `Latest observation (${new Date(latest.observedAt).toLocaleString()}): ${latest.studentsAhead} students ahead, ${latest.avgServiceTimeMinutes} min/order, ${latest.activeCounters} counter(s) → ${latestEst.estimatedWaitMinutes} min (${latestEst.category}).`,
    `Approach B capacity check on latest entry: arrival rate ${formatNum(latestPressure.arrivalRatePerMin)} students/min vs service rate ${formatNum(latestPressure.serviceRatePerMin)} orders/min (${latestPressure.summary}).`,
    `Across ${sorted.length} recorded observation(s) at ${outlet.name}, average estimated wait is ${avgWait.toFixed(2)} min; mean ordering duration is ${avgOrderDur.toFixed(2)} min and mean payment duration is ${avgPayDur.toFixed(2)} min (total service mean ${avgService.toFixed(2)} min).`,
  ];

  if (peakInfo.peakSession) {
    observedFacts.push(
      `Peak observed session: ${peakInfo.peakSession.label} averaging ${peakInfo.peakSession.avgWaitMinutes} min wait across ${peakInfo.peakSession.observationCount} observation(s).`
    );
  }

  const hypotheses: string[] = [];
  if (latestPressure.withinCapacity === false) {
    hypotheses.push(
      'Hypothesis: Queue growth is primarily driven by burst arrivals exceeding counter throughput during the initial minutes of the break.'
    );
  }
  if (avgOrderDur + avgPayDur > 1.0) {
    hypotheses.push(
      'Hypothesis: Pre-counter menu indecisiveness and payment verification together account for a major share of transaction time; displaying pricing ahead of the line may reduce counter dwell time.'
    );
  }
  hypotheses.push(
    'Hypothesis: Separating quick packaged-item buyers from custom hot-food orders or separating pickup from ordering may reduce overlap congestion near the counter.'
  );

  const recommendations: StructuredRecommendation[] = [];

  if (avgOrderDur >= 0.6 || latestEst.category === 'HIGH') {
    recommendations.push({
      id: 'rec-menu-visibility',
      identifiedProblem: 'Decision and pricing hesitation at the ordering counter',
      supportingData: `Mean ordering time is ${avgOrderDur.toFixed(2)} min and mean payment time is ${avgPayDur.toFixed(2)} min across ${sorted.length} observation(s).`,
      suggestedAction:
        'Display high-contrast menu boards and prices at the queue entry point and encourage students to finalize orders and UPI/payment apps before reaching the cashier.',
      expectedImpact:
        'May reduce per-student ordering and payment dwell time, lowering total service time in Approach A.',
      confidenceLevel: 'High',
      howToMeasure:
        'Record 5 follow-up observations measuring ordering_duration_minutes and payment_duration_minutes and compare against the current baseline.',
    });
  }

  if (latestPressure.withinCapacity === false) {
    recommendations.push({
      id: 'rec-queue-flow',
      identifiedProblem: 'Burst arrival rate exceeds current counter service rate',
      supportingData: `Latest arrival rate (${formatNum(latestPressure.arrivalRatePerMin)}/min) exceeds service rate (${formatNum(latestPressure.serviceRatePerMin)}/min) by ${formatNum(latestPressure.excessDemandPerMin)} students/min.`,
      suggestedAction:
        'Mark a clear queue starting boundary, separate the waiting line from the food pickup zone, and investigate whether quick-purchase items can use an express flow or whether counter allocation can be adjusted during peak breaks.',
      expectedImpact:
        'Reduces physical overlap congestion and helps operators test throughput improvements safely.',
      confidenceLevel: 'Medium',
      howToMeasure:
        'Track orders_completed per break_duration_minutes and monitor whether arrival_rate <= service_rate during peak sessions.',
    });
  }

  recommendations.push({
    id: 'rec-quick-vs-prep',
    identifiedProblem: 'Service-time variation across different order types sharing one queue',
    supportingData: `Observed average service time is ${avgService.toFixed(2)} min with latest queue category ${latestEst.category ?? 'N/A'}.`,
    suggestedAction:
      'Study whether packed/ready-to-go items have significantly shorter service times than made-to-order items, and evaluate alternative queue-flow arrangements if variance is high.',
    expectedImpact:
      'Improves fairness and predictability of waiting-time estimates for students on short breaks.',
    confidenceLevel: 'Medium',
    howToMeasure:
      'Log separate service-time samples for quick vs prepared orders over 5 breaks and compare standard deviation and average wait.',
  });

  const summaryParts = [
    `Rule-based insights — AI provider unavailable.`,
    ...whatIfResponses,
    `For ${outlet.name}, the latest estimate is ${latestEst.estimatedWaitMinutes} min (${latestEst.category}) with ${latest.studentsAhead} students ahead across ${latest.activeCounters} active counter(s).`,
  ];

  return {
    provider: 'rule-based-fallback',
    isFallback: true,
    summary: summaryParts.join(' '),
    observedFacts,
    hypotheses,
    recommendations,
    generatedAt: new Date().toISOString(),
  };
}
