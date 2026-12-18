import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Bot, Calculator, CheckCircle2, Clock, PlusCircle, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { runRuleBasedAIAnalysis } from '../lib/aiFallback';
import { analyzeDemandPressure, estimateWaitTime } from '../lib/queueEngine';
import type { BreakSession } from '../types/queuewise';
import { AnimatedWaitRing } from '../components/ui/AnimatedWaitRing';
import {
  Button,
  Card,
  CategoryBadge,
  EmptyState,
  InputField,
  ProvenanceBadge,
  SelectField,
  StatCard,
} from '../components/ui';

export const ManagerDashboard: React.FC = () => {
  const { activeOutlet, authorizedObservations, organizations, createObservation } = useApp();

  const [studentsAhead, setStudentsAhead] = useState(6);
  const [serviceTime, setServiceTime] = useState(activeOutlet?.defaultServiceTime ?? 1.8);
  const [activeCounters, setActiveCounters] = useState(activeOutlet?.activeCounters ?? 2);

  // Quick observation form state
  const [breakSession, setBreakSession] = useState<BreakSession>('morning');
  const [breakDuration, setBreakDuration] = useState(15);
  const [studentsArriving, setStudentsArriving] = useState(22);
  const [orderingDuration, setOrderingDuration] = useState(0.7);
  const [paymentDuration, setPaymentDuration] = useState(0.5);
  const [ordersCompleted, setOrdersCompleted] = useState(16);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (activeOutlet) {
      setServiceTime(activeOutlet.defaultServiceTime);
      setActiveCounters(activeOutlet.activeCounters);
    }
  }, [activeOutlet]);

  if (!activeOutlet) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" />}
        title="No assigned canteen branch"
        description="Ask your franchise owner to assign an active canteen branch to your manager account."
      />
    );
  }

  const outletObs = authorizedObservations
    .filter((o) => o.outletId === activeOutlet.id)
    .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());

  const latest = outletObs[0];
  const liveEstimate = estimateWaitTime(studentsAhead, serviceTime, activeCounters);
  const latestEst = latest
    ? estimateWaitTime(latest.studentsAhead, latest.avgServiceTimeMinutes, latest.activeCounters)
    : null;
  const latestPressure = latest
    ? analyzeDemandPressure(
        latest.studentsArriving,
        latest.breakDurationMinutes,
        latest.ordersCompleted
      )
    : null;

  const org = organizations.find((o) => o.id === activeOutlet.organizationId);
  const quickAI = runRuleBasedAIAnalysis('What is causing current congestion?', {
    organizationId: activeOutlet.organizationId,
    organizationName: org?.name || 'Organization',
    outlet: activeOutlet,
    observations: outletObs,
  });

  const handleLogObservation = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = createObservation({
      outletId: activeOutlet.id,
      observedAt: new Date().toISOString(),
      breakSession,
      breakDurationMinutes: breakDuration,
      studentsArriving,
      studentsAhead,
      orderingDurationMinutes: orderingDuration,
      paymentDurationMinutes: paymentDuration,
      avgServiceTimeMinutes: serviceTime,
      activeCounters,
      ordersCompleted,
      notes: notes.trim() || undefined,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Failed to save observation.' });
      return;
    }
    setNotes('');
    setFeedback({
      type: 'ok',
      text: 'Observation recorded! Analytics, notifications, and student wait estimates updated.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold">{activeOutlet.name}</h1>
            <ProvenanceBadge kind="observed" />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {activeOutlet.locationLabel} · {activeOutlet.breakSchedule}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/ai">
            <Button variant="secondary" size="sm">
              <Bot className="h-4 w-4 text-cyan-400" /> Open QueueWise AI
            </Button>
          </Link>
          <Link to={`/q/${activeOutlet.slug}`}>
            <Button size="sm">Public QR Display</Button>
          </Link>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Latest Estimated Wait"
          value={latestEst?.estimatedWaitMinutes !== null && latestEst ? `${latestEst.estimatedWaitMinutes} min` : '—'}
          sub={latestEst?.category ? `Category: ${latestEst.category}` : 'No observations yet'}
          icon={<Clock className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Active Counters"
          value={activeOutlet.activeCounters}
          sub={`Default service: ${activeOutlet.defaultServiceTime} min/order`}
          icon={<Users className="h-4 w-4" />}
          accent="teal"
        />
        <StatCard
          label="Recorded Observations"
          value={outletObs.length}
          sub="Stored for analytics & AI"
          icon={<Activity className="h-4 w-4" />}
          accent="violet"
        />
        <StatCard
          label="Latest Demand Pressure"
          value={
            latestPressure?.withinCapacity === null || !latestPressure
              ? '—'
              : latestPressure.withinCapacity
                ? 'Balanced'
                : `+${latestPressure.excessDemandPerMin}/m`
          }
          sub={latestPressure?.summary || 'Log orders completed to analyze'}
          icon={<Calculator className="h-4 w-4" />}
          accent={latestPressure?.withinCapacity === false ? 'rose' : 'teal'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live IPS Estimator & Quick Observation Logger */}
        <Card className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">
                Core Wait Estimator & Observation Logger
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Uses the validated IPS Approach A algorithm before saving to database.
              </p>
            </div>
            <CategoryBadge category={liveEstimate.category} />
          </div>

          <div className="grid gap-5 sm:grid-cols-12 items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="sm:col-span-5 flex flex-col items-center">
              <AnimatedWaitRing
                waitMinutes={liveEstimate.estimatedWaitMinutes}
                category={liveEstimate.category}
                size={140}
              />
            </div>
            <div className="sm:col-span-7 space-y-2 text-xs">
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Mathematical Calculation
              </p>
              <p className="font-mono-num text-sm font-semibold text-cyan-300">
                {liveEstimate.formulaText}
              </p>
              {!liveEstimate.valid && (
                <p className="text-rose-400">{liveEstimate.error}</p>
              )}
              <p className="text-[11px] text-[var(--text-muted)]">
                Inputs: {studentsAhead} ahead · {serviceTime} min/order · {activeCounters} counter(s)
              </p>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleLogObservation} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <InputField
                label="Students Ahead"
                type="number"
                min={0}
                value={studentsAhead}
                onChange={(e) => setStudentsAhead(Number(e.target.value))}
              />
              <InputField
                label="Avg Service Time (min)"
                type="number"
                step="0.1"
                min={0.1}
                value={serviceTime}
                onChange={(e) => setServiceTime(Number(e.target.value))}
              />
              <InputField
                label="Active Counters"
                type="number"
                min={1}
                value={activeCounters}
                onChange={(e) => setActiveCounters(Number(e.target.value))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <SelectField
                label="Break Session"
                value={breakSession}
                onChange={(e) => setBreakSession(e.target.value as BreakSession)}
              >
                <option value="morning">Morning Break</option>
                <option value="afternoon">Afternoon / Lunch</option>
                <option value="evening">Evening Break</option>
              </SelectField>
              <InputField
                label="Break Duration (min)"
                type="number"
                min={1}
                value={breakDuration}
                onChange={(e) => setBreakDuration(Number(e.target.value))}
              />
              <InputField
                label="Students Arriving"
                type="number"
                min={0}
                value={studentsArriving}
                onChange={(e) => setStudentsArriving(Number(e.target.value))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <InputField
                label="Ordering Time (min)"
                type="number"
                step="0.05"
                min={0}
                value={orderingDuration}
                onChange={(e) => setOrderingDuration(Number(e.target.value))}
              />
              <InputField
                label="Payment Time (min)"
                type="number"
                step="0.05"
                min={0}
                value={paymentDuration}
                onChange={(e) => setPaymentDuration(Number(e.target.value))}
              />
              <InputField
                label="Orders Completed"
                type="number"
                min={0}
                value={ordersCompleted}
                onChange={(e) => setOrdersCompleted(Number(e.target.value))}
              />
            </div>

            <InputField
              label="Observation Notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Menu questions slowed counter 1"
            />

            <Button type="submit" disabled={!liveEstimate.valid}>
              <PlusCircle className="h-4 w-4" /> Save Queue Observation
            </Button>
          </form>
        </Card>

        {/* Right Column: AI Decision Support Preview & Recent History */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-cyan-500/25 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                <Bot className="h-4 w-4" /> QUEUEWISE RECOMMENDATIONS
              </span>
              <ProvenanceBadge kind="fallback" />
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {quickAI.summary}
            </p>
            {quickAI.recommendations.slice(0, 2).map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-[var(--text-primary)]">{rec.identifiedProblem}</p>
                <p className="text-[var(--text-secondary)]">{rec.suggestedAction}</p>
              </div>
            ))}
            <Link to="/app/ai" className="inline-block">
              <Button variant="secondary" size="sm">
                Ask What-If Questions
              </Button>
            </Link>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">Recent Observations</h3>
              <Link to="/app/observations" className="text-xs text-cyan-400 hover:underline">
                Manage all →
              </Link>
            </div>
            <div className="space-y-2">
              {outletObs.slice(0, 4).map((obs) => {
                const est = estimateWaitTime(
                  obs.studentsAhead,
                  obs.avgServiceTimeMinutes,
                  obs.activeCounters
                );
                return (
                  <div
                    key={obs.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium capitalize">
                        {obs.breakSession} · {obs.studentsAhead} ahead
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {new Date(obs.observedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-bold text-cyan-400">
                        {est.estimatedWaitMinutes}m
                      </span>
                      <CategoryBadge category={est.category} />
                    </div>
                  </div>
                );
              })}
              {outletObs.length === 0 && (
                <p className="text-xs text-[var(--text-muted)]">
                  No observations logged for this outlet yet.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
        <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
        <span>
          Multi-tenant guard active: only observations belonging to {org?.name || 'your organization'} are visible.
        </span>
      </div>
    </div>
  );
};
