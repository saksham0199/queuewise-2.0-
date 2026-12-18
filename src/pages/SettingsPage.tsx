import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, HelpCircle, RefreshCw, Sliders, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Card, InputField } from '../components/ui';

type Tab = 'account' | 'organization' | 'preferences' | 'support';

export const SettingsPage: React.FC = () => {
  const [params] = useSearchParams();
  const initialTab = (params.get('tab') as Tab) || 'account';
  const [tab, setTab] = useState<Tab>(initialTab);

  const {
    currentUser,
    organizations,
    authorizedOutlets,
    theme,
    setTheme,
    updateProfile,
    resetDemoData,
    signOut,
  } = useApp();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [savedMsg, setSavedMsg] = useState('');
  const org = organizations.find((o) => o.id === currentUser?.organizationId);

  const saveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ fullName });
    setSavedMsg('Profile updated.');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Settings & Workspace</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Manage your profile, organization details, theme, and documentation.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'account', label: 'Account', icon: <User className="h-3.5 w-3.5" /> },
          { id: 'organization', label: 'Organization', icon: <Building2 className="h-3.5 w-3.5" /> },
          { id: 'preferences', label: 'Preferences', icon: <Sliders className="h-3.5 w-3.5" /> },
          { id: 'support', label: 'Support', icon: <HelpCircle className="h-3.5 w-3.5" /> },
        ].map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTab(t.id as Tab)}
          >
            {t.icon} {t.label}
          </Button>
        ))}
      </div>

      {tab === 'account' && (
        <Card className="max-w-xl space-y-4">
          <h2 className="font-display text-lg font-bold">Account Information</h2>
          {savedMsg && <p className="text-xs text-emerald-400">{savedMsg}</p>}
          <form onSubmit={saveAccount} className="space-y-4">
            <InputField
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <InputField label="Email" value={currentUser?.email || ''} disabled />
            <InputField
              label="Role"
              value={currentUser?.role.replace('_', ' ').toUpperCase() || ''}
              disabled
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Save Profile</Button>
              <Button type="button" variant="danger" onClick={() => void signOut()}>
                Sign Out
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'organization' && (
        <Card className="max-w-2xl space-y-4 text-xs">
          <h2 className="font-display text-lg font-bold">Organization & Branches</h2>
          {org ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-1">
                <p className="text-sm font-bold">{org.name}</p>
                <p className="text-[var(--text-secondary)]">{org.campusName}</p>
                <p className="text-cyan-400 uppercase font-mono-num">Status: {org.status}</p>
              </div>
              <div className="space-y-2">
                <p className="font-semibold">Authorized Outlets ({authorizedOutlets.length})</p>
                {authorizedOutlets.map((ot) => (
                  <div
                    key={ot.id}
                    className="flex justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                  >
                    <span>{ot.name}</span>
                    <span className="font-mono-num text-[var(--text-muted)]">
                      {ot.activeCounters} counters
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-[var(--text-secondary)]">
              Student and Platform Admin accounts are not bound to a single franchise organization.
            </p>
          )}
        </Card>
      )}

      {tab === 'preferences' && (
        <Card className="max-w-xl space-y-5 text-xs">
          <h2 className="font-display text-lg font-bold">Interface Preferences</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm">Color Theme</p>
              <p className="text-[var(--text-muted)]">Switch between Midnight Dark and Light UI</p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={theme === 'dark' ? 'primary' : 'secondary'}
                onClick={() => setTheme('dark')}
              >
                Dark
              </Button>
              <Button
                size="sm"
                variant={theme === 'light' ? 'primary' : 'secondary'}
                onClick={() => setTheme('light')}
              >
                Light
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <div>
              <p className="font-semibold text-sm">Reset Classroom Demo Dataset</p>
              <p className="text-[var(--text-muted)]">
                Restore original Jain University demonstration observations & outlets
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={resetDemoData}>
              <RefreshCw className="h-3.5 w-3.5" /> Reset Demo
            </Button>
          </div>
        </Card>
      )}

      {tab === 'support' && (
        <Card className="max-w-2xl space-y-3 text-xs leading-relaxed">
          <h2 className="font-display text-lg font-bold">About QUEUEWISE 2.0</h2>
          <p className="text-[var(--text-secondary)]">
            Built for <strong>Jain (Deemed-to-be University)</strong> — Course{' '}
            <strong>Introduction to Problem Solving (25ESCS01)</strong> by{' '}
            <strong>Sai Varshitha (26BTRGA083)</strong>,{' '}
            <strong>Saksham (26BTRGA084)</strong>, and{' '}
            <strong>Sachin (26BTRGA082)</strong>.
          </p>
          <p className="text-[var(--text-muted)]">
            Support contact placeholder: queuewise-support@jainuniversity.demo
          </p>
        </Card>
      )}
    </div>
  );
};
