import type {
  BreakSession,
  DemandPressureResult,
  QueueCategory,
  QueueEstimateResult,
  QueueObservation,
} from '../types/queuewise';

/**
 * Central IPS Approach A Queue Waiting-Time Estimation Engine.
 * Preserves the exact IPS 25ESCS01 formula & validation rules:
 *   Estimated Wait = (Students Ahead * Average Service Time) / Active Counters
 * Validation:
 *   students_ahead >= 0, service_time > 0, active_counters > 0
 * Categories:
 *   LOW: 0 - 3 min
 *   MODERATE: > 3 - 7 min
 *   HIGH: > 7 min
 */
export function categorizeWaitTime(waitMinutes: number): QueueCategory {
  if (waitMinutes <= 3) return 'LOW';
  if (waitMinutes <= 7) return 'MODERATE';
  return 'HIGH';
}

export function estimateWaitTime(
  studentsAhead: number,
  serviceTimeMinutes: number,
  activeCounters: number
): QueueEstimateResult {
  const now = new Date().toISOString();

  if (
    !Number.isFinite(studentsAhead) ||
    !Number.isFinite(serviceTimeMinutes) ||
    !Number.isFinite(activeCounters)
  ) {
    return {
      valid: false,
      error: 'Invalid input: numeric values are required.',
      studentsAhead,
      serviceTimeMinutes,
      activeCounters,
      estimatedWaitMinutes: null,
      category: null,
      formulaText: 'Invalid input',
      calculatedAt: now,
    };
  }

  if (studentsAhead < 0 || serviceTimeMinutes <= 0 || activeCounters <= 0) {
    return {
      valid: false,
      error:
        'Invalid input: students ahead must be >= 0, service time > 0, and active counters > 0.',
      studentsAhead,
      serviceTimeMinutes,
      activeCounters,
      estimatedWaitMinutes: null,
      category: null,
      formulaText: 'Invalid input',
      calculatedAt: now,
    };
  }

  const rawWait = (studentsAhead * serviceTimeMinutes) / activeCounters;
  const estimatedWaitMinutes = Math.round(rawWait * 100) / 100;
  const category = categorizeWaitTime(estimatedWaitMinutes);

  return {
    valid: true,
    studentsAhead,
    serviceTimeMinutes,
    activeCounters,
    estimatedWaitMinutes,
    category,
    formulaText: `(${studentsAhead} × ${serviceTimeMinutes} min) ÷ ${activeCounters} counter${activeCounters === 1 ? '' : 's'} = ${estimatedWaitMinutes} min`,
    calculatedAt: now,
  };
}

/**
 * IPS Approach B Demand-Pressure Analyzer:
 *   Arrival Rate = Arrival Count / Break Duration
 *   Service Rate = Orders Completed / Break Duration
 *   If arrival_rate <= service_rate -> within capacity
 *   Else -> Excess Demand = arrival_rate - service_rate
 */
export function analyzeDemandPressure(
  arrivalCount: number,
  breakDurationMinutes: number,
  ordersCompleted: number
): DemandPressureResult {
  if (
    !Number.isFinite(arrivalCount) ||
    !Number.isFinite(breakDurationMinutes) ||
    !Number.isFinite(ordersCompleted) ||
    arrivalCount < 0 ||
    breakDurationMinutes <= 0 ||
    ordersCompleted < 0
  ) {
    return {
      valid: false,
      error:
        'Invalid input: arrival count >= 0, break duration > 0, and orders completed >= 0 are required.',
      arrivalCount,
      breakDurationMinutes,
      ordersCompleted,
      arrivalRatePerMin: null,
      serviceRatePerMin: null,
      excessDemandPerMin: null,
      withinCapacity: null,
      summary: 'Invalid input',
    };
  }

  const arrivalRatePerMin = Math.round((arrivalCount / breakDurationMinutes) * 1000) / 1000;
  const serviceRatePerMin = Math.round((ordersCompleted / breakDurationMinutes) * 1000) / 1000;
  const withinCapacity = arrivalRatePerMin <= serviceRatePerMin;
  const excessDemandPerMin = withinCapacity
    ? 0
    : Math.round((arrivalRatePerMin - serviceRatePerMin) * 1000) / 1000;

  return {
    valid: true,
    arrivalCount,
    breakDurationMinutes,
    ordersCompleted,
    arrivalRatePerMin,
    serviceRatePerMin,
    excessDemandPerMin,
    withinCapacity,
    summary: withinCapacity
      ? 'Demand is within service capacity'
      : `Peak demand exceeds capacity by ${excessDemandPerMin} students/min`,
  };
}

export interface AcademicTestCase {
  id: string;
  label: 'NORMAL' | 'BOUNDARY' | 'NO ACTION' | 'EDGE';
  description: string;
  inputs: {
    studentsAhead: number;
    serviceTime: number;
    activeCounters: number;
  };
  expectedText: string;
  expectedValid: boolean;
  expectedWait: number | null;
  expectedCategory: QueueCategory | null;
}

export const ACADEMIC_TEST_CASES: AcademicTestCase[] = [
  {
    id: 'tc-normal',
    label: 'NORMAL',
    description: '4 students ahead, 2 min service time, 1 counter',
    inputs: { studentsAhead: 4, serviceTime: 2, activeCounters: 1 },
    expectedText: '8 minutes, HIGH',
    expectedValid: true,
    expectedWait: 8,
    expectedCategory: 'HIGH',
  },
  {
    id: 'tc-boundary',
    label: 'BOUNDARY',
    description: '2 students ahead, 1.5 min service time, 1 counter',
    inputs: { studentsAhead: 2, serviceTime: 1.5, activeCounters: 1 },
    expectedText: '3 minutes, LOW',
    expectedValid: true,
    expectedWait: 3,
    expectedCategory: 'LOW',
  },
  {
    id: 'tc-no-action',
    label: 'NO ACTION',
    description: '0 students ahead, 2 min service time, 1 counter',
    inputs: { studentsAhead: 0, serviceTime: 2, activeCounters: 1 },
    expectedText: '0 minutes, LOW',
    expectedValid: true,
    expectedWait: 0,
    expectedCategory: 'LOW',
  },
  {
    id: 'tc-edge',
    label: 'EDGE',
    description: '5 students ahead, 2 min service time, 0 counters',
    inputs: { studentsAhead: 5, serviceTime: 2, activeCounters: 0 },
    expectedText: 'Invalid input',
    expectedValid: false,
    expectedWait: null,
    expectedCategory: null,
  },
];

export function runAcademicTestSuite() {
  return ACADEMIC_TEST_CASES.map((tc) => {
    const actual = estimateWaitTime(
      tc.inputs.studentsAhead,
      tc.inputs.serviceTime,
      tc.inputs.activeCounters
    );
    const passed = tc.expectedValid
      ? actual.valid &&
        actual.estimatedWaitMinutes === tc.expectedWait &&
        actual.category === tc.expectedCategory
      : !actual.valid;

    return {
      ...tc,
      actual,
      actualText: actual.valid
        ? `${actual.estimatedWaitMinutes} minutes, ${actual.category}`
        : 'Invalid input',
      passed,
    };
  });
}

export interface PeakPeriodSummary {
  session: BreakSession;
  label: string;
  observationCount: number;
  avgWaitMinutes: number;
  avgQueueSize: number;
  avgArrivalRate: number;
  avgServiceRate: number;
}

const SESSION_LABELS: Record<BreakSession, string> = {
  morning: 'Morning Break',
  afternoon: 'Afternoon / Lunch Break',
  evening: 'Evening Break',
};

export function detectPeakPeriods(observations: QueueObservation[]): {
  hasEnoughData: boolean;
  peakSession: PeakPeriodSummary | null;
  sessions: PeakPeriodSummary[];
} {
  if (observations.length === 0) {
    return { hasEnoughData: false, peakSession: null, sessions: [] };
  }

  const grouped: Record<BreakSession, QueueObservation[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };

  for (const obs of observations) {
    grouped[obs.breakSession].push(obs);
  }

  const sessions: PeakPeriodSummary[] = (Object.keys(grouped) as BreakSession[])
    .filter((s) => grouped[s].length > 0)
    .map((session) => {
      const list = grouped[session];
      let waitSum = 0;
      let queueSum = 0;
      let arrSum = 0;
      let srvSum = 0;
      for (const item of list) {
        const est = estimateWaitTime(
          item.studentsAhead,
          item.avgServiceTimeMinutes,
          item.activeCounters
        );
        const dp = analyzeDemandPressure(
          item.studentsArriving,
          item.breakDurationMinutes,
          item.ordersCompleted
        );
        waitSum += est.estimatedWaitMinutes ?? 0;
        queueSum += item.studentsAhead;
        arrSum += dp.arrivalRatePerMin ?? 0;
        srvSum += dp.serviceRatePerMin ?? 0;
      }
      const n = list.length;
      return {
        session,
        label: SESSION_LABELS[session],
        observationCount: n,
        avgWaitMinutes: Math.round((waitSum / n) * 100) / 100,
        avgQueueSize: Math.round((queueSum / n) * 10) / 10,
        avgArrivalRate: Math.round((arrSum / n) * 100) / 100,
        avgServiceRate: Math.round((srvSum / n) * 100) / 100,
      };
    });

  const sorted = [...sessions].sort((a, b) => b.avgWaitMinutes - a.avgWaitMinutes);
  return {
    hasEnoughData: observations.length >= 3,
    peakSession: sorted[0] ?? null,
    sessions,
  };
}

export interface ForecastPoint {
  stepLabel: string;
  observedWait?: number;
  forecastWait?: number;
}

/**
 * Experimental linear-trend + moving-average forecast strictly grounded in recorded observations.
 * Requires at least 5 historical observations; never fabricates predictions when data is sparse.
 */
export function computeHistoricalForecast(observations: QueueObservation[]): {
  available: boolean;
  reason?: string;
  points: ForecastPoint[];
  nextWaitEstimate: number | null;
  trendDirection: 'rising' | 'falling' | 'stable' | 'insufficient';
} {
  const ordered = [...observations].sort(
    (a, b) => new Date(a.observedAt).getTime() - new Date(b.observedAt).getTime()
  );

  const waits = ordered.map((obs) => {
    const est = estimateWaitTime(
      obs.studentsAhead,
      obs.avgServiceTimeMinutes,
      obs.activeCounters
    );
    return {
      label: new Date(obs.observedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      }) + ' ' + obs.breakSession.slice(0, 3).toUpperCase(),
      wait: est.estimatedWaitMinutes ?? 0,
    };
  });

  if (waits.length < 5) {
    return {
      available: false,
      reason: `Forecasting requires at least 5 recorded observations for this scope (currently ${waits.length}). Record more breaks to unlock experimental projections.`,
      points: waits.map((w) => ({ stepLabel: w.label, observedWait: w.wait })),
      nextWaitEstimate: null,
      trendDirection: 'insufficient',
    };
  }

  // Simple least-squares regression over ordered observations
  const n = waits.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += waits[i].wait;
    sumXY += i * waits[i].wait;
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const points: ForecastPoint[] = waits.map((w) => ({
    stepLabel: w.label,
    observedWait: w.wait,
  }));

  for (let step = 1; step <= 3; step++) {
    const projected = Math.max(0, Math.round((intercept + slope * (n - 1 + step)) * 100) / 100);
    points.push({
      stepLabel: `Forecast +${step}`,
      forecastWait: projected,
    });
  }

  const nextWaitEstimate = points[n]?.forecastWait ?? null;
  const trendDirection =
    slope > 0.15 ? 'rising' : slope < -0.15 ? 'falling' : 'stable';

  return {
    available: true,
    points,
    nextWaitEstimate,
    trendDirection,
  };
}

export function solveWhatIfScenario(params: {
  studentsAhead: number;
  serviceTimeMinutes: number;
  activeCounters: number;
  breakDurationMinutes: number;
  arrivalCount: number;
}) {
  const estimate = estimateWaitTime(
    params.studentsAhead,
    params.serviceTimeMinutes,
    params.activeCounters
  );
  // Theoretical capacity per break based on active counters / service time
  const maxStudentsServedInBreak =
    params.serviceTimeMinutes > 0 && params.activeCounters > 0 && params.breakDurationMinutes > 0
      ? Math.floor((params.breakDurationMinutes * params.activeCounters) / params.serviceTimeMinutes)
      : 0;
  const pressure = analyzeDemandPressure(
    params.arrivalCount,
    params.breakDurationMinutes,
    maxStudentsServedInBreak
  );

  return {
    estimate,
    maxStudentsServedInBreak,
    pressure,
  };
}
