import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  Clock,
  Download,
  Edit3,
  Flame,
  Plus,
  Power,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectPeakPeriods, estimateWaitTime } from '../lib/queueEngine';
import type { Outlet } from '../types/queuewise';
import {
  Button,
  Card,
  CategoryBadge,
  InputField,
  Modal,
  ProvenanceBadge,
  StatCard,
} from '../components/ui';

export const FranchiseDashboard: React.FC = () => {
  const {
    currentUser,
    organizations,
    authorizedOutlets,
    authorizedObservations,
    activeOutlet,
    setActiveOutletId,
    createOutlet,
    updateOutlet,
    users,
    updateUserRoleInOrg,
  } = useApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [editOutlet, setEditOutlet] = useState<Outlet | null>(null);
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newCounters, setNewCounters] = useState(2);
  const [newServiceTime, setNewServiceTime] = useState(1.8);
  const [newSchedule, setNewSchedule] = useState('10:30–10:45 AM · 1:00–1:45 PM');
  const [formErr, setFormErr] = useState('');

  const org = organizations.find((o) => o.id === currentUser?.organizationId);
  const orgStaff = users.filter(
    (u) => u.organizationId === currentUser?.organizationId && u.role !== 'platform_admin'
  );

  const outletStats = useMemo(() => {
    return authorizedOutlets.map((outlet) => {
      const obs = authorizedObservations.filter((o) => o.outletId === outlet.id);
      const waits = obs.map(
        (o) =>
          estimateWaitTime(o.studentsAhead, o.avgServiceTimeMinutes, o.activeCounters)
            .estimatedWaitMinutes ?? 0
      );
      const avgWait = waits.length
        ? Math.round((waits.reduce((a, b) => a + b, 0) / waits.length) * 100) / 100
        : 0;
      const avgService = obs.length
        ? Math.round((obs.reduce((a, o) => a + o.avgServiceTimeMinutes, 0) / obs.length) * 100) /
          100
        : outlet.defaultServiceTime;
      const latest = [...obs].sort(
        (a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime()
      )[0];
      const latestCat = latest
        ? estimateWaitTime(latest.studentsAhead, latest.avgServiceTimeMinutes, latest.activeCounters)
            .category
        : null;
      return {
        outlet,
        observationCount: obs.length,
        avgWait,
        avgService,
        latestCat,
      };
    });
  }, [authorizedOutlets, authorizedObservations]);

  const totalObservations = authorizedObservations.length;
  const globalAvgWait = outletStats.length
    ? Math.round(
        (outletStats.reduce((a, b) => a + b.avgWait, 0) / outletStats.length) * 100
      ) / 100
    : 0;
  const globalAvgService = outletStats.length
    ? Math.round(
        (outletStats.reduce((a, b) => a + b.avgService, 0) / outletStats.length) * 100
      ) / 100
    : 0;
  const highestCongestion = [...outletStats].sort((a, b) => b.avgWait - a.avgWait)[0];
  const peakInfo = detectPeakPeriods(authorizedObservations);

  const handleCreateOutlet = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    const res = createOutlet({
      name: newName,
      locationLabel: newLocation,
      activeCounters: newCounters,
      defaultServiceTime: newServiceTime,
      breakSchedule: newSchedule,
    });
    if (!res.ok) {
      setFormErr(res.error || 'Could not create outlet.');
      return;
    }
    setCreateOpen(false);
    setNewName('');
    setNewLocation('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOutlet) return;
    updateOutlet(editOutlet.id, {
      name: editOutlet.name,
      locationLabel: editOutlet.locationLabel,
      activeCounters: editOutlet.activeCounters,
      defaultServiceTime: editOutlet.defaultServiceTime,
      breakSchedule: editOutlet.breakSchedule,
      assignedManagerId: editOutlet.assignedManagerId,
    });
    setEditOutlet(null);
  };

  const exportCsv = () => {
    const header = 'Outlet,Location,Active Counters,Observations,Avg Wait (min),Avg Service (min),Active\n';
    const rows = outletStats
      .map(
        (s) =>
          `"${s.outlet.name}","${s.outlet.locationLabel}",${s.outlet.activeCounters},${s.observationCount},${s.avgWait},${s.avgService},${s.outlet.isActive}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${org?.slug || 'franchise'}-branch-summary.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold">{org?.name || 'Franchise Hub'}</h1>
            <ProvenanceBadge kind="observed" />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {org?.campusName} · Organization-isolated multi-branch intelligence
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export Branch CSV
          </Button>
          <Link to="/app/reports">
            <Button variant="secondary" size="sm">
              Full PDF Report
            </Button>
          </Link>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Branch
          </Button>
        </div>
      </div>

      {/* 6 Enterprise KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Registered Outlets"
          value={authorizedOutlets.length}
          sub={`${authorizedOutlets.filter((o) => o.isActive).length} active`}
          icon={<Building2 className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Total Observations"
          value={totalObservations}
          sub="Across authorized branches"
          icon={<Users className="h-4 w-4" />}
          accent="violet"
        />
        <StatCard
          label="Avg Estimated Wait"
          value={`${globalAvgWait}m`}
          sub="Mean across outlets"
          icon={<Clock className="h-4 w-4" />}
          accent="teal"
        />
        <StatCard
          label="Highest Congestion"
          value={highestCongestion ? `${highestCongestion.avgWait}m` : '—'}
          sub={highestCongestion?.outlet.name || 'No data'}
          icon={<Flame className="h-4 w-4" />}
          accent="rose"
        />
        <StatCard
          label="Avg Service Time"
          value={`${globalAvgService}m`}
          sub="Minutes per order"
          icon={<TrendingUp className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard
          label="Peak-Demand Period"
          value={peakInfo.peakSession ? peakInfo.peakSession.session.toUpperCase() : '—'}
          sub={peakInfo.peakSession ? `${peakInfo.peakSession.avgWaitMinutes}m avg` : 'Need more data'}
          icon={<Flame className="h-4 w-4" />}
          accent="cyan"
        />
      </div>

      {/* Branch Comparison Chart */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">Branch Performance Comparison</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Compare average estimated waiting time and observation volume per outlet.
            </p>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Active Branch: <strong className="text-cyan-400">{activeOutlet?.name}</strong>
          </span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={outletStats.map((s) => ({
                name: s.outlet.name,
                avgWait: s.avgWait,
                observations: s.observationCount,
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0d1322',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="avgWait" name="Avg Wait (min)" fill="#00e5ff" radius={[8, 8, 0, 0]} />
              <Bar dataKey="observations" name="Observations" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Outlet Management Table */}
      <Card className="overflow-x-auto">
        <h2 className="mb-4 font-display text-base font-bold">Managed Canteen Outlets</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
            <tr>
              <th className="py-2.5 pr-4">Branch</th>
              <th className="py-2.5 pr-4">Counters</th>
              <th className="py-2.5 pr-4">Avg Wait</th>
              <th className="py-2.5 pr-4">Latest Status</th>
              <th className="py-2.5 pr-4">State</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {outletStats.map(({ outlet, avgWait, latestCat }) => (
              <tr key={outlet.id} className="hover:bg-[var(--bg-elevated)]/40">
                <td className="py-3 pr-4">
                  <p className="font-semibold text-[var(--text-primary)]">{outlet.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{outlet.locationLabel}</p>
                </td>
                <td className="py-3 pr-4 font-mono-num">{outlet.activeCounters}</td>
                <td className="py-3 pr-4 font-mono-num font-bold text-cyan-400">{avgWait} min</td>
                <td className="py-3 pr-4">
                  <CategoryBadge category={latestCat} />
                </td>
                <td className="py-3 pr-4">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      outlet.isActive
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {outlet.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      variant={activeOutlet?.id === outlet.id ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setActiveOutletId(outlet.id)}
                    >
                      {activeOutlet?.id === outlet.id ? 'Selected' : 'Switch'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditOutlet({ ...outlet })}
                      title="Edit branch & manager"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateOutlet(outlet.id, { isActive: !outlet.isActive })}
                      title={outlet.isActive ? 'Disable branch' : 'Enable branch'}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Staff Accounts & Permissions */}
      <Card>
        <h2 className="mb-3 font-display text-base font-bold">
          Organization Staff & Branch Permissions
        </h2>
        <div className="space-y-2.5">
          {orgStaff.map((staff) => (
            <div
              key={staff.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs"
            >
              <div>
                <p className="font-semibold">{staff.fullName}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{staff.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Assign role for ${staff.fullName}`}
                  value={staff.role}
                  onChange={(e) =>
                    updateUserRoleInOrg(
                      staff.id,
                      e.target.value as 'canteen_manager' | 'franchise_owner'
                    )
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                >
                  <option value="canteen_manager">Canteen Manager</option>
                  <option value="franchise_owner">Franchise Owner</option>
                </select>
                <select
                  aria-label={`Assign branch for ${staff.fullName}`}
                  value={staff.assignedOutletId || ''}
                  onChange={(e) =>
                    updateUserRoleInOrg(
                      staff.id,
                      staff.role as 'canteen_manager' | 'franchise_owner',
                      e.target.value
                    )
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                >
                  {authorizedOutlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Create Outlet Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Canteen Branch"
        subtitle={`Create an isolated branch inside ${org?.name || 'your franchise'}`}
      >
        <form onSubmit={handleCreateOutlet} className="space-y-4">
          {formErr && <p className="text-xs text-rose-400">{formErr}</p>}
          <InputField
            label="Branch Name"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g., Library Espresso Bar"
          />
          <InputField
            label="Location Label"
            required
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            placeholder="e.g., Central Library Ground Wing"
          />
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Active Counters"
              type="number"
              min={1}
              value={newCounters}
              onChange={(e) => setNewCounters(Number(e.target.value))}
            />
            <InputField
              label="Default Service Time (min)"
              type="number"
              step="0.1"
              min={0.1}
              value={newServiceTime}
              onChange={(e) => setNewServiceTime(Number(e.target.value))}
            />
          </div>
          <InputField
            label="Break Schedule"
            value={newSchedule}
            onChange={(e) => setNewSchedule(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Branch</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Outlet Modal */}
      <Modal
        open={Boolean(editOutlet)}
        onClose={() => setEditOutlet(null)}
        title="Edit Branch Configuration"
      >
        {editOutlet && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <InputField
              label="Branch Name"
              required
              value={editOutlet.name}
              onChange={(e) => setEditOutlet({ ...editOutlet, name: e.target.value })}
            />
            <InputField
              label="Location"
              required
              value={editOutlet.locationLabel}
              onChange={(e) => setEditOutlet({ ...editOutlet, locationLabel: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Active Counters"
                type="number"
                min={1}
                value={editOutlet.activeCounters}
                onChange={(e) =>
                  setEditOutlet({ ...editOutlet, activeCounters: Number(e.target.value) })
                }
              />
              <InputField
                label="Default Service Time"
                type="number"
                step="0.1"
                min={0.1}
                value={editOutlet.defaultServiceTime}
                onChange={(e) =>
                  setEditOutlet({ ...editOutlet, defaultServiceTime: Number(e.target.value) })
                }
              />
            </div>
            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Assigned Manager
              </span>
              <select
                value={editOutlet.assignedManagerId || ''}
                onChange={(e) =>
                  setEditOutlet({ ...editOutlet, assignedManagerId: e.target.value })
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
              >
                <option value="">Unassigned</option>
                {orgStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.role})
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditOutlet(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
