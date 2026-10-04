# HeistSignal

**Current checkout (2026-09-28):** `C:\Users\pc\Documents\ChatGPT\Heistsignal` is the canonical application and Git repository. See [current operations](docs/OPERATIONS.md) and the [free workspace completion checklist](docs/LAUNCH-STATUS.md). Earlier handoff entries in `SETUP-STATUS.md` describe historical states.

**Find the topic before it blows up.**

HeistSignal is a GTA VI creator-intelligence MVP built with Next.js App Router, React, TypeScript, Tailwind CSS, shadcn-style UI primitives, Supabase PostgreSQL/Auth, Recharts, OpenAI, Paddle, and Resend. The core product is historical analytics: source snapshots → topics → explainable opportunity scores → creator research. AI drafts are an optional layer over the evidence.

## Run locally

Requirements: Node.js 22.12+ (validated with Node 24), npm, and a modern browser.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Windows PowerShell: use `Copy-Item .env.example .env.local` for the copy step. Open **http://127.0.0.1:3000/dashboard**, or `/` for the marketing site. On managed Windows networks that trust a corporate certificate, `NODE_USE_SYSTEM_CA=1` lets Node use the OS certificate store; do not disable TLS verification.

No external keys are required to explore the demo. All synthetic topic/video/channel/snapshot records are marked as demo, the workspace banner labels them, and synthetic videos do not link to invented YouTube uploads. Demo statistics are fixed at **2026-09-05 12:00 UTC**. Scores and charts are computed through the same domain functions used by ingestion. Demo watchlists, competitors, profiles, and three weekly sample-generation uses live in browser cookies. Clearing those cookies resets the sample workspace; this is intentionally not the production quota system. Demo content packs are explicit deterministic templates and make no OpenAI requests. Demo payments and admin operations are disabled.

`HEISTSIGNAL_MODE=auto` selects demo only when Supabase is absent. Supplying Supabase configuration selects live mode; missing other providers then yields unavailable/empty states. Live errors never substitute demo records. Use `HEISTSIGNAL_MODE=live` to fail closed during deployment, or `demo` for an isolated demonstration. Restart/rebuild after environment changes, especially public variables.

## UI redesign — September 2026

The frontend uses a graphite dark theme with restrained green signal accents, readable typography and shared surface/status tokens. The landing page includes a clearly labeled synthetic signal preview. Pricing, authentication, legal pages and the workspace use the same visual system.

The lightweight CSS 3D signal sculpture supports mouse response and pause/play; it pauses offscreen and when the document is hidden. Touch/mobile and reduced-motion users receive a static scene. Page reveals respond to changes in the reduced-motion preference and make keyboard-focused content visible. No animation or 3D dependencies were added; the preferred stack in AGENTS.md remains a future option when explicitly requested.

Shared tokens live in `src/app/globals.css`. Layout and responsive styles live in `design.css`, `marketing.css` and `responsive.css`; `cinematic.css` defines the dark visual direction and its responsive refinements. Reusable components include `marketing-layout`, `pricing-cards`, `signal-sculpture`, `motion`, `shell` and `dashboard-research`. Chart and legend colors share CSS tokens.

The redesign changes presentation and motion behavior. Existing APIs, authentication, routes, product logic and live/demo distinctions are preserved. The redesign was published to https://heistsignal.online on September 16 after isolated demo checks and a production build. Public page, mobile and anonymous access checks passed; live provider transactions were not retested. Release and rollback details are in `docs/OPERATIONS.md`.

Original UI backup: `heistsignal-ui-before.zip`. The `.redesign/src` copy is outdated; never overwrite the active source with it.

## What is connected

- Marketing, public pricing, login/signup, onboarding, dashboard, radar, topic analysis, Content Studio, competitors, watchlist, settings, billing, and protected admin routes.
- Radar search, competition and acceleration filters, sorting, and eight-row pagination.
- Snapshot-based views gained, hourly velocity and acceleration; age-matched creator baselines where at least five peers exist; subscriber fallback with an explicit label.
- Score components and stored weights; source video metadata links directly to YouTube. Thumbnails load directly from the permitted API URL without a rehosting proxy.
- Persistent live watchlists, competitor channels, profiles, content-pack history, account usage and subscription state.
- Batched YouTube collection, query deduplication, cached keyword clustering, and optional one-batch AI classification of unmatched titles.
- Configurable OpenAI structured content packs, atomic generation reservations and completion, per-minute throttling, plan allowances and failed-request release.
- Paddle server-created checkout, raw-body HMAC validation, idempotent/out-of-order webhook handling, cancellation, customer portal, and preview/confirm subscription changes.
- Database-limited founding offers (disabled initially), Studio creator profiles and priority OpenAI processing.
- Resend welcome email after completed onboarding when configured. Topic email alerts are explicitly marked as planned.

## Supabase setup

1. Create a Supabase project. Enable email confirmation in Auth. Set Site URL to your app origin and allow `/auth/callback` in redirect URLs. Use a verified email account for administration; do not turn off confirmation for production.
2. Apply the migrations in order using Supabase SQL Editor, or the Supabase CLI in a linked project:
   - `supabase/migrations/202609050001_initial.sql`
   - `supabase/migrations/202609060002_transactions.sql`
   - `supabase/migrations/202609060003_checkout_capacity.sql`
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Never expose the service-role key in a public variable.
4. Sign up through the app and confirm the email. The auth trigger creates `users`, the first `profiles` row, a free subscription, and a signup event. If accounts predate the migrations, backfill these rows before using them.
5. Add the verified administrator email to the comma-separated `ADMIN_EMAILS` setting. `/admin` and `/api/admin` validate the server-authenticated user and this allowlist. Demo and ordinary users cannot operate admin controls.

Every application table has RLS. Personal tables expose owner-only reads. Profile changes, watchlist/competitor changes, quotas, analytics reads and subscription writes go through server authorization. Raw analytics are not directly exposed to browser database clients, preventing a free user from bypassing the three-signal allowance. Privileged RPCs are revoked from `public`, `anon`, and `authenticated`, and granted to the service role only. `src/types/database.ts` supplies typed access; regenerate/reconcile it whenever the schema changes.

Demo seed data is generated in `src/lib/demo.ts`, not inserted into production tables. The migration inserts only the active game, configurable discovery queries, scoring configuration, and a disabled founding offer.

## Local data refresh

`npm run dev` binds to `127.0.0.1` and automatically enables the Windows system CA store in its Node child process (unless `NODE_USE_SYSTEM_CA` is already explicitly set). TLS verification remains enabled. Other platforms retain their existing CA configuration. Node 24 is the validated runtime for this Windows workflow.

With the Development server running from this project:

```sh
npm run data:refresh -- --dry-run
npm run data:refresh
# For a server using another local port:
npm run data:refresh -- --port=3001
```

The dry run checks local configuration only; it does not contact or verify the server. The refresh command reads `.env.local` from the project directory, respects existing process environment variables, and calls only the loopback snapshots endpoint with the scheduler secret in the authorization header. Keep the server and command on the same Development configuration. Required variables: `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `YOUTUBE_API_KEY`.

This refreshes existing recent videos, records snapshots, applies the existing retention/unavailable-video cleanup, and recalculates topics. It uses YouTube read quota but no search calls. The helper refuses explicit demo mode and enabled AI clustering; keep `AI_CLUSTERING_ENABLED=false` in the server environment too. No provider is connected or purchased by this command.

The command never follows redirects, prints credentials, or retries automatically. If a request fails or times out, inspect the server logs and ingestion job status before retrying: the server may still be working. Successful output contains only validated numeric counts. Space measurements apart; repeated immediate runs do not provide meaningful time-series evidence. The server must be running for this manual helper. Automatic local collection is now available via `npm run data:collect` and the Codex heartbeat; see `docs/OPERATIONS.md`.

`npm run test:ops` checks local targeting, authentication, safe summaries, and non-retry behavior. It is also included in `npm run check` alongside typecheck, lint, and the core tests.
## YouTube and scheduled collection

Enable the official YouTube Data API v3 in a Google Cloud project and set `YOUTUBE_API_KEY`. Restrict the key to that API. No OAuth or private-channel access is requested.

`vercel.json` schedules central discovery every six hours, statistics snapshots every two hours, and independent daily retention. These schedules require a Vercel plan supporting the cadence; another authenticated scheduler can call the same endpoint. Set a long random `CRON_SECRET`; requests must have `Authorization: Bearer <CRON_SECRET>`.

Endpoints:

- `/api/cron/ingest` — discovery plus snapshot collection and topic recalculation.
- `/api/cron/ingest?kind=snapshots` — refresh saved recent videos without search.
- `/api/cron/ingest?kind=retention` — retention independent of YouTube availability or quota.

The scheduler never runs on dashboard visits. The first scan discovers videos; subsequent scans build historical evidence. Meaningful acceleration needs comparable prior windows, ideally at least 48 hours of observations. Search queries are editable in the database and enable/disable controls are in the admin page. Up to 15 configured queries and five rotating competitor searches run in one discovery job. `YOUTUBE_DAILY_SEARCH_LIMIT` defaults to a conservative 90 search calls in a rolling 24-hour window; actual project quotas must be checked in Google Cloud. Counts report calls, not a misleading assumption that all calls cost the same units.

Video/channel requests batch 50 source IDs. Database writes batch 100 records; title cache lookup and clustering are batched. Jobs deduplicate source IDs, record search/read calls and failures, and reject overlapping ingestion. The MVP refreshes up to 750 recent stored videos and caps each scan at 1,000 unique videos; aggregate calculations use up to 2,000 recent records and 10,000 topic links. These limits bound work in a five-minute serverless job. Monitor job duration, sample coverage and quota as the channel set grows; split work into a durable queue for larger datasets.

Raw source snapshots, topic history, signal caches, clustering entries and source-grounded generations expire after 29 days. Stale unrefreshed video records are removed; unavailable/deleted videos found during refresh are removed and topic results recalculated. The independent retention schedule must stay enabled. Source-derived history is intentionally bounded rather than archived indefinitely. Derived-metric presentation and commercial usage should be reviewed against the current YouTube API agreement before public launch.

Official implementation references: [YouTube API overview](https://developers.google.com/youtube/v3/getting-started), [YouTube API policies](https://developers.google.com/youtube/terms/developer-policies), and [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client).

## Scoring and confidence

The deterministic score is a weighted sum, rounded once:

| Component | Default weight | Calculation |
| --- | ---: | --- |
| Trend velocity | 35% | Recent views/hour on a logarithmic scale plus observed acceleration; stale data reduces the component |
| Breakout strength | 25% | Mean normalized `25 × log2(1 + ratio)`, bounded 0–100 |
| Low competition | 20% | Inverse saturation from 72-hour upload count, established channels, frequency and normalized title overlap |
| Freshness | 10% | Exponential publication recency decay over seven days |
| Data confidence | 10% | Historical snapshot coverage, distinct channels and source freshness |

Live weights come from `app_config.score_weights`. The admin editor enforces a 100% total and can recalculate stored topics. The algorithm is a starting heuristic, not trained machine learning or a calibrated forecast. A high lifetime view count without recent gains contributes no velocity. Corrected/decreasing counters do not create negative views. Sparse baselines are labeled rather than made up.

Breakouts use age-matched recent-video medians when five peers exist, with a 3× median threshold. Otherwise a 2× subscriber threshold is used; hidden/zero subscribers produce no ratio. The latter can overstate small-channel performance and the collected GTA VI sample may not represent the channel’s whole output. No claim of a platform-wide baseline is made.

`CONFIRMED`, `ANALYSIS`, `RUMOR`, and `UNVERIFIED` describe **game-claim evidence**. They are separate from numeric analytics confidence. Ingestion defaults to UNVERIFIED and never automatically confirms a claim from a title. CONFIRMED rows require an official evidence URL in the schema. The source model includes authoritative-channel markers for a future curated official-evidence workflow; an official title alone is insufficient. Suggested content gaps are creative hypotheses, clearly separated from observed creator coverage.

## Research briefs without AI

Use **Download research brief** on a topic page or in Content Studio to save a UTF-8 `.txt` file. It includes the authorized topic summary, timestamp, measured analytics, claim classification, observed coverage, a clearly labeled suggested angle, and up to ten recent source videos. The final section provides space for editorial notes. Source titles remain unverified creator claims. Demo briefs are labeled synthetic and contain no fabricated YouTube links.

The download is assembled from the same plan-authorized data already rendered in the workspace. It makes no AI request, writes no database rows, and consumes no content-pack allowance. The file is a static copy; revisit the topic to check freshness. It does not include the Content Studio angle/format inputs or generate a script.

Content Studio shows an explicit unavailable state when the AI key or model is absent. Existing saved packs remain readable. Both generation buttons are disabled in that state, and the live API rejects missing provider configuration before reserving allowance. Demo template generation remains available under its existing limits. A configured provider still needs a successful live integration test; configuration presence is not a health check.
## OpenAI setup

The `.env.example` suggests `AI_MODEL=gpt-6-luna` for Content Studio. This model supports Responses API structured outputs; confirm that your API project can access it. There is no hard-coded production inference model. To activate live generation, set `OPENAI_API_KEY` and `AI_MODEL` in the server's environment (`.env.local` locally, and the hosting provider's server-side environment for deployment), then restart or redeploy the app. Never prefix the key with `NEXT_PUBLIC_` or commit it. The key alone does not enable demo AI generation: demo packs remain deterministic templates. First test in an isolated live configuration with an authorized test account: generate one pack and check the saved result, remaining allowance, provider errors, and API usage. Then set the hosting environment for public access. API generation may incur provider charges.

The server uses the official SDK, `responses.parse`, and a validated Content Pack schema. `store:false` is requested. Inputs include actual authorized topic analytics and bounded public-source metadata, not arbitrary browser-supplied analytics. External titles/descriptions are treated as untrusted data. The prompt forbids invented features, source URLs, certainty upgrades, and promised views.

For optional unmatched-topic classification, set `AI_CLUSTERING_ENABLED=true`. At most 30 unmatched titles go into one request per ingestion batch; only existing taxonomy slugs are accepted. Successful results are cached. If this optional call fails, deterministic rule assignments remain in place. Studio requests use the provider’s priority processing tier where supported; confirm model/tier availability and pricing in your account.

Successful live packs and their contexts are committed with quota usage in one PostgreSQL transaction. Pending reservations count against allowance, expire from allowance counting after ten minutes, and cannot be duplicated by request ID. Three requests per minute are permitted per account. Free weekly limits reset Monday UTC; paid monthly limits use calendar months UTC, intentionally independent of the billing anniversary. Recent saved packs are available in Content Studio for the 29-day retention window. Demo packs are browser-session examples and are not written to the live database.

Reference: [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Paddle setup

Current verified state and the precise Live activation procedure are in [subscription launch](docs/BILLING-LAUNCH.md). Sandbox billing requires a separate Supabase Auth/database project and `PADDLE_SANDBOX_SUPABASE_URL` exactly matching its URL. Do not point Sandbox billing at the production project. Apply migration `202610040008_atomic_billing.sql`; checkout holds and webhook updates are serialized and atomic. Current public checkout stays disabled until approved Live credentials are installed.

1. Start in Paddle sandbox. Create monthly USD prices for Creator $15, Pro $29, and Studio $59. Set the corresponding server `PADDLE_PRICE_*` values.
2. Set `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`. Align both `PADDLE_ENVIRONMENT` and `NEXT_PUBLIC_PADDLE_ENVIRONMENT` (`sandbox` or `production`). Configure the app billing URL as a permitted checkout destination.
3. Register `/api/webhooks/paddle` for subscription lifecycle events. The endpoint verifies HMAC-SHA256 over the exact raw body, checks the timestamp (five-minute tolerance), and deduplicates provider event IDs. Out-of-order events cannot overwrite newer entitlement state.
4. Paid access derives only from server-known price IDs and signed subscription events. Customer IDs are associated with the authenticated account on the server; browser-supplied plan/custom-data claims do not grant access. Canceled, paused, and past-due subscriptions lose paid entitlement according to recorded state.
5. Test checkout, renewal, failed payment, cancel-at-period-end, duplicate webhooks, and plan preview/confirmation in the sandbox before production. Plan changes replace the single base-price item and use provider-calculated immediate proration; the current MVP has no add-on products. Uncertain provider responses are not automatically retried to avoid duplicate financial actions.

For the optional **Founding Creator $49 first year**, create an annual Creator price (`PADDLE_PRICE_FOUNDING`) and a one-billing-period discount (`PADDLE_DISCOUNT_FOUNDING`) that brings the initial total to $49 before tax. Confirm the actual amount and renewal terms in Paddle. Set `app_config.founding_offer` to `{"enabled":true,"capacity":<actual capacity>,"price_first_year":49}` only when ready. Default capacity is zero and the offer is disabled. A serialized database reservation prevents overselling. One offer is allowed per account. Holds do not expire while a payment could still complete; an operator must verify cancellation before releasing abandoned holds. No scarcity counter is invented.

References: [Paddle signature verification](https://developer.paddle.com/webhooks/about/signature-verification/) and [subscription changes](https://developer.paddle.com/build/subscriptions/replace-products-prices-upgrade-downgrade/).

## Resend and legal configuration

Set `RESEND_API_KEY` and a verified `RESEND_FROM_EMAIL` to enable the onboarding welcome email. Email failure does not roll back a saved profile. Supabase handles authentication email separately; configure its production SMTP provider. Email topic alerts are not implemented and are labeled accordingly. Set `LEGAL_CONTACT_EMAIL` and have the public terms/privacy text reviewed for the operating entity and jurisdiction before taking real customers.

No Rockstar, GTA, Take-Two logos, characters, or copied brand artwork are used. The H/signal identity is original. The independent-platform disclaimer appears throughout the public and app surfaces.

## Environment variables

The complete list with descriptions is in `.env.example`. Only app origin, Supabase public connection values, and Paddle client initialization values use `NEXT_PUBLIC_`. YouTube, OpenAI, Resend, Paddle API/webhook secrets, admin allowlists, and service-role credentials stay server-side. Do not commit `.env.local` or real secrets. Missing providers produce explicit states rather than fabricated results.

## Deployment to Vercel

Import this `heistsignal` directory as the Vercel project root, select Next.js, install with `npm ci`, and build with `npm run build`. Set the production origin and secrets, apply all database migrations, configure Supabase redirect URLs and Paddle endpoints for that origin, and enable the scheduled jobs. Use `HEISTSIGNAL_MODE=live` for the real service. The repository includes `vercel.json` and is built for the Node-based Next.js runtime.

The current deployment is Render Free at https://heistsignal.online, backed by Supabase and hosted collection. Production AI generation and confirmed-email signup/recovery delivery have been verified. Vercel remains an alternative configuration, not the current hosting provider. Paddle application Sandbox integration passed in a separate test project; real payments require approved Live setup. See `docs/OPERATIONS.md` and `docs/BILLING-LAUNCH.md`; `SETUP-STATUS.md` contains historical states.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
# In another terminal while the app runs:
npm run test:http
```

Tests cover weights and score bounds, historical velocity, invalid snapshots, breakout fallbacks, competition, normalized clustering, generation allowance periods, webhook signature validation, trusted price mapping, and event ordering. An embedded PostgreSQL runtime applies the actual migrations and tests RLS, auth-trigger initialization, quota reservations, generation transactions, free daily topic selection, competitor/profile limits, founding capacity and webhook idempotency. HTTP smoke tests cover real routes, persistent demo cookies, account/profile inputs, sample generation limits and protected/CSRF-sensitive endpoints.

October 4 validation passed 154 application/database tests, 19 operations tests, typecheck/lint, production build and 41 HTTP checks. CI and Render release passed. Actual isolated Paddle delivery activated a new subscription and revoked canceled access; production signup/recovery email and AI generation have separate dated evidence in `docs/OPERATIONS.md`. Real Live payments and a monthly renewal remain unverified. `npm run security:dependencies` rejects runtime/unexpected findings and documents a narrowly bounded development-only advisory exception. Optional WebMCP tools share visible server actions; no supporting browser context was available for their contract validation.

## Code map and boundaries

```text
src/app/                 Routes, server page loading, APIs and metadata
src/components/          Product UI and reusable shadcn-style primitives
src/config/plans.ts      Plan prices, quotas and feature allowances
src/lib/scoring.ts       Pure explainable scoring, velocity and breakouts
src/lib/analyze.ts       Topic-level aggregate analysis
src/lib/clustering.ts    Normalization and deterministic taxonomy rules
src/lib/demo.ts          Synthetic source fixtures through the real analyzer
src/lib/jobs/            Central ingestion, batch clustering and recalculation
src/lib/youtube/         Official YouTube API boundary
src/lib/ai/              Structured generator, history, sample pack and batch classification
src/lib/billing/         Provider abstraction, prices, signatures and event schemas
src/lib/supabase/        Typed authenticated and service clients
src/types/               Domain and database types
supabase/migrations/     Tables, indexes, RLS and transactional RPCs
tests/                   Business, PostgreSQL and HTTP checks
```

Games and queries are modeled independently; the initial collector and topic taxonomy intentionally target GTA VI. Supporting another game means adding a game-specific query/taxonomy configuration and selecting that game in ingestion/UI, not rewriting the snapshot or scoring engine. Public `/trends/[topic]` pages are not exposed automatically: future editorial publication needs reviewed original analysis and an explicit public dataset, separate from private/user-specific research.

Known MVP limits: bounded centralized scans; no comprehensive channel backfill; uncalibrated deterministic scores; conservative rule/optional AI topic taxonomy; no verified official-footage evidence extractor; no guaranteed content-gap detection; no topic alert sender; no collaborative organization/seats; manual reconciliation of uncertain checkout outcomes; and pending Paddle Live approval/real payments. Keep the optional Founding offer disabled outside a separately verified release. Render Free and operator-PC backup availability do not provide continuous service or independent-device recovery guarantees.
