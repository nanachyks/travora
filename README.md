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
- **Billing** — Paystack (Free / GH�130-month Pro). Stripe was retired.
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
- `PAYSTACK_PLAN_CODE`
- `PAYSTACK_PLAN_AMOUNT` (optional, defaults to 13000 pesewas)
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

## Disclaimer

The requirements table (`src/lib/visaRequirements.ts`) is illustrative
and **not legal advice**. Figures are anchored to published rules where
they exist (UK student maintenance, Canada's IRCC funds requirement,
the Schengen-wide insurance minimum) and use a reasonable planning
cushion elsewhere. Always confirm with the relevant embassy or
consulate before applying.