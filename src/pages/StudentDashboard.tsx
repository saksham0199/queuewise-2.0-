import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, ExternalLink, MapPin, QrCode, Search, Sparkles, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectPeakPeriods, estimateWaitTime } from '../lib/queueEngine';
import type { Outlet } from '../types/queuewise';
import { AnimatedWaitRing } from '../components/ui/AnimatedWaitRing';
import {
  Button,
  Card,
  CategoryBadge,
  EmptyState,
  Modal,
  ProvenanceBadge,
} from '../components/ui';

export const StudentDashboard: React.FC = () => {
  const { publicOutlets, observations, organizations } = useApp();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'wait' | 'name'>('wait');
  const [qrOutlet, setQrOutlet] = useState<Outlet | null>(null);

  const enriched = useMemo(() => {
    return publicOutlets
      .map((outlet) => {
        const obsList = observations
          .filter((o) => o.outletId === outlet.id)
          .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());
        const latest = obsList[0] ?? null;
        const estimate = latest
          ? estimateWaitTime(
              latest.studentsAhead,
              latest.avgServiceTimeMinutes,
              latest.activeCounters
            )
          : null;
        const peak = detectPeakPeriods(obsList);
        const org = organizations.find((o) => o.id === outlet.organizationId);
        return { outlet, org, latest, estimate, peak };
      })
      .filter(
        (item) =>
          item.outlet.name.toLowerCase().includes(search.toLowerCase()) ||
          item.outlet.locationLabel.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => {
        if (sortBy === 'name') return a.outlet.name.localeCompare(b.outlet.name);
        const wa = a.estimate?.estimatedWaitMinutes ?? 999;
        const wb = b.estimate?.estimatedWaitMinutes ?? 999;
        return wa - wb;
      });
  }, [publicOutlets, observations, organizations, search, sortBy]);

  const comparisonData = enriched.map((e) => ({
    name: e.outlet.name.split(' ').slice(0, 2).join(' '),
    waitMinutes: e.estimate?.estimatedWaitMinutes ?? 0,
    counters: e.latest?.activeCounters ?? e.outlet.activeCounters,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Campus Canteen Live Directory</h1>
            <ProvenanceBadge kind="calculated" />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Compare participating canteens by latest observed waiting time before leaving class.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter canteens..."
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] focus:border-cyan-400/60 focus:outline-none"
            />
          </div>
          <select
            aria-label="Sort canteens"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'wait' | 'name')}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="wait">Shortest Wait First</option>
            <option value="name">Alphabetical</option>
          </select>
        </div>
      </div>

      {enriched.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No matching participating canteens"
          description="Try clearing your search filter to view all active campus canteens."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {enriched.map(({ outlet, org, latest, estimate, peak }) => (
            <Card key={outlet.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-cyan-400">
                      {org?.name || 'Participating Canteen'}
                    </p>
                    <h2 className="mt-0.5 font-display text-lg font-bold">{outlet.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <MapPin className="h-3 w-3" /> {outlet.locationLabel}
                    </p>
                  </div>
                  <CategoryBadge category={estimate?.category ?? null} />
                </div>

                <div className="my-4 flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <AnimatedWaitRing
                    waitMinutes={estimate?.estimatedWaitMinutes ?? null}
                    category={estimate?.category ?? null}
                    size={112}
                  />
                  <div className="flex-1 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Active counters</span>
                      <span className="font-mono-num font-semibold">
                        {latest?.activeCounters ?? outlet.activeCounters}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Reported queue</span>
                      <span className="font-mono-num font-semibold">
                        {latest ? `${latest.studentsAhead} students` : 'Not reported'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Peak period</span>
                      <span className="font-medium text-amber-400">
                        {peak.peakSession ? peak.peakSession.label.split(' ')[0] : 'Insufficient data'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                  <p>
                    <strong className="text-[var(--text-primary)]">Breaks:</strong>{' '}
                    {outlet.breakSchedule}
                  </p>
                  <p className="flex items-center gap-1 text-[var(--text-muted)]">
                    <Clock className="h-3 w-3" />
                    {latest
                      ? `Updated ${new Date(latest.observedAt).toLocaleString()}`
                      : 'Awaiting first observation'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <Button variant="secondary" size="sm" onClick={() => setQrOutlet(outlet)}>
                  <QrCode className="h-3.5 w-3.5" /> QR View
                </Button>
                <Link to={`/q/${outlet.slug}`}>
                  <Button variant="ghost" size="sm">
                    Public Page <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Comparison Chart */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">
              Canteen Estimated Wait Comparison
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Based strictly on latest entered observations — never simulated physical sensors.
            </p>
          </div>
          <Link to="/app/simulator">
            <Button variant="secondary" size="sm">
              <Sparkles className="h-3.5 w-3.5" /> Try Wait Simulator
            </Button>
          </Link>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} unit="m" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0d1322',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="waitMinutes" name="Est. Wait (min)" fill="#00e5ff" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Modal
        open={Boolean(qrOutlet)}
        onClose={() => setQrOutlet(null)}
        title={qrOutlet?.name || 'Public QR Link'}
        subtitle="Scan with any phone camera to view live wait time"
      >
        {qrOutlet && (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="rounded-2xl bg-white p-4">
              <QRCodeSVG value={`${window.location.origin}/q/${qrOutlet.slug}`} size={168} />
            </div>
            <p className="font-mono-num text-xs text-cyan-400 break-all">
              {`${window.location.origin}/q/${qrOutlet.slug}`}
            </p>
            <Link to={`/q/${qrOutlet.slug}`}>
              <Button size="sm">Open Public Queue Page</Button>
            </Link>
          </div>
        )}
      </Modal>
    </div>
  );
};
