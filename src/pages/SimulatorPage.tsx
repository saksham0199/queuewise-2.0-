import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, RotateCcw, Sliders, User } from 'lucide-react';
import { solveWhatIfScenario } from '../lib/queueEngine';
import { AnimatedWaitRing } from '../components/ui/AnimatedWaitRing';
import { Button, Card, CategoryBadge, ProvenanceBadge } from '../components/ui';

interface SimParams {
  studentsAhead: number;
  serviceTimeMinutes: number;
  activeCounters: number;
  breakDurationMinutes: number;
  arrivalCount: number;
}

const PRESETS: Record<string, { label: string; desc: string; params: SimParams }> = {
  normal: {
    label: '1. Normal Queue',
    desc: 'Typical mid-break load with balanced capacity.',
    params: {
      studentsAhead: 5,
      serviceTimeMinutes: 1.8,
      activeCounters: 2,
      breakDurationMinutes: 15,
      arrivalCount: 16,
    },
  },
  peak: {
    label: '2. Peak-Hour Rush',
    desc: 'Lunch break burst where arrivals exceed counter capacity.',
    params: {
      studentsAhead: 14,
      serviceTimeMinutes: 2.1,
      activeCounters: 2,
      breakDurationMinutes: 15,
      arrivalCount: 38,
    },
  },
  low: {
    label: '3. Low Crowd',
    desc: 'Late-break window with minimal line.',
    params: {
      studentsAhead: 2,
      serviceTimeMinutes: 1.5,
      activeCounters: 2,
      breakDurationMinutes: 15,
      arrivalCount: 8,
    },
  },
  highDemand: {
    label: '4. High Demand (1 Counter)',
    desc: 'Single active counter facing heavy arrival surge.',
    params: {
      studentsAhead: 12,
      serviceTimeMinutes: 2.2,
      activeCounters: 1,
      breakDurationMinutes: 15,
      arrivalCount: 30,
    },
  },
  improved: {
    label: '5. Improved Service-Time',
    desc: 'Pre-decided orders & faster UPI payment (1.3 min/order).',
    params: {
      studentsAhead: 12,
      serviceTimeMinutes: 1.3,
      activeCounters: 2,
      breakDurationMinutes: 15,
      arrivalCount: 30,
    },
  },
};

export const SimulatorPage: React.FC = () => {
  const [baseline, setBaseline] = useState<SimParams>(PRESETS.peak.params);
  const [scenario, setScenario] = useState<SimParams>(PRESETS.improved.params);

  const baseResult = solveWhatIfScenario(baseline);
  const simResult = solveWhatIfScenario(scenario);

  const waitDelta =
    baseResult.estimate.estimatedWaitMinutes !== null &&
    simResult.estimate.estimatedWaitMinutes !== null
      ? Math.round(
          (simResult.estimate.estimatedWaitMinutes - baseResult.estimate.estimatedWaitMinutes) * 100
        ) / 100
      : null;

  const visualPeople = Math.min(24, Math.max(0, scenario.studentsAhead));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Advanced Queue Simulation Lab</h1>
            <ProvenanceBadge kind="simulated" />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Interactive mathematical laboratory. Simulated scenarios are clearly separated from
            actual recorded observations.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setBaseline(PRESETS.peak.params);
            setScenario(PRESETS.normal.params);
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Lab
        </Button>
      </div>

      {/* Presets */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Object.entries(PRESETS).map(([key, item]) => (
          <button
            key={key}
            onClick={() => setScenario(item.params)}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left transition hover:border-cyan-400/50 cursor-pointer"
          >
            <p className="text-xs font-bold text-cyan-400">{item.label}</p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <Card className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Sliders className="h-4 w-4 text-cyan-400" /> Scenario Parameters
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setBaseline({ ...scenario })}
            >
              Lock as Baseline
            </Button>
          </div>

          {[
            {
              label: 'Queue Size (Students Ahead)',
              value: scenario.studentsAhead,
              min: 0,
              max: 30,
              step: 1,
              unit: 'students',
              onChange: (v: number) => setScenario({ ...scenario, studentsAhead: v }),
            },
            {
              label: 'Average Service Time',
              value: scenario.serviceTimeMinutes,
              min: 0.5,
              max: 5,
              step: 0.1,
              unit: 'min/order',
              onChange: (v: number) => setScenario({ ...scenario, serviceTimeMinutes: v }),
            },
            {
              label: 'Active Counters',
              value: scenario.activeCounters,
              min: 1,
              max: 6,
              step: 1,
              unit: 'counters',
              onChange: (v: number) => setScenario({ ...scenario, activeCounters: v }),
            },
            {
              label: 'Break Duration',
              value: scenario.breakDurationMinutes,
              min: 5,
              max: 60,
              step: 5,
              unit: 'min',
              onChange: (v: number) => setScenario({ ...scenario, breakDurationMinutes: v }),
            },
            {
              label: 'Student Arrivals in Break',
              value: scenario.arrivalCount,
              min: 0,
              max: 80,
              step: 1,
              unit: 'students',
              onChange: (v: number) => setScenario({ ...scenario, arrivalCount: v }),
            },
          ].map((ctrl) => (
            <div key={ctrl.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">{ctrl.label}</span>
                <span className="font-mono-num font-bold text-cyan-400">
                  {ctrl.value} {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={ctrl.value}
                onChange={(e) => ctrl.onChange(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          ))}
        </Card>

        {/* Results & Before/After Comparison */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="mb-4 font-display text-base font-bold">
              Before vs. After Mathematical Comparison
            </h2>
            <div className="grid gap-4 sm:grid-cols-3 items-center text-center">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Baseline
                </p>
                <p className="mt-1 font-mono-num text-2xl font-bold">
                  {baseResult.estimate.estimatedWaitMinutes}m
                </p>
                <div className="mt-2">
                  <CategoryBadge category={baseResult.estimate.category} />
                </div>
              </div>

              <div className="flex flex-col items-center justify-center gap-1">
                <ArrowRight className="h-5 w-5 text-cyan-400" />
                {waitDelta !== null && (
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      waitDelta <= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {waitDelta <= 0 ? `${waitDelta}m faster` : `+${waitDelta}m slower`}
                  </span>
                )}
              </div>

              <div className="rounded-2xl border border-cyan-400/35 bg-cyan-500/5 p-4 flex flex-col items-center">
                <AnimatedWaitRing
                  waitMinutes={simResult.estimate.estimatedWaitMinutes}
                  category={simResult.estimate.category}
                  size={120}
                  subtitle="Scenario"
                />
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <span className="text-[var(--text-muted)]">Arrival Rate (Approach B)</span>
                <p className="mt-1 font-mono-num text-base font-bold text-cyan-400">
                  {simResult.pressure.arrivalRatePerMin} / min
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <span className="text-[var(--text-muted)]">Max Service Rate</span>
                <p className="mt-1 font-mono-num text-base font-bold text-teal-400">
                  {simResult.pressure.serviceRatePerMin} / min
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <span className="text-[var(--text-muted)]">Break Capacity</span>
                <p className="mt-1 font-mono-num text-base font-bold text-violet-300">
                  {simResult.maxStudentsServedInBreak} students
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs font-medium text-[var(--text-secondary)]">
              Expected Condition: <strong className="text-cyan-400">{simResult.pressure.summary}</strong>
            </p>
          </Card>

          {/* Animated Queue Visualization */}
          <Card>
            <h3 className="mb-3 font-display text-sm font-bold">
              Animated Queue & Counter Flow Visualization
            </h3>
            <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: scenario.activeCounters }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-teal-400/40 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-300"
                  >
                    Counter {idx + 1}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                {visualPeople === 0 ? (
                  <span className="text-xs text-emerald-400">Queue empty (0 students ahead)</span>
                ) : (
                  Array.from({ length: visualPeople }).map((_, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: idx * 0.015 }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/12 text-cyan-300"
                      title={`Student #${idx + 1}`}
                    >
                      <User className="h-3.5 w-3.5" />
                    </motion.div>
                  ))
                )}
                {scenario.studentsAhead > 24 && (
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    +{scenario.studentsAhead - 24} more
                  </span>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
