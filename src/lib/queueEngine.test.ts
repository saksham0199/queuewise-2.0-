import { describe, expect, it } from 'vitest';
import {
  analyzeDemandPressure,
  categorizeWaitTime,
  computeHistoricalForecast,
  detectPeakPeriods,
  estimateWaitTime,
  runAcademicTestSuite,
} from './queueEngine';
import type { QueueObservation } from '../types/queuewise';

describe('QUEUEWISE 2.0 Core Queue Estimation Engine (IPS 25ESCS01)', () => {
  it('passes all 4 IPS academic test cases (Normal, Boundary, No-action, Edge)', () => {
    const results = runAcademicTestSuite();
    expect(results).toHaveLength(4);
    for (const result of results) {
      expect(result.passed).toBe(true);
    }
  });

  it('rejects negative students, zero/negative service time, and zero counters', () => {
    expect(estimateWaitTime(-1, 2, 1).valid).toBe(false);
    expect(estimateWaitTime(3, 0, 1).valid).toBe(false);
    expect(estimateWaitTime(3, -1.5, 1).valid).toBe(false);
    expect(estimateWaitTime(5, 2, 0).valid).toBe(false);
  });

  it('categorizes wait times accurately at exact boundaries', () => {
    expect(categorizeWaitTime(0)).toBe('LOW');
    expect(categorizeWaitTime(3)).toBe('LOW');
    expect(categorizeWaitTime(3.01)).toBe('MODERATE');
    expect(categorizeWaitTime(7)).toBe('MODERATE');
    expect(categorizeWaitTime(7.01)).toBe('HIGH');
  });

  it('computes IPS Approach B demand pressure accurately', () => {
    const over = analyzeDemandPressure(30, 15, 15);
    expect(over.valid).toBe(true);
    expect(over.arrivalRatePerMin).toBe(2);
    expect(over.serviceRatePerMin).toBe(1);
    expect(over.withinCapacity).toBe(false);
    expect(over.excessDemandPerMin).toBe(1);

    const balanced = analyzeDemandPressure(12, 15, 15);
    expect(balanced.valid).toBe(true);
    expect(balanced.withinCapacity).toBe(true);
    expect(balanced.excessDemandPerMin).toBe(0);
  });

  it('refuses to fabricate forecasts when fewer than 5 observations exist', () => {
    const sample: QueueObservation[] = [1, 2, 3].map((i) => ({
      id: `obs-${i}`,
      organizationId: 'org-1',
      outletId: 'out-1',
      recordedByName: 'Tester',
      observedAt: new Date(Date.now() - i * 3600_000).toISOString(),
      breakSession: 'morning',
      breakDurationMinutes: 15,
      studentsArriving: 20,
      studentsAhead: 4 + i,
      orderingDurationMinutes: 0.7,
      paymentDurationMinutes: 0.5,
      avgServiceTimeMinutes: 1.8,
      activeCounters: 1,
      ordersCompleted: 8,
    }));

    const forecast = computeHistoricalForecast(sample);
    expect(forecast.available).toBe(false);
    expect(forecast.nextWaitEstimate).toBeNull();
  });

  it('detects peak period accurately from recorded observations', () => {
    const sample: QueueObservation[] = [
      {
        id: '1',
        organizationId: 'org-1',
        outletId: 'out-1',
        recordedByName: 'Tester',
        observedAt: new Date().toISOString(),
        breakSession: 'morning',
        breakDurationMinutes: 15,
        studentsArriving: 12,
        studentsAhead: 2,
        orderingDurationMinutes: 0.5,
        paymentDurationMinutes: 0.5,
        avgServiceTimeMinutes: 1.5,
        activeCounters: 2,
        ordersCompleted: 12,
      },
      {
        id: '2',
        organizationId: 'org-1',
        outletId: 'out-1',
        recordedByName: 'Tester',
        observedAt: new Date().toISOString(),
        breakSession: 'afternoon',
        breakDurationMinutes: 30,
        studentsArriving: 45,
        studentsAhead: 12,
        orderingDurationMinutes: 1.0,
        paymentDurationMinutes: 0.8,
        avgServiceTimeMinutes: 2.0,
        activeCounters: 2,
        ordersCompleted: 24,
      },
    ];

    const peak = detectPeakPeriods(sample);
    expect(peak.peakSession?.session).toBe('afternoon');
  });
});
