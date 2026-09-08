# Live service setup — 2026-09-07

> Current state: see [2026-09-09 operations](docs/OPERATIONS.md). The application now lives in `C:\Users\pc\Documents\ChatGPT\Heistsignal`. Entries below are historical and may be superseded by that document.

## Completed

- Vercel account authenticated; project `vukmir/heistsignal` created and linked.
- Supabase Free resource `heistsignal-dev` provisioned in Frankfurt (`fra1`).
- Database connected to the Vercel **development** environment only.
- Three migrations applied successfully. All 25 public tables have RLS enabled.
- Service API can read the seeded game; anonymous API returns no game rows.
- Supabase email authentication enabled; automatic email confirmation disabled.
- Development app URL, live mode, and a random scheduler secret configured in Vercel.
- Local credentials pulled into ignored `.env.local`; no credentials in this document.
- Supabase Site URL set to `http://127.0.0.1:3000`, with exact allowed redirect `http://127.0.0.1:3000/auth/callback`.
- Live authentication smoke check passed: profile creation trigger, password login and session cookies, authenticated dashboard, anonymous redirect, and logout. The temporary confirmed test user was removed. No email was sent; email delivery and confirmation-link exchange still need testing.
- Local login page verified in the browser; development server restarted.
- Google Cloud project `HeistSignal` (`nice-particle-507911-i9`) created. YouTube Data API v3 enabled after explicit user approval of its terms; Google console confirms Enabled. Billing/free trial was not activated.
- API key `HeistSignal development YouTube` created with an API restriction to YouTube Data API v3 only. Saved as a Secret in Vercel Development and pulled into ignored `.env.local`. No application/IP restriction is set; the key is used only on the server.
- First live discovery completed successfully on 2026-09-07 (HTTP 200): 15 search calls, 27 read calls, 673 videos, 609 channels, 673 initial snapshots and 10 topics saved. No scored signals yet because this is the first measurement.

## Migration utility

Run `node scripts/migrate.mjs` from the application directory after pulling development environment variables. It applies migrations in one transaction, serializes concurrent runs, and records checksums in the private `heistsignal_ops` schema. A repeat run was verified to skip all three applied migrations.

Database TLS verifies the certificate and hostname using `supabase/prod-ca-2021.crt`, downloaded over HTTPS from Supabase's certificate distribution endpoint:
https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt

## Pending

- Configure deployed-domain redirects when a production domain exists; verify actual registration email delivery and confirmation-link exchange.
- Further spaced YouTube snapshots (at least a third measurement for acceleration) and an active scheduler. No recurring job is running on Vercel because the app is not deployed; existing cron schedules require Pro.
- OpenAI API key, model selection, and generation verification (API usage may incur charges).
- Resend sender domain and transactional email verification.
- Paddle sandbox account, products/prices, and webhook tests.
- Production deployment remains deferred at the user's request to prepare without payment. Existing Vercel cron schedules require Pro; the current account is Hobby. Production credentials are not configured.

No paid plan was activated. The database now contains two live YouTube measurements and 10 scored signals; acceleration still requires more history.

## Follow-up verification — 2026-09-07 16:28 UTC

- The local server was stopped. Restarted Next.js at `http://127.0.0.1:3000`; login returned HTTP 200 and was checked in the browser.
- The unauthenticated snapshot endpoint returned HTTP 401. An authenticated request using the local secret returned HTTP 200: 10 topics, 668 videos refreshed, 0 search calls and 27 read calls.
- Database job status is `success`; 668 new snapshots were recorded. There are now 668 videos, 609 channels, 1,336 snapshots, 10 topics and 10 signals. Five unavailable videos were removed by the existing refresh cleanup.
- Measurements were captured roughly 4 hours 56 minutes apart (first job 11:32 UTC, second 16:28 UTC). Signals are live (`is_demo=false`), with current scores 20–34. These are preliminary heuristic scores: `velocity_score` remains 0 and momentum is null because the analyzer requires at least three samples for that score component. Views gained and hourly rates are already measured.
- Supabase Auth settings independently verified `email_enabled=true`, `mailer_autoconfirm=false`: email confirmation remains required.
- Local Resend key/from, OpenAI key/model and Paddle key remain absent. Optional AI clustering is disabled. No provider charges were activated.
- Registration form prepared in the in-app browser with the user-provided test email. Password entry, signup submission, actual email receipt and callback/session verification remain pending. No registration email was sent in this follow-up yet. Open the confirmation link in the same browser that submitted signup so the PKCE verifier cookie is available.
- Domain ownership remains unanswered. Do not buy a domain or enable paid services.

### Email setup requirements

Supabase's default SMTP only sends to project team email addresses and is intended for limited testing. If the chosen test email is not a team member, custom SMTP is needed. Do not disable confirmation to bypass this limitation.

For Resend SMTP, first verify a domain the user already owns using the exact DNS records shown by Resend. Configure Supabase Auth SMTP with `smtp.resend.com`, port 465 (TLS), username `resend`, password from a Resend API key, and a sender on that verified domain. Keep all credentials private. Supabase SMTP and the app's `RESEND_API_KEY` / `RESEND_FROM_EMAIL` welcome-email configuration are separate setup steps; apply app variables to Development only.

Resend's `onboarding@resend.dev` test sender can only deliver to the Resend account owner's address; it is not general registration email delivery. Do not label a restricted test as production SMTP readiness.

After signup, verify: no session before confirmation, actual email arrives, confirmation callback reaches onboarding, authenticated dashboard displays real signals, then logout protects the dashboard again. Avoid repeated signup retries because of email rate limits.

References: https://supabase.com/docs/guides/auth/auth-smtp and https://resend.com/docs/send-with-smtp and https://resend.com/docs/knowledge-base/403-error-resend-dev-domain

## Registration confirmed — 2026-09-07

- User received a real Supabase registration email using their project-member address and opened its confirmation link. Admin API verified that the account's email is confirmed. Redirect initially reported a connection problem; its exact cause was not established. Automatic confirmation-to-session exchange remains unverified.
- User then signed in manually. Browser inspection verified the authenticated dashboard for the real free-plan account: 10 detected opportunities, three plan-authorized signals (scores 34, 34, 29), Limited data labels and Collecting momentum. No demo banner or synthetic fallback was used.
- Email delivery, email confirmation, and subsequent password login are now verified. Keep the real user account. The prior pending-registration note is superseded by this result.
- User believes they do not own a domain. Resend/custom SMTP remains unconfigured; the successful project-member email test does not establish delivery to arbitrary public users. No domain purchase or paid service is authorized.

## UI redesign and local restart — 2026-09-08

- Completed: light surfaces, dark typography, orange accents, new landing/public pricing, unified authentication/workspace UI, simplified dashboard/mobile tables, and expandable charts/source details.
- CSS 3D sculpture, pointer response, scroll animations, pause/play, and reduced-motion support are included. Synthetic public examples remain labeled demo; live scores are not invented.
- Prior redesign handoff reports 45 passing tests, 33 HTTP checks, typecheck, lint, production build, and desktop/mobile browser verification. The full suite was not rerun for this documentation-only follow-up.
- Restarted the active project at `http://127.0.0.1:3000/`. An initial Supabase Auth fetch failure prevented dashboard loading. Restarting with `NODE_USE_SYSTEM_CA=1` resolved the observed failure while preserving TLS verification. Keep that setting when starting Node in this Windows environment.
- Current checks: landing/pricing HTTP 200; browser navigation to pricing and pause/play worked. The authenticated dashboard loaded with the existing session: 10 detected topics and three authorized scores (34, 34, 29). The stale-scan warning reports data older than 12 hours. No ingestion job was triggered.
- The agent-browser CLI was unavailable; this follow-up used the Codex in-app browser. This was a focused browser/server check, not another full responsive or provider test pass.
- Elevated listener inspection confirmed port 3002 was unused; no demo process needed termination. Server logs: `C:\Users\pc\Documents\ChatGPT\Heistsignal\dev.stdout.log` and `dev.stderr.log`.
- The real user account and session were preserved. No logout, account removal, security changes, paid services, or deployment were performed.
- Active project: `C:\Users\pc\.codex\.chatgpt-projects\g-p-6a9c714073048191a034f677a02c2428\heistsignal`. Original UI backup: `C:\Users\pc\Documents\ChatGPT\Heistsignal\heistsignal-ui-before.zip`. The working folder's `.redesign/src` is stale; do not copy it over the active source.
- Next: collect visual feedback. SMTP/Resend, OpenAI, and Paddle sandbox remain deferred; future connections are Development only. Preserve RLS, email confirmation, TLS verification, secrets, and read-only sources.
## Local operations and third measurement — 2026-09-08

- Added `scripts/dev.mjs`: `npm run dev` starts the loopback Next.js server with system CA trust enabled by default on Windows. Restarted through this wrapper with no manually injected CA setting; the existing authenticated dashboard loaded successfully.
- Added `npm run data:refresh` and `--dry-run` for manual snapshots through the local authenticated endpoint. The helper restricts the destination to loopback, blocks redirects, prints only validated counts, and never retries uncertain jobs. Explicit demo mode and enabled AI clustering are rejected.
- Completed one Development refresh: 665 videos refreshed, 10 topics recalculated, 0 search calls, 27 read calls. This is the third spaced measurement; the existing ingestion pipeline performs unavailable-video cleanup and retention too.
- Browser verified fresh dashboard data with the existing session: scores 66, 60, 41; 51.9K views gained across available topics. The stale-scan warning disappeared. These remain heuristic research estimates, not calibrated predictions or game-claim confirmation.
- Fresh validation: typecheck, lint, 45 core tests, 6 operational tests, and production build passed. Dry-run configuration check and actual server restart also passed. No new full HTTP or responsive UI suite was run for these operational scripts.
- Manual collection is now repeatable, but no recurring scheduler was created. Public deployment, SMTP/Resend, OpenAI, and Paddle sandbox remain pending. No new paid service or plan was enabled; no security setting or user account was changed.
## Research brief export and generation availability — 2026-09-08

- Added plain-text research downloads to topic details and Content Studio, using only the topic data already authorized for the current plan. Includes snapshot date, research estimates, claim evidence classification, observed coverage, suggested angle labeled as a hypothesis, latest ten sources, and blank editorial notes.
- Demo briefs remain explicitly synthetic and do not link to invented YouTube uploads. Downloads do not call AI, consume generation allowance, or create database records. Studio angle/format inputs are not included in the research export.
- Missing AI key/model now produces a visible unavailable state in Studio. Generation controls are disabled; the live API checks configuration before creating a quota reservation. Saved packs remain accessible; demo generation retains its existing behavior.
- Browser verified actual download to the local Downloads folder for Weapon Carrying System and inspected its text/source URLs. Existing session and 3/3 allowance were preserved. Desktop and 390px mobile layouts were inspected; topic actions were stacked to prevent clipped labels. No browser console errors were reported during the check.
- Validation: 54 core/feature tests plus 6 operational tests, typecheck and lint passed. Production build passed before the final topic-action CSS adjustment; the final build is recorded below. Full HTTP smoke suite was not rerun in this follow-up.
- No provider connections, paid calls, deployment, security changes, or new ingestion were performed. Scheduler, SMTP/Resend, OpenAI and Paddle setup remain deferred.- Final production build after the mobile topic-action CSS fix: passed.
