import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Clock, Info, MapPin, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { estimateWaitTime } from '../lib/queueEngine';
import { AnimatedWaitRing } from '../components/ui/AnimatedWaitRing';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button, Card, CategoryBadge, ProvenanceBadge } from '../components/ui';

export const PublicQueuePage: React.FC = () => {
  const { outletSlug } = useParams<{ outletSlug: string }>();
  const { publicOutlets, observations, organizations } = useApp();

  const outlet =
    publicOutlets.find((o) => o.slug === outletSlug) || publicOutlets[0] || null;

  if (!outlet) {
    return (
      <div className="min-h-screen qw-grid-bg flex items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <h1 className="font-display text-xl font-bold">Canteen Queue Not Found</h1>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            This QR link may refer to an inactive or unlisted outlet.
          </p>
          <Link to="/" className="mt-4 inline-block">
            <Button>Return Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const org = organizations.find((o) => o.id === outlet.organizationId);
  const outletObs = observations
    .filter((o) => o.outletId === outlet.id)
    .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());
  const latest = outletObs[0];

  const estimate = latest
    ? estimateWaitTime(latest.studentsAhead, latest.avgServiceTimeMinutes, latest.activeCounters)
    : null;

  const publicUrl = `${window.location.origin}/q/${outlet.slug}`;

  return (
    <div className="min-h-screen qw-grid-bg px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-cyan-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> QueueWise Home
          </Link>
          <BrandLogo size={28} showWordmark={false} />
        </div>

        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                {org?.name || 'Participating Campus Canteen'}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold">{outlet.name}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5 text-teal-400" />
                {outlet.locationLabel}
              </p>
            </div>
            <ProvenanceBadge kind={latest?.isDemo ? 'demo' : 'calculated'} />
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-12 items-center">
            <div className="sm:col-span-5 flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
              <AnimatedWaitRing
                waitMinutes={estimate?.estimatedWaitMinutes ?? null}
                category={estimate?.category ?? null}
                size={156}
              />
              <div className="mt-3">
                <CategoryBadge category={estimate?.category ?? null} />
              </div>
            </div>

            <div className="sm:col-span-7 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <span className="text-[var(--text-muted)]">Reported Queue Size</span>
                  <p className="mt-1 flex items-center gap-1.5 font-mono-num text-lg font-bold">
                    <Users className="h-4 w-4 text-cyan-400" />
                    {latest ? `${latest.studentsAhead} ahead` : 'Not reported'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <span className="text-[var(--text-muted)]">Active Counters</span>
                  <p className="mt-1 font-mono-num text-lg font-bold text-teal-400">
                    {latest ? latest.activeCounters : outlet.activeCounters}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <p className="text-[var(--text-muted)]">Break Schedule</p>
                <p className="mt-1 font-medium text-[var(--text-primary)]">
                  {outlet.breakSchedule}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <p className="text-[var(--text-muted)]">Calculation & Last Updated</p>
                <p className="mt-1 font-mono-num text-cyan-300">
                  {estimate ? estimate.formulaText : 'Awaiting operator observation'}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <Clock className="h-3 w-3" />
                  {latest
                    ? `Last observed: ${new Date(latest.observedAt).toLocaleString()}`
                    : 'No observation timestamp yet'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3.5 text-xs text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 text-cyan-400 mt-0.5" />
            <span>
              Transparency notice: QueueWise displays waiting-time estimates derived solely from
              operator-entered observations and the IPS calculation formula. It does not track
              physical queues via cameras or sensors.
            </span>
          </div>
        </Card>

        <Card className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-display text-base font-bold">Canteen Entrance QR Code</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Print and display at {outlet.name} so students can check estimated wait times before
              joining the line.
            </p>
            <p className="mt-2 font-mono-num text-[11px] text-cyan-400 break-all">{publicUrl}</p>
          </div>
          <div className="rounded-2xl bg-white p-3 shrink-0">
            <QRCodeSVG value={publicUrl} size={112} />
          </div>
        </Card>
      </div>
    </div>
  );
};
