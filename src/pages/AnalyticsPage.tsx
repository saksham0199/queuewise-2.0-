import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BarChart3, Flame, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  analyzeDemandPressure,
  computeHistoricalForecast,
  detectPeakPeriods,
  estimateWaitTime,
} from '../lib/queueEngine';
import { Card, EmptyState, ProvenanceBadge } from '../components/ui';

const TOOLTIP_STYLE = {
  backgroundColor: '#0d1322',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: '12px',
  fontSize: '12px',
};

export const AnalyticsPage: React.FC = () => {
  const { activeOutlet, authorizedOutlets, authorizedObservations } = useApp();

  const scopedObs = useMemo(() => {
    const base = activeOutlet
      ? authorizedObservations.filter((o) => o.outletId === activeOutlet.id)
      : authorizedObservations;
    return [...base].sort(
      (a, b) => new Date(a.observedAt).getTime() - new Date(b.observedAt).getTime()
    );
  }, [authorizedObservations, activeOutlet]);

  const timeSeries = useMemo(() => {
    return scopedObs.map((obs) => {
      const est = estimateWaitTime(
        obs.studentsAhead,
        obs.avgServiceTimeMinutes,
        obs.activeCounters
      );
      const dp = analyzeDemandPressure(
        obs.studentsArriving,
        obs.breakDurationMinutes,
        obs.ordersCompleted
      );
      const label = new Date(obs.observedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      return {
        label,
        queueSize: obs.studentsAhead,
        waitMinutes: est.estimatedWaitMinutes ?? 0,
        arrivalRate: dp.arrivalRatePerMin ?? 0,
        serviceRate: dp.serviceRatePerMin ?? 0,
        arrivals: obs.studentsArriving,
        completed: obs.ordersCompleted,
        isHigh: est.category === 'HIGH' ? 1 : 0,
      };
    });
  }, [scopedObs]);

  const peakInfo = useMemo(() => detectPeakPeriods(scopedObs), [scopedObs]);
  const forecast = useMemo(() => computeHistoricalForecast(scopedObs), [scopedObs]);

  const outletPerformance = useMemo(() => {
    return authorizedOutlets.map((ot) => {
      const list = authorizedObservations.filter((o) => o.outletId === ot.id);
      const avgWait = list.length
        ? Math.round(
            (list.reduce(
              (acc, o) =>
                acc +
                (estimateWaitTime(o.studentsAhead, o.avgServiceTimeMinutes, o.activeCounters)
                  .estimatedWaitMinutes ?? 0),
              0
            ) /
              list.length) *
              100
          ) / 100
        : 0;
      return {
        name: ot.name.split(' ').slice(0, 2).join(' '),
        avgWait,
        observations: list.length,
      };
    });
  }, [authorizedOutlets, authorizedObservations]);

  const sessionComparison = useMemo(() => {
    return peakInfo.sessions.map((s) => ({
      session: s.label,
      avgWait: s.avgWaitMinutes,
      avgQueue: s.avgQueueSize,
    }));
  }, [peakInfo]);

  if (authorizedObservations.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title="No Recorded Observations Yet"
        description="Log field observations in Observation Management to generate real queue analytics, peak-hour detection, and forecasting."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Analytics & Forecasting · {activeOutlet?.name || 'All Outlets'}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Every chart distinguishes observed entries, calculated estimates, and experimental
            forecasts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ProvenanceBadge kind="observed" />
          <ProvenanceBadge kind="calculated" />
          <ProvenanceBadge kind="forecast" />
        </div>
      </div>

      {/* Peak-Hour Detection Banner */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-amber-500/25">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/12 text-amber-400">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold">Peak-Hour Detection (Observed)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {peakInfo.peakSession
                ? `${peakInfo.peakSession.label} shows the highest congestion averaging ${peakInfo.peakSession.avgWaitMinutes} min wait across ${peakInfo.peakSession.observationCount} observation(s).`
                : 'No observations available for peak detection.'}
            </p>
          </div>
        </div>
        {!peakInfo.hasEnoughData && (
          <span className="text-[11px] text-amber-300">
            Preliminary (&lt; 3 observations recorded)
          </span>
        )}
      </Card>

      {/* Experimental Forecasting Module */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <TrendingUp className="h-4 w-4 text-amber-400" /> Historical Waiting-Time Forecast
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Linear trend over chronologically ordered observations ({scopedObs.length} recorded).
            </p>
          </div>
          <ProvenanceBadge kind="forecast" />
        </div>

        {!forecast.available ? (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
            <div>
              <p className="font-semibold">Forecasting Unavailable — Insufficient Historical Data</p>
              <p className="mt-1">{forecast.reason}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <span className="text-[var(--text-muted)]">Next-Break Projection</span>
                <p className="mt-1 font-mono-num text-xl font-bold text-amber-400">
                  {forecast.nextWaitEstimate} min
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <span className="text-[var(--text-muted)]">Observed Trend</span>
                <p className="mt-1 font-mono-num text-xl font-bold capitalize text-cyan-400">
                  {forecast.trendDirection}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <span className="text-[var(--text-muted)]">Confidence Disclaimer</span>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Experimental linear trend only; assumes consistent counter schedule.
                </p>
              </div>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecast.points}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="stepLabel" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} unit="m" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="observedWait"
                    name="Calculated Wait (Observed)"
                    stroke="#00e5ff"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="forecastWait"
                    name="Experimental Forecast"
                    stroke="#f59e0b"
                    strokeDasharray="5 5"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </Card>

      {/* 8 Core Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-display text-sm font-bold">1. Queue Size Over Time</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="queueSize"
                  name="Students Ahead"
                  stroke="#00e5ff"
                  fill="rgba(0,229,255,0.18)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-display text-sm font-bold">
            2 & 3. Arrival Rate vs. Service Rate Over Time
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Line dataKey="arrivalRate" name="Arrival Rate (/min)" stroke="#8b5cf6" strokeWidth={2} />
                <Line dataKey="serviceRate" name="Service Rate (/min)" stroke="#14b8a6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-display text-sm font-bold">
            4. Calculated Average Waiting Time
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} unit="m" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="waitMinutes" name="Est. Wait (min)" fill="#00e5ff" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-display text-sm font-bold">
            5. Morning vs. Afternoon Break Comparison
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="session" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="avgWait" name="Avg Wait (min)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgQueue" name="Avg Queue Size" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-display text-sm font-bold">
            6. Outlet Performance Comparison
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outletPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="avgWait" name="Avg Wait (min)" fill="#14b8a6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-display text-sm font-bold">
            7 & 8. Demand vs. Capacity & Historical Congestion
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="arrivals" name="Students Arriving" fill="#ef4444" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Orders Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
