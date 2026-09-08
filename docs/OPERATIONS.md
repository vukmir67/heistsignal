# Current operating state — 2026-09-09

The canonical application and Git repository are now `C:\Users\pc\Documents\ChatGPT\Heistsignal`. The previous application under `.codex/.chatgpt-projects/.../heistsignal` is preserved as an older copy. Do not use it for ongoing edits. `.redesign`, `brief-stage`, and `scripts-stage` are historical scratch directories, ignored by Git and excluded from checks. Secrets, build output, logs and dependency caches are ignored.

## Validation and CI

Use Node 24. Run `npm ci`, `npm run check`, `npm run build`, then `npm run test:http:auto`. The last command starts and stops an isolated loopback demo server. The GitHub Actions workflow runs these commands once this repository is hosted on GitHub. No remote repository has been created or published.

On this Windows network, set `$env:NODE_USE_SYSTEM_CA = '1'` in PowerShell before `npm ci`. A fresh lockfile installation succeeded with system certificate trust enabled; TLS verification stays enabled.

Fresh validation on 2026-09-09: 68 domain/database/feature tests, 12 operational tests, TypeScript, ESLint, production build and 33 HTTP checks passed after the clean install. The real Development auth flow also passed, and its temporary user was removed. The interactive server is launched from this checkout with `npm run dev`; logs are in ignored `.ops/dev.stdout.log` and `.ops/dev.stderr.log`.

`npm run test:auth:live` is an explicit Development integration test. It creates one temporary unconfirmed user via generateLink, verifies a real email token through the application callback, checks session cookies, onboarding, access protection, logout, subsequent login and reused-token failure, then deletes that test user. It sends no email and disables welcome email in its temporary server. On this Windows machine set `NODE_USE_SYSTEM_CA=1` before testing remote Auth. Never run this test against production.

## Collection

`npm run data:collect` reads ignored `.env.local`, requires explicit live mode, starts a temporary production server on a dynamically selected loopback port and reads authenticated job status. A successful build must already exist. The interactive server need not be running.

- Discovery is due after six hours without successful discovery. Otherwise collect snapshots.
- Recent attempts are skipped for 110 minutes, allowing tolerance for a two-hour scheduler cadence. Active jobs are not duplicated. Failed or uncertain requests are not automatically retried in the same run.
- AI clustering is explicitly disabled in the child server. Existing daily search limits and provider quotas apply.
- Output contains only status, timestamps and validated numeric summaries; no tokens or provider payloads.
- `npm run data:collect -- --status` reads scheduling state without collection.
- The Codex heartbeat runs every two hours and stays quiet on normal results. It reports failure, stale/empty data and recovery. It depends on the computer and Codex being available; this is not an always-on hosted scheduler.
- `npm run data:refresh` remains the manual snapshot helper for an already-running development server.

The first controlled discovery found a real provider response with missing `contentDetails.duration`, which previously failed the whole job. Missing duration is now stored as empty/unknown, without dropping the video or inventing a duration. The next discovery succeeded: 999 videos processed, 1,312 videos available to recalculation, 10 topics, 16 searches and 38 read requests. An immediate repeat correctly skipped collection as fresh.

## Analytics limits

Observations are sorted and deduplicated by timestamp; invalid counts and future observations are ignored. Acceleration uses actual elapsed intervals, including a midpoint observation during the first day of history. Missing comparison history or a zero baseline yields unknown momentum rather than a measured zero. Empty topics receive no opportunity score or confidence.

Scores remain heuristics, not calibrated forecasts. Mathematical tests and successful collection do not establish predictive value. Review several days of coverage and compare rankings against subsequent measured view growth before claiming calibration. Centralized scan limits still bound coverage.

## Registration and remaining email dependency

The callback supports existing PKCE codes and email token hashes. Failure redirects use no-store/no-referrer headers, and login explains unsuccessful confirmations. Real token-to-session verification passed without sending an email. Existing emails still use the current provider template.

`supabase/templates/confirmation.html` is ready to install once custom SMTP is configured. It follows the [Supabase server-side email template guidance](https://supabase.com/docs/guides/auth/auth-email-templates). Recovery tokens are not accepted by the signup callback.

Direct dashboard inspection confirmed that custom SMTP is disabled and editing email templates requires custom SMTP. The prepared template has **not** been applied remotely. External-recipient delivery is **not** verified. Complete this with an owned/verified sender domain, SMTP credentials, a permitted sender, matching Site URL/callback configuration and a real registration-email delivery test. Keep email confirmation enabled. This remains the blocker to public onboarding.

OpenAI, Paddle, Resend welcome email and public deployment remain deferred. No paid service was enabled. The application is not yet production-ready.
