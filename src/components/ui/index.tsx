import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { QueueCategory } from '../../types/queuewise';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...props }) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:opacity-45 disabled:pointer-events-none cursor-pointer';
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  }[size];
  const variants = {
    primary:
      'bg-gradient-to-r from-cyan-400 via-teal-400 to-cyan-500 text-slate-950 font-semibold shadow-[0_0_24px_rgba(0,229,255,0.22)] hover:brightness-110 active:scale-[0.99]',
    secondary:
      'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-cyan-400/50 hover:bg-[var(--bg-surface)]',
    ghost:
      'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]',
    danger:
      'bg-rose-500/15 text-rose-400 border border-rose-500/35 hover:bg-rose-500/25',
  }[variant];

  return (
    <button className={`${base} ${sizes} ${variants} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}> = ({ children, className = '', hover = false, onClick }) => (
  <div
    onClick={onClick}
    className={`qw-card rounded-2xl p-5 ${
      hover
        ? 'transition-all duration-200 hover:border-cyan-400/40 hover:-translate-y-0.5 cursor-pointer'
        : ''
    } ${className}`}
  >
    {children}
  </div>
);

export const CategoryBadge: React.FC<{ category: QueueCategory | null }> = ({ category }) => {
  if (!category) {
    return (
      <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
        NO DATA
      </span>
    );
  }
  const map: Record<QueueCategory, string> = {
    LOW: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400',
    MODERATE: 'border-amber-500/35 bg-amber-500/12 text-amber-400',
    HIGH: 'border-rose-500/35 bg-rose-500/12 text-rose-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-num text-[11px] font-semibold ${map[category]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {category}
    </span>
  );
};

export const ProvenanceBadge: React.FC<{
  kind: 'observed' | 'calculated' | 'simulated' | 'forecast' | 'demo' | 'fallback';
}> = ({ kind }) => {
  const styles: Record<string, { label: string; cls: string }> = {
    observed: {
      label: 'Observed Data',
      cls: 'border-teal-500/35 bg-teal-500/10 text-teal-400',
    },
    calculated: {
      label: 'Calculated Estimate',
      cls: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-400',
    },
    simulated: {
      label: 'Simulated Scenario',
      cls: 'border-violet-500/35 bg-violet-500/12 text-violet-300',
    },
    forecast: {
      label: 'Experimental Forecast',
      cls: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
    },
    demo: {
      label: 'Demonstration Data',
      cls: 'border-slate-500/35 bg-slate-500/15 text-slate-300',
    },
    fallback: {
      label: 'Rule-based insights — AI provider unavailable',
      cls: 'border-amber-500/40 bg-amber-500/12 text-amber-300',
    },
  };
  const cfg = styles[kind];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
};

export const InputField: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }
> = ({ label, hint, error, className = '', ...props }) => (
  <label className="block space-y-1.5">
    {label && (
      <span className="block text-xs font-medium text-[var(--text-secondary)]">{label}</span>
    )}
    <input
      className={`w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 ${className}`}
      {...props}
    />
    {hint && !error && <span className="block text-[11px] text-[var(--text-muted)]">{hint}</span>}
    {error && <span className="block text-[11px] text-rose-400">{error}</span>}
  </label>
);

export const SelectField: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }
> = ({ label, className = '', children, ...props }) => (
  <label className="block space-y-1.5">
    {label && (
      <span className="block text-xs font-medium text-[var(--text-secondary)]">{label}</span>
    )}
    <select
      className={`w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 ${className}`}
      {...props}
    >
      {children}
    </select>
  </label>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className={`relative z-10 w-full ${maxWidth} qw-card rounded-2xl p-6 max-h-[90vh] overflow-y-auto`}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-cyan-400">
      {icon}
    </div>
    <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">{title}</h4>
    <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
      {description}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = 'h-24' }) => (
  <div
    className={`animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 ${className}`}
  />
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent?: 'cyan' | 'teal' | 'violet' | 'amber' | 'rose';
}> = ({ label, value, sub, icon, accent = 'cyan' }) => {
  const colors = {
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    teal: 'text-teal-400 bg-teal-500/10 border-teal-500/25',
    violet: 'text-violet-400 bg-violet-500/10 border-violet-500/25',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
  }[accent];

  return (
    <Card className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-[var(--text-secondary)]">{label}</p>
        <p className="mt-1.5 font-mono-num text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {value}
        </p>
        {sub && <p className="mt-1 text-[11px] text-[var(--text-muted)]">{sub}</p>}
      </div>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${colors}`}>
        {icon}
      </div>
    </Card>
  );
};
