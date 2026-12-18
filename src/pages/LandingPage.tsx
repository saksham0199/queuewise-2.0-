import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  GraduationCap,
  Layers,
  Moon,
  Play,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { estimateWaitTime } from '../lib/queueEngine';
import { AnimatedWaitRing } from '../components/ui/AnimatedWaitRing';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button, Card, CategoryBadge, Modal, ProvenanceBadge } from '../components/ui';

const FAQ_ITEMS = [
  {
    q: 'Does QueueWise use physical cameras or automated queue sensors?',
    a: 'No. QueueWise strictly respects physical transparency—it estimates waiting times using queue observations recorded by canteen staff or observers and the IPS 25ESCS01 estimation formula.',
  },
  {
    q: 'How is waiting time calculated?',
    a: 'Using Approach A: Estimated Wait = (Students Ahead × Average Service Time) ÷ Active Counters. Categories are LOW (0–3 min), MODERATE (>3–7 min), and HIGH (>7 min).',
  },
  {
    q: 'Can multiple franchises use the platform with isolated data?',
    a: 'Yes. Every organization and branch is isolated using organization-scoped memberships and PostgreSQL Row Level Security (RLS). One franchise can never view another franchise’s private observations or AI analytics.',
  },
  {
    q: 'What happens if the external AI provider is offline or not configured?',
    a: 'QueueWise Intelligence automatically activates its deterministic Rule-Based Insights engine using real mathematical Approach A & B formulas and clearly labels the output as "Rule-based insights — AI provider unavailable."',
  },
];

export const LandingPage: React.FC = () => {
  const { publicOutlets, observations, theme, toggleTheme, currentUser } = useApp();
  const [demoModal, setDemoModal] = useState(false);
  const [previewAhead, setPreviewAhead] = useState(6);
  const [previewCounters, setPreviewCounters] = useState(2);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const previewEstimate = estimateWaitTime(previewAhead, 1.8, previewCounters);

  const dashboardRoute = currentUser
    ? currentUser.role === 'student'
      ? '/app/student'
      : currentUser.role === 'franchise_owner'
        ? '/app/franchise'
        : currentUser.role === 'platform_admin'
          ? '/app/admin'
          : '/app/manager'
    : '/auth/signin';

  return (
    <div className="min-h-screen qw-grid-bg text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo size={34} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
            <a href="#how-it-works" className="hover:text-cyan-400 transition">
              How It Works
            </a>
            <a href="#ai-intelligence" className="hover:text-cyan-400 transition">
              QueueWise AI
            </a>
            <a href="#multi-canteen" className="hover:text-cyan-400 transition">
              Multi-Canteen
            </a>
            <a href="#features" className="hover:text-cyan-400 transition">
              Features
            </a>
            <a href="#faq" className="hover:text-cyan-400 transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:border-cyan-400/40 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/auth/signin" className="hidden sm:inline-block">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to={currentUser ? dashboardRoute : '/auth/signup'}>
              <Button size="sm">
                {currentUser ? 'Open Dashboard' : 'Get Started'}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden px-4 pt-14 pb-20 sm:px-6 lg:pt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Jain University · IPS 25ESCS01 · Multi-Tenant SaaS 2.0</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Long Waits. Short Breaks.{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-violet-400 bg-clip-text text-transparent">
                Smarter Queues.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Transform canteen congestion into intelligent, data-driven queue management. Estimate
              waiting times, analyze demand pressure, and equip operators with AI-backed decision
              support.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={dashboardRoute}>
                <Button size="lg">
                  Explore Platform
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/auth/signup">
                <Button variant="secondary" size="lg">
                  Get Started
                </Button>
              </Link>
              <button
                onClick={() => setDemoModal(true)}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:text-cyan-400 transition cursor-pointer"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400/35 bg-cyan-500/10 text-cyan-400">
                  <Play className="h-3.5 w-3.5 fill-current" />
                </span>
                Watch Demo
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-400" /> Role-Based Multi-Tenancy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" /> IPS Approach A & B
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-400" /> Classroom Demo Ready
              </span>
            </div>
          </motion.div>

          {/* Animated Interactive Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[0_24px_80px_-20px_rgba(0,229,255,0.22)]">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 font-mono-num text-[11px] text-[var(--text-muted)]">
                    live-estimator.queuewise.app
                  </span>
                </div>
                <ProvenanceBadge kind="simulated" />
              </div>

              <div className="grid gap-5 sm:grid-cols-12 items-center">
                <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <AnimatedWaitRing
                    waitMinutes={previewEstimate.estimatedWaitMinutes}
                    category={previewEstimate.category}
                    size={148}
                  />
                  <div className="mt-3">
                    <CategoryBadge category={previewEstimate.category} />
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[var(--text-secondary)]">Students Ahead</span>
                      <span className="font-mono-num font-bold text-cyan-400">{previewAhead}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={18}
                      value={previewAhead}
                      onChange={(e) => setPreviewAhead(Number(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[var(--text-secondary)]">Active Counters</span>
                      <span className="font-mono-num font-bold text-teal-400">
                        {previewCounters}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={4}
                      value={previewCounters}
                      onChange={(e) => setPreviewCounters(Number(e.target.value))}
                      className="w-full accent-teal-400 cursor-pointer"
                    />
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      IPS Formula Output (1.8 min/order)
                    </p>
                    <p className="mt-1 font-mono-num text-xs text-cyan-300">
                      {previewEstimate.formulaText}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. PLATFORM STATISTICS */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 py-10 px-4 sm:px-6">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 md:grid-cols-4">
          {[
            { label: 'Active Campus Outlets', value: `${publicOutlets.length}`, sub: 'Publicly trackable queues' },
            { label: 'Demo Field Observations', value: `${observations.length}`, sub: 'Multi-break dataset' },
            { label: 'Core IPS Test Suite', value: '4 / 4 Pass', sub: 'Normal · Boundary · Edge' },
            { label: 'Role Dashboards', value: '4 Roles', sub: 'Student to Platform Admin' },
          ].map((stat) => (
            <div key={stat.label} className="text-center sm:text-left">
              <p className="font-mono-num text-2xl font-bold text-cyan-400 sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{stat.label}</p>
              <p className="text-xs text-[var(--text-muted)]">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. HOW QUEUEWISE WORKS */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            How QueueWise Works
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold">
            From manual observation to transparent student wait guidance
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Record Break Observations',
              desc: 'Canteen managers or observers log students ahead, ordering & payment time, active counters, and completed orders.',
              icon: <Clock className="h-5 w-5 text-cyan-400" />,
            },
            {
              step: '02',
              title: 'Compute IPS Wait & Capacity',
              desc: 'One validated engine calculates Approach A waiting time and Approach B demand pressure without division-by-zero errors.',
              icon: <Zap className="h-5 w-5 text-teal-400" />,
            },
            {
              step: '03',
              title: 'Publish & Advise',
              desc: 'Students view LOW / MODERATE / HIGH estimates or scan QR codes, while operators receive AI congestion recommendations.',
              icon: <QrCode className="h-5 w-5 text-violet-400" />,
            },
          ].map((item) => (
            <Card key={item.step} className="relative overflow-hidden">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  {item.icon}
                </div>
                <span className="font-mono-num text-xs font-bold text-[var(--text-muted)]">
                  STEP {item.step}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {item.desc}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. AI-POWERED QUEUE INTELLIGENCE */}
      <section
        id="ai-intelligence"
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 py-20 px-4 sm:px-6"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
              <Bot className="h-3.5 w-3.5" /> QUEUEWISE INTELLIGENCE
            </span>
            <h2 className="font-display text-3xl font-bold">
              Evidence-first AI decision support with deterministic fallback
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Operators can ask why morning breaks spike, evaluate mathematical what-if scenarios
              (e.g., reducing service time from 2.0 to 1.5 minutes), and review structured 6-part
              recommendations separating observed facts from hypotheses.
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" /> Server-side AI proxy — API keys never touch frontend bundles
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-400" /> Automatic rule-based fallback if AI provider is unavailable
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-violet-400" /> Strictly scoped by organization & role authorization
              </li>
            </ul>
          </div>
          <div className="lg:col-span-6">
            <Card className="space-y-3 border-cyan-400/25">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-400">STRUCTURED RECOMMENDATION</span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                  Confidence: High
                </span>
              </div>
              <p className="text-sm font-semibold">
                1. Problem: Decision & pricing hesitation at the ordering counter
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                2. Supporting Data: Mean ordering duration 0.78 min + payment 0.56 min across lunch breaks.
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                3. Suggested Action: Place high-contrast menu & pricing boards ahead of the queue start and separate pickup from ordering.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                6. Measurement Plan: Compare 5 subsequent break observations against current baseline.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* 5. MULTI-CANTEEN MANAGEMENT & 6. ANALYTICS */}
      <section id="multi-canteen" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 space-y-16">
        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/12 text-cyan-400">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="font-display text-2xl font-bold">Multi-Canteen & Franchise Isolation</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Franchise owners oversee every branch from a single enterprise console: switch branches,
              compare congestion across outlets, assign canteen managers, and export isolated
              organization reports enforced by PostgreSQL RLS.
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h3 className="font-display text-2xl font-bold">Honest Analytics & Forecasting</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Inspect queue size, arrival rate vs service rate, morning vs afternoon breaks, and
              peak-hour detection. Experimental forecasting automatically disables itself and warns
              operators whenever fewer than 5 historical observations exist.
            </p>
          </Card>
        </div>

        {/* 7. BENEFITS FOR STUDENTS & OPERATORS */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-teal-500/25">
            <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="h-4 w-4" /> For Students
            </div>
            <h4 className="mt-2 font-display text-xl font-bold">Protect Every Short Break</h4>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>• Compare nearby participating campus canteens before walking over</li>
              <li>• Scan canteen-entrance QR codes for instant queue wait estimates</li>
              <li>• View peak-hour advisories and transparent last-updated timestamps</li>
            </ul>
          </Card>

          <Card className="border-cyan-500/25">
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
              <Layers className="h-4 w-4" /> For Canteen Operators & Owners
            </div>
            <h4 className="mt-2 font-display text-xl font-bold">Run Calm, Data-Backed Breaks</h4>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>• Log observations in seconds and auto-trigger HIGH congestion alerts</li>
              <li>• Experiment safely in the Queue Simulator before changing counter flow</li>
              <li>• Generate printable PDF & CSV reports for academic or management review</li>
            </ul>
          </Card>
        </div>
      </section>

      {/* 8. PRODUCT FEATURES */}
      <section
        id="features"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/35 py-20 px-4 sm:px-6"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Complete Platform Suite
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold">
              Every module designed for clarity and speed
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: <Users className="h-4 w-4" />, title: '4 Role Dashboards', desc: 'Student, Manager, Franchise Owner, and Admin governance.' },
              { icon: <Activity className="h-4 w-4" />, title: 'Queue Simulator Lab', desc: '5 presets with before/after math & animated queues.' },
              { icon: <ShieldCheck className="h-4 w-4" />, title: 'Row Level Security', desc: 'Strict tenant isolation and protected admin provisioning.' },
              { icon: <GraduationCap className="h-4 w-4" />, title: 'IPS 25ESCS01 Mode', desc: 'Flowchart, pseudocode, Approach A vs B, and 4 live tests.' },
            ].map((f) => (
              <Card key={f.title}>
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/12 text-cyan-400">
                  {f.icon}
                </div>
                <h3 className="font-display text-base font-bold">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {f.desc}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
        <h2 className="text-center font-display text-3xl font-bold">Frequently Asked Questions</h2>
        <div className="mt-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="p-0 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--text-muted)] transition ${
                      isOpen ? 'rotate-180 text-cyan-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[var(--border-subtle)] px-5 py-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* 10. FOOTER */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-12 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <BrandLogo size={30} />
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Jain (Deemed-to-be University) · Introduction to Problem Solving — 25ESCS01
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Built by Sai Varshitha · Saksham · Sachin
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
            <Link to="/auth/signin" className="hover:text-cyan-400">
              Sign In
            </Link>
            <Link to="/auth/signup" className="hover:text-cyan-400">
              Create Account
            </Link>
            <Link to="/q/main-engineering-canteen" className="hover:text-cyan-400">
              Public QR Queue View
            </Link>
          </div>
        </div>
      </footer>

      {/* Watch Demo Modal */}
      <Modal
        open={demoModal}
        onClose={() => setDemoModal(false)}
        title="QUEUEWISE 2.0 — Classroom Presentation Walkthrough"
        subtitle="Explore all 4 user roles safely using built-in classroom demo accounts"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/8 p-4">
            <p className="font-semibold text-cyan-300">Recommended Live Presentation Flow (5 min)</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4">
              <li>Sign in as <strong>Student</strong> to compare live canteen waiting times and open a QR public view.</li>
              <li>Switch to <strong>Canteen Manager</strong> to log a break observation and watch analytics & notifications update live.</li>
              <li>Open <strong>QueueWise Intelligence</strong> to inspect observed facts, What-If math, and structured recommendations.</li>
              <li>Switch to <strong>Franchise Owner</strong> to compare 3 branches, then open <strong>Algorithm & IPS Mode</strong> to run the 4 test cases.</li>
            </ol>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDemoModal(false)}>
              Close
            </Button>
            <Link to="/auth/signin">
              <Button>Launch Demo Sign-In</Button>
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
};
