# Travora

AI-assisted visa readiness for travellers — fill out a profile, get a
currency-aware score, upload your documents, and receive an AI-powered
breakdown of how complete and well-supported your application looks.

Travora is a **readiness** tool, not an approval predictor. The score
measures how complete and well-supported an application is, not whether
the embassy will say yes.

## Stack

- **Frontend** — React 19 + TypeScript + Vite 8, Tailwind v4 with
  shadcn-style primitives in `src/components/ui`.
- **Backend** — Supabase (Auth, Postgres with RLS, Storage, Deno Edge
  Functions).
- **AI** — OpenRouter (`openai/gpt-4o-mini`) called from the
  `analyze-document` Edge Function. The API key lives only as a
  server-side secret; the browser never sees it.
- **OCR** — `pdfjs-dist` + `tesseract.js`, all running in the browser. A
  single Tesseract worker is reused across files in a batch.
- **PDF reports** — `jsPDF`, dynamically imported so it never bloats
  the initial bundle.
- **Billing** — Paystack, charged **per application** rather than monthly.
  A visa application is a one-off event, so a subscription asked people to
  pay for months they'd never use. Free accounts get 10 AI document
  analyses for the lifetime of the account; unlocking a single application
  costs GHS 45 and lifts the limit for that application only. The retired
  GHS 130/month plan is still honoured for anyone already on it. Stripe
  was retired earlier.
- **Telemetry** — Sentry in both the SPA and each Edge Function; it
  no-ops entirely when `SENTRY_DSN`/`VITE_SENTRY_DSN` is unset.

## Project layout

```
src/
  components/    UI: marketing, ui primitives, layout, visa-specific
  context/       AuthContext (Supabase session + helpers)
  lib/           Pure logic + Supabase data layer (currency, scoring,
                 requirements, OCR, storage, billing, report PDF, sentry)
    __tests__/   Vitest specs (currency, scoring, analysis, requirements)
  pages/         Route components
  routes/        AppRoutes (BrowserRouter + ProtectedRoute)
supabase/
  functions/     Edge Functions: analyze-document, paystack-*,
                 delete-account
  email-templates/  Supabase Auth HTML templates
design-reference/   Stripe + Wise design language references
```

## Local development

```
npm install
cp .env.example .env   # fill in VITE_SUPABASE_* + VITE_SENTRY_DSN (optional)
npm run dev
```

Set these Supabase Edge Function secrets (Project Settings > Edge
Functions > Secrets) before deploying:

- `OPENROUTER_API_KEY`
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_UNLOCK_AMOUNT` (optional, defaults to 4500 pesewas = GHS 45).
  Keep `UNLOCK_PRICE_GHS` in `src/lib/billing.ts` in step with it — the
  frontend can't read Edge Function secrets, so the displayed price is a
  mirror, not a source of truth.
- `PAYSTACK_PLAN_CODE` — no longer used for new checkouts; only needed if
  you still manage legacy monthly subscribers.
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` (auto-provided)
- `SENTRY_DSN` (optional)

## Tests

```
npm run test
```

The Vitest suite covers currency conversion, the rule-based scorer, the
profile analyzer, and the destination-aware requirements lookup.

## Scripts

- `npm run dev` — Vite dev server with HMR.
- `npm run build` — `tsc -b && vite build` (type-checks the app and
  the Vite config).
- `npm run lint` — ESLint over `*.ts`/`*.tsx`.
- `npm run test` — runs Vitest once.
- `npm run test:watch` — Vitest in watch mode.

## Travel conditions

`src/lib/visaRequirements.ts` answers "what does this application need",
and changes rarely. `src/data/travel-conditions.json` answers "what is
different about applying right now" — a border system going live, a fee with
a date on it, a form of proof that stopped being accepted. It renders above
the checklist on every requirement page and is prerendered like the rest.

That file is written by a scheduled cloud agent that runs at 07:00 GMT daily.
Its protocol is `.claude/skills/travel-conditions/SKILL.md`. Three properties
are deliberate:

- **It opens a pull request and never merges one.** Nothing reaches
  production without a person reading it.
- **It may not edit the requirement table.** When a figure there looks stale
  it raises a `figureFlag` describing the conflict, and a human settles it.
  Published thresholds stay hand-researched.
- **`travelConditions.test.ts` is the gate, not documentation.** It enforces
  source domains (official, plus a short allowlist — a visa agency blog is
  not a source), real calendar dates, no future dates, and that every
  published condition was re-confirmed within 14 days. A malformed or
  unsourced entry turns the PR red before anyone reads it. Fix the data,
  never the test.

Conditions carry `primarySourceVerified`, shown to readers, because
government sites routinely return 403 to automated fetches and most entries
are therefore written from reporting rather than read off the official page.

## Disclaimer

The requirements table (`src/lib/visaRequirements.ts`) is illustrative
and **not legal advice**. Figures are anchored to published rules where
they exist (UK student maintenance, Canada's IRCC funds requirement,
the Schengen-wide insurance minimum) and use a reasonable planning
cushion elsewhere. Always confirm with the relevant embassy or
consulate before applying.