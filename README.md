# Divergent — Think Beyond Words

A bilingual (Persian / English), offline-first English learning workspace. Divergent combines a dictionary, vocabulary manager, themed collections, SM-2 flashcards and review, quizzes, reading and writing practice, analytics, backups and a small public site — backed by Supabase Auth and Postgres with row-level security.

> Divergent is a real multi-user cloud application. There is no mock authentication, seeded statistics, fabricated dictionary content or simulated AI. Everything you see is either entered by you, computed from your own activity, or fetched live from documented free APIs.

---

## Table of contents

- [Feature overview](#feature-overview)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Supabase setup](#supabase-setup)
- [Environment variables](#environment-variables)
- [Auth configuration](#auth-configuration)
- [Database and security model](#database-and-security-model)
- [Offline and PWA behaviour](#offline-and-pwa-behaviour)
- [Backup, restore and export](#backup-restore-and-export)
- [Free APIs and honest sourcing](#free-apis-and-honest-sourcing)
- [Scripts](#scripts)
- [Testing](#testing)
- [Deployment to Vercel](#deployment-to-vercel)
- [Project structure](#project-structure)
- [Team and credits](#team-and-credits)

---

## Feature overview

| Area | What it does |
| --- | --- |
| Dictionary | Live lookups via Merriam-Webster Collegiate + Thesaurus (priority), dictionaryapi.dev fallback, automatic Persian translation (MyMemory, Wiktionary fallback), Datamuse related words, Wikipedia summaries, pronunciation, cached results, local search history. |
| Vocabulary | Add, edit, tag, filter, sort and delete words; save translations, notes, examples and synonyms; track mastery and review state. |
| Collections | Group words into themed, colour-coded collections with custom icons. |
| Flashcards | Flip cards built from your vocabulary with four SM-2 ratings (Again, Hard, Good, Easy). |
| Review | Daily queue based on due dates, with review history and upcoming schedule. |
| Quizzes | Nine question types (multiple choice, true/false, matching, fill-in-the-blank, definition matching, listening, spelling, synonym, antonym), optional timer, answer review, results page. |
| Word of the day | Curated editorial word each day, deterministic per date, with Persian translation and save-to-vocabulary. |
| Reading | Paste a text, see known vs unknown words, click any word for a live lookup, save words while reading. |
| Writing | Autosaving editor with word/character/sentence counts, reading time and unused-vocabulary suggestions. |
| Progress | Activity charts, growth curve, mastery distribution, quiz accuracy trend, 13-week heatmap, streaks and weak words. |
| History | Local-only search history with filters, repeat search and clear controls. |
| Settings | Profile, avatar upload, learning level and daily goal, accent, speech rate, theme, language, notifications, storage persistence, backups and account deletion. |
| About | Public team page with roles, GitHub links and project credits. |

The interface is fully translated into Persian and English, defaults to Persian, supports RTL/LTR layout, Jalali/Gregorian dates, localised numbers and both light and dark themes.

### Routes

Public pages:

- `/` — landing page with a live guest dictionary search
- `/about` — team and project information
- `/setup` — configuration guide shown when Supabase is not connected
- `/login`, `/register`, `/forgot-password`, `/reset-password`
- `/dictionary`, `/dictionary/[word]` — public dictionary; works without an account or Supabase configuration (signed-in users keep the full app shell, saving and synced history)

Authenticated application:

- `/dashboard`
- `/vocabulary`
- `/collections`, `/collections/[id]`
- `/flashcards`
- `/review`
- `/quizzes`, `/quizzes/[id]`
- `/word-of-the-day`
- `/reading`, `/reading/[id]`
- `/writing`, `/writing/[id]`
- `/progress`
- `/history`
- `/settings`

Detail pages and account links (static-export friendly):

- `/dictionary/word?w=<word>` — dictionary entry page
- `/collections/view?id=<id>`, `/quizzes/view?id=<id>`, `/reading/view?id=<id>`, `/writing/view?id=<id>` — detail pages
- `/auth/callback` — completes Supabase PKCE sign-in in the browser
- `/auth/confirm` — confirms email links (`token_hash`) in the browser

Datamuse suggestions/related words and the Persian translation (MyMemory, with Wiktionary via freedictionaryapi.com as fallback) are fetched directly from the browser. Both allow cross-origin requests and need no API key.

---

## Tech stack

- **Next.js 15.5** App Router, React 19, TypeScript strict mode
- **Tailwind CSS 3.4** with a custom design system and logical (RTL-aware) properties
- **Radix UI** primitives styled in a shadcn-like component layer
- **next-intl 4** with a cookie-based locale (`divergent_locale`), default `fa`; no locale-prefixed routes
- **Supabase**: Auth, Postgres, Row Level Security, Storage, SQL migrations, RPCs
- **TanStack Query** for async state and caching
- **Dexie** (IndexedDB) for the offline cache, search history and sync queue
- **Zod** for API, backup and import validation
- **Recharts** for analytics, **Framer Motion** for motion, **Sonner** for toasts
- **Vitest + Testing Library** for unit tests, **Playwright** for end-to-end tests
- **PWA**: web manifest, service worker, offline fallback, installable icons

---

## Getting started

Requirements:

- Node.js 20 or newer (Node 22+ recommended)
- npm 10+
- A Supabase project (free tier is enough)

```bash
npm install
cp .env.example .env.local
# fill in the three required values, then:
npm run dev
```

Open <http://localhost:3000>. Without Supabase credentials the app intentionally shows the `/setup` configuration page instead of pretending to work. No local database, fake auth or seeded learner data is used.

> On Windows PowerShell, if `npm` scripts are blocked by execution policy, use `npm.cmd run <script>`.

---

## Supabase setup

### 1. Create the project

Create a project at <https://supabase.com/dashboard>. From **Project settings → API**, copy:

- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The anon key is safe in the browser because every user table is protected by RLS. **Never** put the `service_role` key in any `NEXT_PUBLIC_*` variable or in the client.

### 2. Apply the migration

The authoritative schema lives in [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Apply it in one of two ways:

**SQL editor (no CLI):**

1. Open **SQL Editor** in the Supabase dashboard.
2. Paste the entire migration.
3. Run it once. It is written to be safe on a fresh project.

**Supabase CLI:**

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

The migration creates:

- `profiles` and `user_settings`, with a trigger that bootstraps both for every new auth user
- `vocabulary`, `collections`, `collection_words`, `flashcards`
- `review_records`, `quiz_sessions`, `quiz_answers`
- `learning_activity`, `reading_documents`, `writing_documents`
- indexes, updated-at triggers, composite foreign keys
- RLS policies on every user table (owner-only access)
- `delete_my_account()` and `reset_my_learning_data()` RPCs
- `import_backup(jsonb, text)` for atomic, session-scoped restore
- the private/public `avatars` storage bucket and its policies

### 3. Auth URLs

In **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` for development, your production URL for deployment
- **Redirect URLs:**
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/confirm`
  - `http://localhost:3000/reset-password`
  - `https://your-domain.com/auth/callback`
  - `https://your-domain.com/auth/confirm`
  - `https://your-domain.com/reset-password`
  - `https://<user>.github.io/<repo>/auth/callback/`
  - `https://<user>.github.io/<repo>/auth/confirm/`
  - `https://<user>.github.io/<repo>/reset-password/`

Email verification and password recovery use these links. Keep `NEXT_PUBLIC_APP_URL` in sync with the deployed origin (no trailing slash).

### 4. Email delivery

Supabase's built-in SMTP is rate-limited and meant for testing. For production, configure a custom SMTP provider under **Authentication → Emails**, and edit the confirmation/recovery templates if you want branded copy. Email confirmation should stay enabled.

### 5. Storage

The migration creates an `avatars` bucket. Each user can write only inside their own folder (`<user-id>/...`) and reads are restricted by policy. Avatar uploads are validated in the app (PNG/JPEG/WebP/GIF, max 2 MB) and re-checked by bucket policies.

---

## Environment variables

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_BASE_PATH=
NEXT_PUBLIC_MW_COLLEGIATE_KEY=your-collegiate-key
NEXT_PUBLIC_MW_THESAURUS_KEY=your-thesaurus-key
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes (for accounts) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes (for accounts) | Public anon key; RLS enforces access |
| `NEXT_PUBLIC_APP_URL` | recommended | Public site URL used for metadata, sitemap and robots.txt (includes the sub-path on GitHub Pages, no trailing slash) |
| `NEXT_PUBLIC_BASE_PATH` | for sub-path hosting | Sub-path the site is served from, e.g. `/DivergentDict`. Leave empty locally |
| `NEXT_PUBLIC_MW_COLLEGIATE_KEY` | optional | Merriam-Webster Collegiate API key (priority definitions source) |
| `NEXT_PUBLIC_MW_THESAURUS_KEY` | optional | Merriam-Webster Thesaurus API key (priority synonyms/antonyms source) |

All values are read at build time for the static export. Without Supabase values the site still builds and runs in guest dictionary mode.

---

## Auth configuration

Authentication is implemented with `@supabase/ssr` cookie sessions:

- Email + password registration with email verification
- Login, logout and session handling with the Supabase browser client
- Forgot-password email and reset-password page
- Account deletion through the `delete_my_account()` RPC
- Client-side route guard for the whole `(app)` route group
- One profile row per user; the `profiles.id` is the auth user id

The `(app)` layout redirects unauthenticated visitors to `/login` and authenticated visitors away from login/register. When Supabase is not configured, the app shows the setup guide instead. Email links return to the static `/auth/callback/` or `/auth/confirm/` pages, which finish sign-in in the browser. Email confirmation opens in the browser that started the sign-up (PKCE).

---

## Database and security model

- All domain tables use snake_case columns and UUID primary keys. IDs are generated on the client so records work offline before they reach the cloud.
- Every user-owned row has a `user_id` column referencing `auth.users(id)`. Related rows also use composite foreign keys that include `user_id`, preventing cross-user references.
- RLS is enabled on every user table. Policies require `user_id = auth.uid()` (or `id = auth.uid()` for `profiles`) for select, insert, update and delete.
- The client always overwrites `user_id` in imports with the authenticated session user. RLS is the final guard: even a crafted request cannot read or write another user's rows.
- `import_backup(p_mode text, p_data jsonb)` validates ownership again inside Postgres and runs in a single transaction for merge/replace modes.
- Deleting an account calls a security-definer RPC that removes the auth user; cascading foreign keys clean up learning data.
- Search history and the dictionary cache are deliberately local-only (IndexedDB). They never leave the browser.

Vocabulary status and mastery are derived values stored for sorting and presentation; the SM-2 scheduler is the source of truth for review dates.

### SM-2 mapping

| Rating | Quality | Scheduling |
| --- | --- | --- |
| Again | 1 | Reset repetitions, ease −0.2, retry in 10 minutes |
| Hard | 3 | SM-2 progression, interval × 0.7, small mastery gain |
| Good | 4 | SM-2 progression (1 day, 6 days, then interval × ease) |
| Easy | 5 | SM-2 progression with the largest ease/mastery gain |

Ease is clamped to **1.3–5.0**, intervals to **1–365 days**, and mastery to **0–100**.

---

## Offline and PWA behaviour

- TanStack Query keeps a warm in-memory cache.
- Dexie stores a per-user query cache, the dictionary cache and local search history.
- Mutations try the network first. If the network is unavailable they are written to an IndexedDB queue with stable IDs and timestamps, then replayed automatically when the browser comes back online.
- Conflict handling compares `updated_at`; a cloud row newer than the queued copy wins and the queued write is dropped.
- The production-only service worker (`/public/sw.js`) precaches the offline page and icons, serves static assets cache-first and navigations network-first with an offline fallback.
- Auth, API, login and reset routes are never cached by the worker.
- Users can request persistent storage from **Settings → Learning** to reduce eviction risk.

The app is installable on desktop and mobile. The service worker is registered only in production builds.

---

## Backup, restore and export

- **JSON backup:** exports profile preferences, settings, vocabulary, collections, collection membership, flashcards, review records, quiz sessions/answers, learning activity, reading and writing documents. Includes an app marker, version and export timestamp.
- **Restore:** Zod validates the entire file before anything is sent. Unknown apps, malformed rows, empty files and future versions are rejected with readable errors.
- **Merge** keeps existing rows and adds/updates from the backup; **Replace** clears the signed-in user's learning data first. Both modes run atomically through a Postgres RPC and always bind data to the session user.
- **CSV export:** vocabulary-only export for spreadsheets.
- Imports strip foreign `user_id` values and overwrite them with the authenticated user ID.

Backups contain personal learning data. Treat the file as sensitive and store it somewhere private.

---

## Free APIs and honest sourcing

| Source | Use | Notes |
| --- | --- | --- |
| [Merriam-Webster](https://dictionaryapi.com/) | Definitions, phonetics, part of speech (Collegiate) and synonyms/antonyms (Thesaurus) | Priority source. Needs `NEXT_PUBLIC_MW_COLLEGIATE_KEY` and `NEXT_PUBLIC_MW_THESAURUS_KEY`. Falls back to dictionaryapi.dev when a key is missing or the word is not found. |
| [dictionaryapi.dev](https://dictionaryapi.dev/) | Definitions, phonetics, parts of speech, synonyms/antonyms | Fallback when Merriam-Webster has no result. Free, no key. Failures are surfaced honestly; no invented definitions. |
| [MyMemory](https://mymemory.translated.net/) | Persian translation (en → fa) | Called directly from the browser (CORS enabled, no API key). Free quota is limited per IP. Shown as an automatic translation with a note. |
| [freedictionaryapi.com](https://freedictionaryapi.com/) (Wiktionary) | Persian translation fallback | Used only when MyMemory gives no Persian result. Free, no key, CORS enabled. |
| [Datamuse](https://www.datamuse.com/api/) | Related words and suggestions | Called directly from the browser (CORS enabled, no API key). |
| [Wikipedia / Wikimedia](https://www.mediawiki.org/wiki/API:Main_page) | Short encyclopedic extracts | Attribution is shown in the UI. |
| Browser `SpeechSynthesis` | Pronunciation | Clearly labelled as a browser voice; availability and accent depend on the device. |
| Curated editorial list | Word of the day | Definitions and Persian translations are written by the Divergent team, not generated or scraped. |

No AI paraphrasing, grammar correction or fabricated translations are used anywhere.

---

## Scripts

```bash
npm run dev          # start the development server
npm run build        # static export to out/ (must pass)
npm run start        # serve the static export on http://127.0.0.1:3000
npm run typecheck    # TypeScript, no emit
npm test             # Vitest unit tests
npm run test:watch   # Vitest watch mode
npm run test:e2e     # Playwright end-to-end tests
npm run db:push      # apply migrations with Supabase CLI
npm run db:reset     # reset a local Supabase database
```

---

## Testing

Unit tests cover:

- SM-2 scheduling, rating mapping, mastery/status thresholds and retention maths
- Backup validation (valid files, legacy shape, unsupported versions, empty and malformed data)
- Persian/English message parity, blank strings and ICU placeholder consistency
- Reading tokenisation and vocabulary coverage analysis
- Word-of-the-day determinism and content integrity

End-to-end tests cover public navigation, RTL defaults, guest dictionary access from the landing page and `/dictionary`, the About credits, setup guidance, configuration gating, the manifest, service worker and offline page.

```bash
npm test
npx playwright install chromium
npm run test:e2e
```

E2E tests build the app and serve the production build on port 3100. If the Playwright browser download is blocked in your network, set `PLAYWRIGHT_CHANNEL=chrome` (PowerShell: `$env:PLAYWRIGHT_CHANNEL="chrome"`) to reuse a locally installed Chrome. Authentication-dependent flows require a configured Supabase project and a test account; they are intentionally not faked.

---

## Deployment to GitHub Pages

The app builds to a static site in `out/`. The workflow at `.github/workflows/deploy.yml` builds and publishes it to GitHub Pages on every push to `main`.

1. Push the repository to `main` on GitHub.
2. Open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. Optional, for accounts and sync: open **Settings → Secrets and variables → Actions → Variables** and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. You can also add `NEXT_PUBLIC_APP_URL`; the workflow derives it from the repository when it is missing.
4. In Supabase **Authentication → URL Configuration**, add the deployed URLs (with trailing slash):
   - `https://<user>.github.io/<repo>/auth/callback/`
   - `https://<user>.github.io/<repo>/auth/confirm/`
   - `https://<user>.github.io/<repo>/reset-password/`
5. Run **Actions → Deploy to GitHub Pages → Run workflow**, or push a commit to `main`.
6. Open `https://<user>.github.io/<repo>/`.

The workflow sets `NEXT_PUBLIC_BASE_PATH=/<repo>` automatically, so the site works under the repository sub-path. For this repository the URL is <https://miladtahanian.github.io/DivergentDict/>. Without Supabase variables the dictionary works for guests and account pages show the setup guide.

Local check of the same static build:

```bash
NEXT_PUBLIC_APP_URL=https://miladtahanian.github.io/DivergentDict npm run build
node scripts/serve-preview.mjs out 4173 /DivergentDict
# open http://127.0.0.1:4173/DivergentDict/
```

### Vercel (alternative)

1. Push the repository to GitHub/GitLab.
2. Import it in Vercel. Framework preset: **Next.js**. Build command: `npm run build`.
3. Add the environment variables from [Environment variables](#environment-variables) to Production, Preview and Development as appropriate.
4. Set `NEXT_PUBLIC_APP_URL` to the production origin, e.g. `https://divergent.example.com`.
5. Apply `supabase/migrations/0001_init.sql` to the production Supabase project.
6. Add the production `/auth/callback`, `/auth/confirm` and `/reset-password` URLs to the Supabase redirect allow-list.
7. Deploy, register a user, confirm the email, and verify dictionary, save, review, backup and delete flows.

The app is a static export that talks directly to Supabase and public dictionary APIs; no separate backend or database server is required. The service worker and manifest are served as static assets from `public/`.

### Production checklist

- [ ] Migration applied and RLS verified in the SQL editor
- [ ] Email confirmation enabled and SMTP configured
- [ ] Redirect allow-list includes production auth URLs
- [ ] `NEXT_PUBLIC_APP_URL` matches the deployed origin exactly
- [ ] Supabase anon key present; service-role key absent from client env
- [ ] `npm run typecheck`, `npm test`, `npm run build` pass
- [ ] Backup export/import tested with a real account
- [ ] Account deletion tested with a throwaway account

---

## Project structure

```text
messages/                     English and Persian message catalogs
public/                       manifest, service worker, offline page, icons
e2e/                          Playwright end-to-end tests
supabase/migrations/          authoritative SQL schema, RLS and RPCs
src/app/                      App Router routes, layouts, server actions
src/app/(app)/                authenticated application shell and feature pages
src/app/(auth)/               login, register, password recovery
src/app/about/                public About page
src/app/setup/                configuration guide
src/components/               UI primitives, layout, dictionary components, providers
src/features/                 domain APIs and feature components
src/lib/                      Supabase clients, offline layer, SRS, analytics, validation
src/types/                    domain and backup types
```

---

## Team and credits

- **Milad Tahanian** — English & IELTS instructor with 10+ years of teaching experience, full-stack software engineer, and programmer of the entire Divergent system. Product design, architecture, frontend, backend, database, security and deployment. [github.com/miladtahanian](https://github.com/miladtahanian)
- **Mohammad Mahdi Alishahi** — IELTS instructor with 10+ years of teaching experience and learning design. Pedagogical structure, review methodology and learning experience.

Milad and Mohammad Mahdi have been friends and collaborators for 15 years. Divergent was designed and programmed end to end by Milad Tahanian. The project is built for learners who want depth rather than gamified noise: honest definitions, real spaced repetition and a workspace that stays useful offline.
