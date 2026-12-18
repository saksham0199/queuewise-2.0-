# QUEUEWISE 2.0 — AI-Powered Multi-Canteen Queue Intelligence Platform

**Tagline:** *Long Waits. Short Breaks. Smarter Queues.*  
**University Project:** Jain (Deemed-to-be University) · Introduction to Problem Solving (`25ESCS01`)  
**Team:* Saksham (`26BTRGA084`)  .Sai Varshitha (`26BTRGA083`) · Sachin (`26BTRGA082`)

---

## 1. Project Overview

**QUEUEWISE 2.0** transforms the IPS `25ESCS01` college canteen waiting-time estimator into a multi-tenant SaaS platform supporting **Students**, **Canteen Managers**, **Franchise Owners**, and **Platform Administrators**.

It combines transparent queue observations, the validated IPS Approach A & Approach B mathematical engines, multi-franchise isolation, interactive queue simulation, honest forecasting, and server-side AI decision support with a deterministic rule-based fallback.

---

## 2. Key Features

- **4 Role-Based Dashboards:** Student Live Directory, Canteen Manager Control, Enterprise Franchise Hub, and Protected Platform Admin Governance.
- **Public QR Queue Pages (`/q/:outletSlug`):** Scannable canteen-entrance QR views showing latest operator-recorded wait estimates and transparent disclaimers.
- **QueueWise Intelligence (AI Assistant):** Dedicated chat workspace + floating assistant drawer with observed facts vs. hypotheses, 6-part structured recommendations, What-If math, and automatic rule-based fallback.
- **Advanced Queue Simulator:** Interactive sliders, 5 presets, before-and-after mathematical comparisons, and animated queue visualization.
- **Analytics & Forecasting:** 8 Recharts visualizations, peak-hour detection, and experimental trend forecasting (automatically disabled when `< 5` historical observations exist).
- **Observation Management & Reporting:** Full CRUD observations, filtering, CSV export, and printable 10-section PDF reports.
- **Academic & IPS Mode:** Interactive test runner for the 4 IPS verification cases (`NORMAL`, `BOUNDARY`, `NO ACTION`, `EDGE`), flowchart, pseudocode, and Approach A vs. B comparison.
- **Dark / Light Theme & `Ctrl+K` Search:** Responsive SaaS UI with collapsible sidebar and keyboard quick-navigation.

---

## 3. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v3, Framer Motion, Lucide React, Recharts, `qrcode.react`
- **Backend / Database:** Supabase PostgreSQL with Row Level Security (RLS), Supabase Authentication, and local Classroom Demo Mode
- **Server-Side AI Proxy:** Node.js HTTP server (`server/index.mjs`) + Supabase Edge Function (`supabase/functions/queuewise-ai/index.ts`)
- **Testing:** Vitest (`src/lib/queueEngine.test.ts`, `src/lib/aiFallback.test.ts`)

---

## 4. Installation & Running Locally

```bash
git clone https://github.com/saksham0199/QUEUEWISE-2.0.git
cd QUEUEWISE-2.0
npm install
npm run dev
```

Open `http://localhost:5173`.

To also run the optional server-side AI proxy locally:

```bash
npm run server
```

---

## 5. Environment Variable Setup

Copy `.env.example` to `.env` (for Vite frontend public variables) and `.env.server` (for `server/index.mjs` server-side secrets). **Never** prefix secret keys with `VITE_`.

```env
# .env (frontend)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_AI_API_ENDPOINT=/api/ai/analyze
```

```env
# .env.server (server-side only)
AI_PROVIDER=openai
OPENAI_API_KEY=your-openai-key
OPENAI_MODEL=gpt-4o-mini
# Or set AI_PROVIDER=gemini with GEMINI_API_KEY=your-gemini-key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
PORT=8787
```

---

## 6. Supabase Configuration

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor to create all 9 relational tables, indexes, and RLS policies.
3. Run `supabase/seed.sql` to populate sample demonstration organizations and outlets.
4. Enable Email/Password authentication in **Supabase Auth → Providers**.

### Protected Platform Admin Provisioning
Public self-registration supports **Student**, **Canteen Manager**, and **Franchise Owner** only. Trigger `trg_prevent_public_admin` prevents public signup or privilege escalation to `platform_admin`. Grant admin access only via SQL/Service Role:

```sql
UPDATE profiles SET primary_role = 'platform_admin' WHERE email = 'admin@yourdomain.edu';
```

---

## 7. AI Assistant Configuration

- **External AI (OpenAI or Gemini):** Configure `AI_PROVIDER` and API keys in `.env.server` (for `server/index.mjs`) or via Supabase Edge Function secrets:
  ```bash
  supabase functions deploy queuewise-ai
  supabase secrets set AI_PROVIDER=openai OPENAI_API_KEY=your-openai-key
  ```
- **Fallback Mode:** When `AI_PROVIDER=none` or external credentials are unavailable, QueueWise Intelligence runs `runRuleBasedAIAnalysis()` and displays:
  > `Rule-based insights — AI provider unavailable.`

---

## 8. Demo Mode Instructions

When `VITE_SUPABASE_URL` is omitted, QUEUEWISE 2.0 runs in **Classroom Demo Mode** with realistic demonstration records tagged `isDemo: true`:

| Role | Email | Password | Organization / Scope |
| :--- | :--- | :--- | :--- |
| Student | `student@jain.demo` | `demo1234` | Public campus directory & QR views |
| Canteen Manager | `manager@jain.demo` | `demo1234` | Main Engineering Canteen (`org-jain`) |
| Franchise Owner | `owner@jain.demo` | `demo1234` | All 3 branches in `org-jain` |
| Franchise Owner (Tenant 2) | `owner@metro.demo` | `demo1234` | Isolated tenant `org-metro` |
| Platform Admin | `admin@queuewise.demo` | `admin1234` | Platform governance & approvals |

Use the **Classroom Demo Mode** cards on `/auth/signin` for instant role switching during presentations.

---

## 9. Testing & Production Build

```bash
npm test
npm run build
```

---

## 10. Deployment Instructions

1. Run `npm run build` to generate the static frontend in `dist/`.
2. Deploy `dist/` to **Vercel**, **Netlify**, or **Cloudflare Pages** with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_AI_API_ENDPOINT` set in platform environment variables.
3. Deploy `server/index.mjs` (Node.js host) or `supabase/functions/queuewise-ai` (Supabase Edge Functions) with server-side AI credentials.
