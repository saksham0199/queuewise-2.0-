import React, { useState } from 'react';
import { CheckCircle2, Play, ShieldAlert, XCircle } from 'lucide-react';
import { runAcademicTestSuite } from '../lib/queueEngine';
import { Button, Card } from '../components/ui';

export const AcademicModePage: React.FC = () => {
  const [testResults, setTestResults] = useState<ReturnType<typeof runAcademicTestSuite> | null>(
    () => runAcademicTestSuite()
  );

  const runTests = () => {
    setTestResults(runAcademicTestSuite());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Jain (Deemed-to-be University) · Introduction to Problem Solving — 25ESCS01
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Academic & Algorithm Verification Mode
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Team: Sai Varshitha (26BTRGA083) · Saksham (26BTRGA084) · Sachin (26BTRGA082) · CSE (Gen AI)-B
          </p>
        </div>
        <Button onClick={runTests}>
          <Play className="h-4 w-4" /> Execute All 4 IPS Test Cases
        </Button>
      </div>

      {/* Problem Statement & WHO/WHAT/WHERE/WHEN/WHY */}
      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold">1. Agreed Team Problem Statement & Boundary</h2>
        <p className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 text-sm leading-relaxed text-[var(--text-primary)]">
          Students using the college canteen during short class breaks experience long and
          unpredictable waiting times because many orders arrive together and ordering, payment, and
          food collection take different amounts of time. This reduces their break time and may cause
          them to return late to class or leave without food.
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
          {[
            { k: 'WHO', v: 'Students who use the college canteen during short breaks.' },
            { k: 'WHAT', v: 'Long waiting times, crowding, and uncertainty about how long they will wait.' },
            { k: 'WHERE', v: 'At the college canteen serving, ordering, and pickup area.' },
            { k: 'WHEN', v: 'Especially during morning and afternoon class breaks.' },
            { k: 'WHY', v: 'Lost break time, missed food, or late return to class.' },
          ].map((item) => (
            <div
              key={item.k}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
            >
              <p className="font-mono-num text-[11px] font-bold text-cyan-400">{item.k}</p>
              <p className="mt-1 text-[var(--text-secondary)]">{item.v}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
          <strong className="text-teal-400">Project Boundary:</strong> This project covers waiting
          time and queue flow during regular college breaks only. Food quality, menu planning,
          pricing, staffing decisions, online delivery, and infrastructure changes are out of scope.
        </div>
      </Card>

      {/* Four Sub-Problems */}
      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">2. Decomposition — Four Sub-Problems</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { id: 'SP1', title: 'Arrival Analysis', desc: 'Count student arrivals in fixed time intervals during breaks.' },
            { id: 'SP2', title: 'Service-Time Analysis', desc: 'Record approximate ordering and payment durations per order.' },
            { id: 'SP3', title: 'Waiting-Time Estimation', desc: 'Combine students ahead, average service time, and active counters.' },
            { id: 'SP4', title: 'Result Communication', desc: 'Display estimated wait in minutes plus Low / Moderate / High category.' },
          ].map((sp) => (
            <div
              key={sp.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
            >
              <span className="font-mono-num text-[11px] font-bold text-violet-400">{sp.id}</span>
              <p className="mt-1 font-semibold text-[var(--text-primary)]">{sp.title}</p>
              <p className="mt-1 text-[var(--text-secondary)]">{sp.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Approach A vs Approach B */}
      <Card className="overflow-x-auto">
        <h2 className="mb-3 font-display text-lg font-bold">
          3. Algorithm Comparison — Approach A vs. Approach B
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
            <tr>
              <th className="py-2 pr-4">Dimension</th>
              <th className="py-2 pr-4 text-cyan-400">Approach A (Primary Wait Estimator)</th>
              <th className="py-2 text-violet-300">Approach B (Demand Pressure Analyzer)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            <tr>
              <td className="py-2.5 pr-4 font-semibold">Core Formula</td>
              <td className="py-2.5 pr-4 font-mono-num">
                Wait = (students_ahead × service_time) ÷ active_counters
              </td>
              <td className="py-2.5 font-mono-num">
                Arrival Rate = arrivals ÷ break_min; Service Rate = orders ÷ break_min
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold">Purpose</td>
              <td className="py-2.5 pr-4">Estimates an individual student’s waiting time.</td>
              <td className="py-2.5">Analyzes overall demand pressure vs. capacity.</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold">Strength</td>
              <td className="py-2.5 pr-4">Directly answers WHO (waiting student) & WHAT (unpredictable wait).</td>
              <td className="py-2.5">Quantifies excess demand per minute for operator analysis.</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold">IPS Verdict</td>
              <td className="py-2.5 pr-4 text-emerald-400 font-semibold">Chosen as Core Estimator</td>
              <td className="py-2.5 text-amber-300">Used in Analytics & Simulator for Capacity Pressure</td>
            </tr>
          </tbody>
        </table>
      </Card>

      {/* Flowchart & Pseudocode */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-base font-bold">4. Algorithm Flowchart (Approach A)</h2>
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
            {[
              'START',
              'INPUT students_ahead, service_time, active_counters',
              'CHECK students_ahead >= 0 AND service_time > 0 AND active_counters > 0',
              'IF Invalid → PRINT "Invalid input" → END',
              'ELSE wait = (students_ahead × service_time) / active_counters',
              'IF wait <= 3 → "LOW" | ELSE IF wait <= 7 → "MODERATE" | ELSE → "HIGH"',
              'PRINT wait, category → END',
            ].map((node, idx) => (
              <React.Fragment key={node}>
                <div className="w-full max-w-md rounded-xl border border-cyan-500/30 bg-[var(--bg-surface)] px-3 py-2 text-center font-mono-num text-[11px]">
                  {node}
                </div>
                {idx < 6 && <span className="text-cyan-400">↓</span>}
              </React.Fragment>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-base font-bold">5. Refined Pseudocode</h2>
          <pre className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono-num text-xs leading-relaxed text-cyan-300">
{`BEGIN
  INPUT students_ahead, service_time, active_counters
  CHECK students_ahead >= 0, service_time > 0, active_counters > 0
  IF any input is invalid THEN
      PRINT "Invalid input"
  ELSE
      wait = (students_ahead * service_time) / active_counters
      IF wait <= 3 THEN category = "LOW"
      ELSE IF wait <= 7 THEN category = "MODERATE"
      ELSE category = "HIGH"
      PRINT wait, category
  END IF
END`}
          </pre>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
            <p className="font-semibold text-amber-300">Iterative Refinement Record</p>
            <p className="mt-1 text-[var(--text-secondary)]">
              Initial logic risked division-by-zero when <code>active_counters = 0</code> or
              negative queue sizes. Pre-calculation validation now safely rejects invalid inputs
              before division runs.
            </p>
          </div>
        </Card>
      </div>

      {/* Interactive 4 Test Cases */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">6. Interactive IPS Test Case Suite</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Executes directly against the central <code>estimateWaitTime()</code> function.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={runTests}>
            Re-run Suite
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {testResults?.map((tc) => (
            <div
              key={tc.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs"
            >
              <div>
                <p className="font-mono-num font-bold text-cyan-400">{tc.label}</p>
                <p className="mt-1 font-medium text-[var(--text-primary)]">{tc.description}</p>
                <p className="mt-1 text-[var(--text-muted)]">Expected: {tc.expectedText}</p>
                <p className="text-[var(--text-secondary)]">Actual: {tc.actualText}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-num text-[11px] font-bold ${
                  tc.passed
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                {tc.passed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> PASS
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5" /> FAIL
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Known Limitations */}
      <Card className="border-amber-500/25">
        <h2 className="mb-2 flex items-center gap-2 font-display text-base font-bold">
          <ShieldAlert className="h-4 w-4 text-amber-400" /> 7. Known Algorithm Limitations
        </h2>
        <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
          <li>• <strong>Even Counter Distribution:</strong> Assumes all active counters work continuously and share orders evenly.</li>
          <li>• <strong>Constant Service Time:</strong> Assumes average service time represents all orders, though prepared items take longer than packaged snacks.</li>
          <li>• <strong>Frozen Queue Snapshot:</strong> New arrivals joining after a student checks the queue are not dynamically tracked without a fresh observation.</li>
        </ul>
      </Card>
    </div>
  );
};
