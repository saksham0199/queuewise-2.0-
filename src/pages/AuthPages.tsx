import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_ACCOUNTS } from '../lib/demoData';
import type { UserRole } from '../types/queuewise';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button, Card, InputField } from '../components/ui';

function getRoleHome(role: UserRole): string {
  switch (role) {
    case 'student':
      return '/app/student';
    case 'canteen_manager':
      return '/app/manager';
    case 'franchise_owner':
      return '/app/franchise';
    case 'platform_admin':
      return '/app/admin';
  }
}

export const SignInPage: React.FC = () => {
  const { signInWithCredentials, signInDemo, isDemoMode } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('manager@jain.demo');
  const [password, setPassword] = useState('demo1234');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await signInWithCredentials(email, password);
      if (!res.ok || !res.user) {
        setError(res.error || 'Unable to sign in.');
        return;
      }
      navigate(getRoleHome(res.user.role));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (demoEmail: string) => {
    const res = signInDemo(demoEmail);
    if (res.ok && res.user) {
      navigate(getRoleHome(res.user.role));
    }
  };

  return (
    <div className="min-h-screen qw-grid-bg flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to QueueWise Home
        </Link>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <Card className="lg:col-span-6 p-7">
            <div className="mb-6">
              <BrandLogo size={34} />
              <h1 className="mt-5 font-display text-2xl font-bold">Welcome back</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Sign in to access your role-scoped QueueWise dashboard.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <InputField
                label="Email address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 pr-10 text-sm text-[var(--text-primary)] focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  Remember session
                </label>
                <Link to="/auth/forgot-password" className="text-cyan-400 hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                <Lock className="h-4 w-4" />
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
              Don’t have an account?{' '}
              <Link to="/auth/signup" className="font-semibold text-cyan-400 hover:underline">
                Create account
              </Link>
            </p>
          </Card>

          {/* Classroom Presentation Demo Accounts */}
          <Card className="lg:col-span-6 p-7 border-cyan-500/25">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-400">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Classroom Demo Mode
                </span>
              </div>
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                {isDemoMode ? 'Local Sandbox Active' : 'Demo Shortcuts'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              One-click instant sign-in for live IPS 25ESCS01 presentation & multi-tenant isolation
              testing. Each account uses isolated permissions.
            </p>

            <div className="mt-4 space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.profile.email}
                  onClick={() => handleQuickDemo(acc.profile.email)}
                  className="flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-left transition hover:border-cyan-400/50 hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-3.5 w-3.5 text-cyan-400" />
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {acc.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      {acc.description}
                    </p>
                    <p className="mt-1 font-mono-num text-[10px] text-[var(--text-muted)]">
                      {acc.profile.email} · pw: {acc.passwordHint}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-cyan-400/30 px-2.5 py-1 text-[11px] font-semibold text-cyan-400">
                    Enter
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export const SignUpPage: React.FC = () => {
  const { registerAccount, organizations } = useApp();
  const navigate = useNavigate();

  const [role, setRole] = useState<'student' | 'canteen_manager' | 'franchise_owner'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [organizationName, setOrganizationName] = useState('');
  const [campusName, setCampusName] = useState('');
  const [existingOrgId, setExistingOrgId] = useState(organizations[0]?.id || 'org-jain');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await registerAccount({
        fullName,
        email,
        password,
        role,
        organizationName,
        campusName,
        existingOrgId,
      });
      if (!res.ok || !res.user) {
        setError(res.error || 'Could not create account.');
        return;
      }
      navigate(getRoleHome(res.user.role));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen qw-grid-bg flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to QueueWise Home
        </Link>

        <Card className="p-7">
          <BrandLogo size={34} />
          <h1 className="mt-5 font-display text-2xl font-bold">Create your QueueWise account</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Choose your account type to configure multi-tenant permissions.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                Account Role
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { id: 'student', title: 'A. Student', sub: 'View live wait times' },
                  { id: 'canteen_manager', title: 'B. Manager', sub: 'Record observations' },
                  { id: 'franchise_owner', title: 'C. Franchise', sub: 'Multi-branch owner' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setRole(opt.id as typeof role)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      role === opt.id
                        ? 'border-cyan-400 bg-cyan-500/12'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[var(--text-primary)]">{opt.title}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/8 p-3 text-[11px] text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>D. Platform Administrator</strong> accounts cannot be granted through public
                self-registration. They are provisioned via protected server-side administrative
                migrations only.
              </span>
            </div>

            <InputField
              label="Full name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Sai Varshitha"
            />
            <InputField
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@jainuniversity.ac.in"
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Password (min. 6 characters)
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 pr-10 text-sm text-[var(--text-primary)] focus:border-cyan-400/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {role === 'franchise_owner' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <InputField
                  label="Franchise / Organization Name"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g., Campus Kitchens Ltd."
                />
                <InputField
                  label="Campus / Location"
                  required
                  value={campusName}
                  onChange={(e) => setCampusName(e.target.value)}
                  placeholder="e.g., Jain FET Campus"
                />
              </div>
            )}

            {role === 'canteen_manager' && (
              <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Assigned Franchise Organization
                </span>
                <select
                  value={existingOrgId}
                  onChange={(e) => setExistingOrgId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                >
                  {organizations
                    .filter((o) => o.status === 'approved')
                    .map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                </select>
              </label>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? 'Provisioning Account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
            Already registered?{' '}
            <Link to="/auth/signin" className="font-semibold text-cyan-400 hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen qw-grid-bg flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Card className="p-7">
          <BrandLogo size={32} />
          <h1 className="mt-5 font-display text-2xl font-bold">Recover Password</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Enter your account email to receive a password reset link.
          </p>

          {sent ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-300">
                If <strong>{email}</strong> is registered, a recovery link has been queued. In
                classroom demo mode, you can proceed directly to the Reset Password form.
              </div>
              <Link to="/auth/reset-password">
                <Button className="w-full">Continue to Reset Password</Button>
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="mt-5 space-y-4"
            >
              <InputField
                label="Account Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@jain.demo"
              />
              <Button type="submit" className="w-full">
                <KeyRound className="h-4 w-4" /> Send Reset Link
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs">
            <Link to="/auth/signin" className="text-cyan-400 hover:underline">
              Return to Sign In
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setDone(true);
  };

  return (
    <div className="min-h-screen qw-grid-bg flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Card className="p-7">
          <BrandLogo size={32} />
          <h1 className="mt-5 font-display text-2xl font-bold">Reset Password</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Set a new password for your QueueWise account.
          </p>

          {done ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-300">
                Password updated successfully. You may now sign in with your credentials.
              </div>
              <Link to="/auth/signin">
                <Button className="w-full">Go to Sign In</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {error}
                </div>
              )}
              <InputField
                label="New Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <InputField
                label="Confirm New Password"
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
              <Button type="submit" className="w-full">
                Update Password
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
