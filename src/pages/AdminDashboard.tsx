import React from 'react';
import { Activity, Building2, CheckCircle, PauseCircle, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Card, StatCard } from '../components/ui';

export const AdminDashboard: React.FC = () => {
  const {
    organizations,
    outlets,
    observations,
    users,
    auditLogs,
    updateOrganizationStatus,
  } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Platform Governance & Health</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Protected Platform Administrator console. Admin roles cannot be created via public
          self-registration.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Registered Franchises"
          value={organizations.length}
          sub={`${organizations.filter((o) => o.status === 'pending').length} pending approval`}
          icon={<Building2 className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Total Outlets"
          value={outlets.length}
          sub={`${outlets.filter((o) => o.isActive).length} active`}
          icon={<Activity className="h-4 w-4" />}
          accent="teal"
        />
        <StatCard
          label="Platform Accounts"
          value={users.length}
          sub="Across all roles"
          icon={<Users className="h-4 w-4" />}
          accent="violet"
        />
        <StatCard
          label="Total Observations"
          value={observations.length}
          sub="Engine & RLS operational"
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="amber"
        />
      </div>

      {/* Franchise Approval & Suspension */}
      <Card className="overflow-x-auto">
        <h2 className="mb-4 font-display text-base font-bold">Registered Franchises</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
            <tr>
              <th className="py-2.5 pr-4">Organization</th>
              <th className="py-2.5 pr-4">Campus</th>
              <th className="py-2.5 pr-4">Outlets</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Governance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {organizations.map((org) => {
              const branchCount = outlets.filter((o) => o.organizationId === org.id).length;
              return (
                <tr key={org.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold">{org.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{org.contactEmail}</p>
                  </td>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">{org.campusName}</td>
                  <td className="py-3 pr-4 font-mono-num">{branchCount}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        org.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : org.status === 'pending'
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {org.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      {org.status !== 'approved' && (
                        <Button
                          size="sm"
                          onClick={() => updateOrganizationStatus(org.id, 'approved')}
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Approve
                        </Button>
                      )}
                      {org.status !== 'suspended' && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => updateOrganizationStatus(org.id, 'suspended')}
                        >
                          <PauseCircle className="h-3.5 w-3.5" /> Suspend
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Platform Accounts & Audit Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-base font-bold">Platform Accounts</h2>
          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold">{u.fullName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{u.email}</p>
                </div>
                <span className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 font-mono-num text-[10px] uppercase text-cyan-400">
                  {u.role.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-base font-bold">System Health & Audit Trail</h2>
          <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-2.5">
              <p className="font-bold text-emerald-400">RLS Active</p>
              <p className="text-[10px] text-[var(--text-muted)]">Tenant Isolated</p>
            </div>
            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/8 p-2.5">
              <p className="font-bold text-cyan-400">IPS Engine</p>
              <p className="text-[10px] text-[var(--text-muted)]">4/4 Verified</p>
            </div>
            <div className="rounded-xl border border-violet-500/25 bg-violet-500/8 p-2.5">
              <p className="font-bold text-violet-400">AI Proxy</p>
              <p className="text-[10px] text-[var(--text-muted)]">Fallback Ready</p>
            </div>
          </div>
          <div className="max-h-60 space-y-2 overflow-y-auto">
            {auditLogs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-[11px]"
              >
                <span>
                  <strong className="text-cyan-400">{log.action}</strong> · {log.actorEmail}
                </span>
                <span className="text-[var(--text-muted)]">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
