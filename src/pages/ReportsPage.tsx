import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { runRuleBasedAIAnalysis } from '../lib/aiFallback';
import {
  analyzeDemandPressure,
  detectPeakPeriods,
  estimateWaitTime,
  runAcademicTestSuite,
} from '../lib/queueEngine';
import { Button, Card, ProvenanceBadge } from '../components/ui';

export const ReportsPage: React.FC = () => {
  const { authorizedOutlets, authorizedObservations, organizations, activeOutlet } = useApp();
  const [selectedOutletId, setSelectedOutletId] = useState<string>(
    activeOutlet?.id || authorizedOutlets[0]?.id || 'all'
  );
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const targetOutlet =
    authorizedOutlets.find((o) => o.id === selectedOutletId) || authorizedOutlets[0] || null;

  const filteredObs = useMemo(() => {
    return authorizedObservations
      .filter((o) => (selectedOutletId === 'all' ? true : o.outletId === selectedOutletId))
      .filter((o) => (fromDate ? new Date(o.observedAt) >= new Date(fromDate) : true))
      .filter((o) =>
        toDate ? new Date(o.observedAt) <= new Date(`${toDate}T23:59:59`) : true
      )
      .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());
  }, [authorizedObservations, selectedOutletId, fromDate, toDate]);

  const testResults = useMemo(() => runAcademicTestSuite(), []);
  const peakInfo = useMemo(() => detectPeakPeriods(filteredObs), [filteredObs]);

  const aiSummary = useMemo(() => {
    if (!targetOutlet) return null;
    const org = organizations.find((o) => o.id === targetOutlet.organizationId);
    return runRuleBasedAIAnalysis('Generate summary recommendations for report', {
      organizationId: targetOutlet.organizationId,
      organizationName: org?.name || 'Organization',
      outlet: targetOutlet,
      observations: filteredObs,
    });
  }, [targetOutlet, organizations, filteredObs]);

  const exportCsv = () => {
    const header =
      'Date,Outlet,Session,Students Ahead,Service Time (min),Counters,Est Wait (min),Category,Arrival Rate,Service Rate,Demo\n';
    const rows = filteredObs
      .map((o) => {
        const name = authorizedOutlets.find((ot) => ot.id === o.outletId)?.name || o.outletId;
        const est = estimateWaitTime(o.studentsAhead, o.avgServiceTimeMinutes, o.activeCounters);
        const dp = analyzeDemandPressure(
          o.studentsArriving,
          o.breakDurationMinutes,
          o.ordersCompleted
        );
        return `"${o.observedAt}","${name}",${o.breakSession},${o.studentsAhead},${o.avgServiceTimeMinutes},${o.activeCounters},${est.estimatedWaitMinutes ?? ''},${est.category ?? ''},${dp.arrivalRatePerMin ?? ''},${dp.serviceRatePerMin ?? ''},${Boolean(o.isDemo)}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `queuewise-report-${selectedOutletId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Reporting & Export Center</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Generate printable PDF summaries or CSV datasets scoped to your authorized outlets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print / Save as PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="no-print grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs">
          <span className="text-[var(--text-muted)]">Branch Scope</span>
          <select
            value={selectedOutletId}
            onChange={(e) => setSelectedOutletId(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          >
            <option value="all">All Authorized Outlets</option>
            {authorizedOutlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[var(--text-muted)]">From Date</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-[var(--text-muted)]">To Date</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
          />
        </label>
      </Card>

      {/* Printable 10-Section Report */}
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              QUEUEWISE 2.0 — Comprehensive Report
            </p>
            <h2 className="mt-1 font-display text-xl font-bold">
              {selectedOutletId === 'all' ? 'All Authorized Canteen Outlets' : targetOutlet?.name}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Generated {new Date().toLocaleString()}
            </p>
          </div>
          <ProvenanceBadge kind={filteredObs.some((o) => o.isDemo) ? 'demo' : 'observed'} />
        </div>

        <div className="grid gap-4 md:grid-cols-2 text-xs leading-relaxed">
          <div>
            <h3 className="font-bold text-cyan-400">1. Project Information</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              Jain (Deemed-to-be University) · Introduction to Problem Solving (25ESCS01) · Team:
              Sai Varshitha (26BTRGA083), Saksham (26BTRGA084), Sachin (26BTRGA082).
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cyan-400">2. Problem Statement</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              Students using the college canteen during short class breaks face long and
              unpredictable waits due to burst arrivals and variable ordering/payment times.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cyan-400">3. Inputs & Outputs</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              Inputs: students_ahead (&ge;0), service_time (&gt;0), active_counters (&gt;0). Output:
              estimated wait in minutes + category (LOW &le;3, MODERATE &le;7, HIGH &gt;7).
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cyan-400">4. Core Algorithm</h3>
            <p className="mt-1 font-mono-num text-[var(--text-secondary)]">
              wait = (students_ahead × service_time) ÷ active_counters
            </p>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-bold text-cyan-400">
            5 & 6. Observations & Calculations ({filteredObs.length} entries)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Session</th>
                  <th className="py-2 pr-3">Ahead</th>
                  <th className="py-2 pr-3">Service</th>
                  <th className="py-2 pr-3">Counters</th>
                  <th className="py-2 pr-3">Est. Wait</th>
                  <th className="py-2">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredObs.slice(0, 12).map((o) => {
                  const est = estimateWaitTime(
                    o.studentsAhead,
                    o.avgServiceTimeMinutes,
                    o.activeCounters
                  );
                  return (
                    <tr key={o.id}>
                      <td className="py-2 pr-3">{new Date(o.observedAt).toLocaleString()}</td>
                      <td className="py-2 pr-3 capitalize">{o.breakSession}</td>
                      <td className="py-2 pr-3 font-mono-num">{o.studentsAhead}</td>
                      <td className="py-2 pr-3 font-mono-num">{o.avgServiceTimeMinutes}m</td>
                      <td className="py-2 pr-3 font-mono-num">{o.activeCounters}</td>
                      <td className="py-2 pr-3 font-mono-num font-semibold">
                        {est.estimatedWaitMinutes}m ({est.category})
                      </td>
                      <td className="py-2">{o.isDemo ? 'Demo Data' : 'Recorded'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 text-xs">
          <div>
            <h3 className="font-bold text-cyan-400">7. Analytics Summary</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              {peakInfo.peakSession
                ? `Peak period: ${peakInfo.peakSession.label} (${peakInfo.peakSession.avgWaitMinutes} min average wait).`
                : 'Insufficient observations for peak detection.'}
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cyan-400">8. Verification Test Results</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              {testResults.filter((t) => t.passed).length} / {testResults.length} IPS verification
              cases passing (Normal, Boundary, No-Action, Edge).
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cyan-400">9. AI Recommendations</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              {aiSummary?.recommendations[0]?.suggestedAction ||
                'Display menu/prices early and separate waiting and pickup zones.'}
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cyan-400">10. Known Limitations</h3>
            <p className="mt-1 text-[var(--text-secondary)]">
              Assumes even counter distribution, constant average service time, and frozen queue
              snapshots between observations. Demonstration records are explicitly tagged.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};
