# Healthily Health

A mobile-first web app: set daily goals for water, sleep and exercise, log them in one tap, see your progress, and get a friendly AI **Weekly Story** with one next step.

Built from the Healthily Health PRD (MVP) and Hackathon Execution Plan.

## Run it locally (2 minutes)

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173). On a phone on the same Wi-Fi, run `npm run dev -- --host` and open the "Network" address.

With no `.env` file the app runs in **demo mode**: accounts and data live only in your browser, and the Weekly Story is written by built-in rules instead of OpenAI. Everything else works the same.

**Demo tip:** sign up with any email, press **Start**, then open the profile icon → **Load demo data** to fill 14 days of logs. Then try Progress and Coach.

## What's in it

| PRD feature | Status |
|---|---|
| Sign up / sign in (email + password, Supabase Auth) | Done. Google and magic-link sign-in are not yet added |
| Onboarding: pick targets for water, sleep, exercise | Done (one screen, as in the hackathon plan) |
| Today dashboard: progress ring per goal, one-tap "+", 5-second Undo | Done, with optimistic updates and one automatic retry |
| Custom amounts, edit and delete any entry from the last 7 days | Done ("Edit" on each card) |
| Progress: 7-day and 30-day bar charts with target line, completion rate | Done |
| Soft streaks: 2 rest days a week keep the streak alive | Done, with unit tests |
| AI Weekly Story: 3 swipeable cards, max 3 a day, guardrails, "not medical advice" | Done (Supabase Edge Function + OpenAI) |
| Settings: name, goal targets, demo data, CSV export, clear data, sign out | Done |
| Accessibility: 44 px targets, 56 px "+", reduced motion, dark mode, screen-reader labels | Done |
| Reminders, Habit Garden, Thai, PWA install, Ask My Coach | Not yet (parked in the plan) |

## Connect Supabase and OpenAI (for the real, multi-user version)

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/migrations/20261205000000_init.sql`. It creates the 4 tables with row-level security (users only ever see their own rows) and a trigger that makes a profile for each new user.
3. For a demo, turn off **Authentication → Sign In / Providers → Email → Confirm email** so people can sign up instantly.
4. Deploy the Edge Function and add your OpenAI key.
   - **In the dashboard (no tools needed):** Edge Functions → Deploy a new function → Via Editor. Name it `weekly-summary`, paste in `supabase/functions/weekly-summary/index.ts`, and deploy. In the function's settings, turn off "Verify JWT" (the function checks the user's session itself). Then go to Edge Functions → Secrets and add `OPENAI_API_KEY`. Optionally add `OPENAI_MODEL` (defaults to `gpt-5-mini`).
   - **Or with the [Supabase CLI](https://supabase.com/docs/guides/cli):**
     ```bash
     supabase link --project-ref <your-project-ref>
     supabase functions deploy weekly-summary
     supabase secrets set OPENAI_API_KEY=sk-...
     ```
   The key lives only in Supabase. The browser never calls OpenAI, and only daily totals (no names or emails) are sent.
5. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API). Restart `npm run dev`.

If OpenAI fails or a reply breaks the guardrails, the function saves a kind, rule-based story instead, so the Coach tab never shows a broken state.

## Scripts

- `npm run dev`: start the app locally
- `npm run build`: type-check and build to `dist/`
- `npm test`: run the unit tests (soft streak rules)

## Project layout

```
src/
  App.tsx                 sign-in → onboarding → app
  components/             Today, Progress, Coach, Settings, log sheet, UI pieces
  lib/
    backend.ts            one interface for data and auth
    supabaseBackend.ts    the real backend
    localBackend.ts       demo mode (browser storage)
    progress.ts           totals and soft-streak rules (+ tests)
    story.ts              rule-based Weekly Story and the totals sent to AI
    demoData.ts           14 days of sample logs
supabase/
  migrations/             tables, row-level security, sign-up trigger
  functions/weekly-summary/  the AI Edge Function
```
