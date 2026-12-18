import React from 'react';
import { Bell, CheckCheck, Info, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Card, EmptyState } from '../components/ui';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    currentUser,
    markNotificationRead,
    markAllNotificationsRead,
    updateProfile,
  } = useApp();

  const scoped = notifications.filter(
    (n) =>
      !n.organizationId ||
      currentUser?.role === 'platform_admin' ||
      n.organizationId === currentUser?.organizationId
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Notifications & Alerts</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Event-driven queue alerts generated from real recorded observations and system actions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={currentUser?.notificationsEnabled ?? true}
              onChange={(e) => updateProfile({ notificationsEnabled: e.target.checked })}
              className="accent-cyan-400"
            />
            Alerts Enabled
          </label>
          <Button variant="secondary" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        </div>
      </div>

      {scoped.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="All caught up"
          description="No alerts have been triggered for your organization yet."
        />
      ) : (
        <div className="space-y-3">
          {scoped.map((n) => (
            <Card
              key={n.id}
              className={`flex items-start justify-between gap-4 ${
                !n.isRead ? 'border-cyan-400/40' : 'opacity-80'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    n.severity === 'critical'
                      ? 'bg-rose-500/15 text-rose-400'
                      : n.severity === 'warning'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-cyan-500/15 text-cyan-400'
                  }`}
                >
                  {n.severity === 'critical' ? (
                    <ShieldAlert className="h-4 w-4" />
                  ) : (
                    <Info className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{n.title}</p>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-cyan-400" aria-label="Unread" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.message}</p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              {!n.isRead && (
                <Button variant="ghost" size="sm" onClick={() => markNotificationRead(n.id)}>
                  Mark read
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
