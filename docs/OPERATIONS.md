# Current operating state — 2026-09-28

## Free workspace completion audit — September 28

See `LAUNCH-STATUS.md` for the current completion checklist and `DATA-OPERATIONS.md` for verified-account data requests and a database-restore procedure. These procedures were prepared without deleting accounts or creating a database backup; a restore drill and provider backup policy remain unverified.

At 15:55 UTC, read-only inspection found 14 successful ingestion jobs in 72 hours, latest source observations at 14:37 UTC, ten topic signals with none stale over 12 hours, and 2,019 recent videos (1,781 with three or more samples, 238 with two, one stale over six hours). Cron dispatch succeeded at 14:37 UTC and hourly retention succeeded at 15:17 UTC. No manual ingestion was triggered. The quality report previously attributed an entire historical gap to its last-72-hour field; it now clips gaps to that window and includes current staleness. Four isolated SQL tests cover clipping, current gaps, an entirely stale window and absent observations.

The owner supplied Google's September 28 email acknowledging the YouTube submission's project information and attachments and stating the review is in progress. No additional information was requested; no approval is claimed.

Password recovery adds `/forgot-password`, `/reset-password` and `/api/auth/recovery` using the existing Supabase SMTP connection. The saved recovery email template was inspected in the dashboard and uses `ConfirmationURL`; no template or authentication security setting was changed. The request targets the existing allowlisted `/auth/callback`. Supabase's verified PKCE recovery result issues an HttpOnly, signed, session-bound ten-minute grant; a normal login or caller-supplied recovery flag cannot issue one. The password-update endpoint validates the remote user and the grant and clears the cookie after success. Links must be opened in the requesting browser. One live reset email arrived in the owner's Gmail September 28 at 18:11 Europe/Belgrade; its link reached `/reset-password` in the requesting Chrome session. The owner's password was not entered or changed. A subsequent authenticated dashboard read showed ten topics and three Free-visible signals, with no application console errors; existing Chrome-extension warnings were excluded.

Commit `36935ae` was pushed to `codex/render-free-hosting` and manually deployed on the existing Free Render service as `dep-dat92c942hec73807j80`. Render reported `Deploy succeeded | Live`. A read-only audit at 16:11 UTC found zero expired video/topic snapshots, video rows, signal wrappers, content-generation wrappers or clustering entries and zero public application tables without RLS. These counts do not audit all authorization policies or backups. Supabase's backup dashboard confirmed that Free does not include project backups; no upgrade or database backup was created. The temporary local demo server was stopped after QA.

Registrar follow-up: the owner's September 10 domain-contact email was located through a narrowly scoped Gmail search. Namecheap rejects its old verification link and says it may already be used or expired; no current verified status can be inferred. The domain-management page requires login, so no contact settings were changed. The live domain and HTTP/www redirects continued returning the canonical HTTPS site successfully.

Validation: `npm run check` passed outside the restricted Windows sandbox (93 application/database/SQL tests and 12 operations tests; two pre-existing warnings in ignored helpers). `npm run build` and all 35 `npm run test:http:auto` checks passed. Local demo browser QA checked recovery/login navigation and disabled demo controls at 390, 768 and 1440 px with no horizontal overflow or observed console errors. Shared animation/accessibility fallbacks were retained; reduced-motion emulation and email-to-password-change end-to-end were not run. The callback also passes an optional `sb_flow_id` to the installed SDK while retaining compatibility with existing code-only links. Deployment verification is recorded below when complete.

## Free cloud migration — completed September 27

The current live source was preserved in commit `b9e0660` on `codex/render-free-hosting` and pushed to the existing private repository. Render service `srv-das2hhvavr4c738o32ag` was created on Free compute in Frankfurt, with automatic deployments disabled. Its first deployment `dep-das2hinavr4c738o34l0` built successfully and became live on September 26 at 20:20 UTC at https://heistsignal.onrender.com.

Build command: `npm ci --include=dev && npm run build -- --webpack`. Start command: `node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port $PORT`. Node 24, explicit live mode, canonical public origin, disabled AI clustering and the existing search limit were configured. With explicit owner approval, only the Supabase connection/API keys, YouTube API key and collector secret were copied individually to Render environment variables. No secrets were added to Git; database passwords, unrelated credentials and optional provider keys were not copied.

Initial remote checks passed: homepage and login returned 200, anonymous dashboard redirected to login, and authenticated read-only collector status returned 200 with the existing database job state.

Both apex and www CNAME records now target `heistsignal.onrender.com`. With explicit approval, Cloudflare proxying was temporarily disabled for certificate issuance, then restored for both records. Render verified both domains. HTTPS requests to both names passed certificate validation; www redirects to the canonical apex, and HTTP redirects to HTTPS. Mail records were preserved. Render billing showed Hobby, no card on file, one of two included custom domains, and current/projected charges of $0.

Supabase pg_net was enabled and the existing collector secret stored in Vault as `heistsignal_collector_secret`. `supabase/operations/schedule-collection.sql` installs the active `heistsignal-collection-two-hourly` job at minute 37 of every even UTC hour. It applies the existing 110-minute spacing and six-hour discovery policy, calls Render directly with a six-minute timeout, and does not retry uncertain requests. The hosted read-only status probe returned 200. A manually dispatched first due cycle completed successfully on September 27, 13:15:16–13:15:50 UTC; pg_net returned 200 and the application job recorded success. Scheduled collection runs completed at 16:37 and 18:37 UTC, confirmed by read-only cron history and application status. Continue monitoring later runs; two scheduled successes do not establish ongoing uptime. Existing hourly retention is unchanged; the local Codex collector remains paused. The hourly retention job was active and its latest run succeeded at 18:17 UTC.

The Windows `HeistSignal Domain Host` task is disabled. Both tracked local production processes (app and tunnel) were stopped after checking PID/start-time identity. With these processes stopped, homepage/login returned 200 with the Render origin header, anonymous dashboard redirected to login, and the existing signed-in settings page successfully reloaded with the saved profile and database/YouTube connections. No new signup email or payment was sent during cutover. Render Free sleeps when idle and has resource limits; it is not guaranteed uninterrupted hosting.

The YouTube Data API Services audit form was submitted on September 27 under `vukoslav08@gmail.com`. Google displayed “Your email has been sent” and “Thank you for submitting the YouTube API Services Form.” The submission included the live site, privacy/terms and dashboard screenshots, requested review of derived metrics, and selected no change to the default 10,000-unit daily quota. This is submission confirmation, not policy approval; monitor the contact mailbox for Google's response.

Final free-workspace verification on September 27: the live apex returned 200 over HTTPS, and HTTP and www reached the canonical HTTPS URL. The old Windows `HeistSignal Domain Host` task remained disabled. At 18:39 UTC, the read-only quality report found 1,168 recent videos with at least three samples and none stale over six hours. Its one stale topic signal is `jason-properties`, last updated September 10 with zero videos published in the last seven days; the application's seven-day signal query excludes it from the live radar. Browser checks covered the signed-in dashboard, mobile radar search, mobile signup layout, and tablet/desktop landing page at 390, 768, and 1440 px without horizontal overflow or observed console errors. The mobile navigation drawer opened and exposed the expected routes. No new production account, payment, or content generation was created. `npm run check` passed after running outside the restricted sandbox (79 application tests, 12 operations tests; two existing warnings in ignored `.ops` helpers), followed by `npm run build` and all 33 `npm run test:http:auto` checks. Approval for derived metrics, longer-run hosted reliability, a fresh production signup email, and end-to-end paid/AI flows remain unverified.

The live billing page previously showed enabled paid-plan checkout buttons while Paddle was unconfigured. Commit `9673921` requires complete server, webhook, client and price configuration before enabling those controls, and aligns the Settings connection label with the same readiness check. It was pushed to `codex/render-free-hosting` and manually deployed as `dep-dasmg8g473hc738vviag`; Render reported Live. Signed-in production QA confirmed the new notice and three disabled “Coming soon” buttons, no browser console errors, and an intact dashboard with nine detected topics and three Free-visible signals. No purchase was attempted. The local demo server used for responsive QA was stopped afterward.

Rollback: pause the hosted collection job using the SQL file's comment, restore the apex CNAME to `97114f73-5008-477d-8004-62b0f387b2f7.cfargotunnel.com` with proxying enabled and www to the apex, re-enable the named Windows task, and run the existing domain launcher. This again requires the PC to remain on. Keep the cloud collector paused while restoring local collection to avoid competing schedulers.

## User-flow and collection check — September 26

The owner previously confirmed delivery of the new-account confirmation email and successful entry through its confirmation link. This is user-reported end-to-end verification; the earlier pending-delivery notes below describe historical setup.

Today's signed-in browser check verified dashboard, radar, saved ideas and settings navigation on the live Free account. Saved ideas correctly shows the Creator-plan requirement. The dashboard/radar show no eligible signals, rather than substituting demo data. Populated filtering, topic saving and a fresh onboarding submission were not verified in this check.

The initial read-only quality report showed the last collection on September 10 and all ten stored signals stale. The existing `heistsignal-prikupljanje-podataka` automation is PAUSED; it was not resumed. One controlled discovery completed successfully on September 26 at approximately 20:05 UTC, discovering 672 videos with 16 searches and 27 read calls. The follow-up report confirmed all 672 recent videos have one fresh sample and none are stale over six hours. No topics were recalculated because a second observation is required; ten historical signals remain stale. A later, spaced snapshot cycle is needed, not an immediate repeat.

Validation: typecheck passed; lint completed with two existing unused-import warnings in ignored `.ops` helpers. All 79 application/database tests and 12 operations tests passed after rerunning outside the sandbox to resolve esbuild filesystem access. All 33 isolated demo HTTP checks passed. No application code or production build was changed by this check.

## Public redesign release — September 16

The dark cinematic redesign is published at https://heistsignal.online. The canonical checkout was built with its existing live configuration and public origin using `npm run build -- --webpack`. The tracked application process was restarted on loopback port 3001 using the existing domain launcher; the existing Cloudflare tunnel was kept running. No dependencies, provider settings, routes, or database schema were changed by this release.

Current build: `ssZRipyNb4jTlTb5bwIF3`. Previous build: `ddEwcOhvtwKWnPJNtZtdS`. A rollback copy of the previous production output, excluding disposable cache/dev output, is retained at `C:/Users/pc/Documents/Codex/2026-09-09/referenced-chatgpt-conversation-this-is-an/work/release-backup-20260916-204934`.

Public HTTPS browser checks confirmed the new homepage, dark styles and demo-labeled signal preview. Homepage, pricing, login, signup, privacy and terms returned 200. Anonymous dashboard and radar requests redirected to login. The homepage at 390 px had no horizontal overflow and the sculpture used its static mobile fallback. Homepage and login had no browser console warnings/errors; the app startup error log was empty. All 33 HTTP smoke checks also passed against a separate local demo instance of the new production build. No registration email, real sign-in transaction or payment was performed during release verification.

## Registration email setup — September 15

With explicit owner approval, three Resend records were added in Cloudflare: TXT `resend._domainkey` with the provider's public DKIM key, TXT `send` with `v=spf1 include:amazonses.com ~all`, and MX `send` targeting `feedback-smtp.eu-west-1.amazonses.com` at priority 10. All three resolve through DNS. Existing apex mail records and web routing were preserved. Resend now reports the domain Verified.

With explicit owner approval, the `HeistSignal Supabase SMTP` key was created with Sending access restricted to `heistsignal.online` and stored in Supabase SMTP. Custom SMTP was saved and confirmed enabled after reload, with sender `noreply@heistsignal.online`, name `HeistSignal`, host `smtp.resend.com`, port 465 and username `resend`. The confirmation template from `supabase/templates/confirmation.html` was installed with subject `Confirm your HeistSignal account`. Real registration-email delivery remains to be tested. No email was sent or paid plan activated during this setup.

## Domain access

The owner purchased `heistsignal.online` and authorized its setup. The canonical URL is https://heistsignal.online. Namecheap now delegates DNS to `lia.ns.cloudflare.com` and `robert.ns.cloudflare.com`; Cloudflare Free provides an active Universal SSL certificate. The proxied apex CNAME targets the named tunnel `heistsignal-pc` (`97114f73-5008-477d-8004-62b0f387b2f7.cfargotunnel.com`). The old Vercel A/CNAME destinations were replaced; Vercel still has no deployment. The `www` CNAME targets the apex and an active Cloudflare rule redirects that hostname to the canonical HTTPS URL, preserving path and query. Always Use HTTPS is enabled.

The tunnel maps only `heistsignal.online` to the production Next.js server at `http://127.0.0.1:3001`. It does not open inbound router ports. The current user's Windows task `HeistSignal Domain Host` runs `scripts/start-domain.ps1` at logon with limited privileges and hidden windows. A manual task execution returned exit code 0. It starts missing app/tunnel processes and recognizes existing instances by PID and start time. This is a logon launcher, not continuous crash monitoring. The computer must stay awake, online and logged in; no uptime guarantee is implied.

Tunnel credentials are encrypted for this Windows user using DPAPI in ignored `.ops/domain-tunnel-token.xml`; they are passed to cloudflared through the child environment, not command-line arguments. Ignored `.ops/domain-runtime.json` records process identities. Logs are in `.ops/domain*.log`. Run `powershell.exe -NoProfile -File scripts/start-domain.ps1` as the same Windows user to start missing processes manually. Disable the named Windows task before intentionally keeping the app offline. Rebuild only after stopping the tracked app process, then run the launcher again; keep the tunnel running. Do not copy the credential to documentation or Git.

Local `.env.local` now has `NEXT_PUBLIC_APP_URL=https://heistsignal.online`; the successful production build uses that URL for metadata and sitemap. The public server also sets `APP_ORIGIN` to it. AI clustering remains disabled. Supabase project `ksbszvrvgrajgufjuels` has Site URL `https://heistsignal.online` and the exact allowed redirect `https://heistsignal.online/auth/callback`; the existing loopback callback is retained.

At approximately 19:27 UTC on September 14, public homepage/privacy/terms returned 200 over verified HTTPS. HTTP and `www` redirected to canonical HTTPS with path/query preserved. A real temporary Development account test through the public domain verified the allowed redirect, unconfirmed-login rejection, token confirmation, session cookies, onboarding, dashboard, admin/origin protection, logout, password login and reused-token rejection. The temporary account was removed; no email was sent. Production build/TypeScript passed. This does not verify email delivery, collection freshness or YouTube approval.

Remaining: custom SMTP and registration-email delivery (Resend credentials absent; dashboard login required), full-feature YouTube reviewer credentials/screenshots, and registrar contact verification. Namecheap showed an unverified registrant email earlier in this session; its login expired before a final recheck. Public review access is working, but product launch, billing and YouTube submission remain unfinished. No paid service was enabled.

## Historical operations — September 9–10

## YouTube review preparation

Follow-up verification: the hourly job completed successfully on 2026-09-09 at 18:17 UTC (20:17 Europe/Belgrade). Migration `202609090004_embedded_retention.sql` is applied and makes cleanup inspect nested source `captured_at` and `updated_at` fields in signal analytics and content-generation inputs, so copying source statistics into a newer wrapper does not reset their retention window. Publication dates do not trigger expiry; malformed source timestamps fail closed. All 75 application/database tests, type checking and lint passed. This does not audit backups or authorize derived metrics.

See `docs/YOUTUBE-REVIEW.md` for the unsubmitted application draft, operator details and remaining review evidence. The local privacy contact is configured from owner-supplied details. Workspace estimates are now explicitly distinguished from YouTube metrics, and terms explicitly bind users to YouTube's terms. These changes do not constitute YouTube approval.

`supabase/operations/schedule-retention.sql` prepares independent hourly cleanup in Supabase. Remote activation succeeded after owner reauthorization. Job heistsignal-retention-hourly is active at minute 17 of each hour, with a 120-second statement timeout; the schedule and a manual execution were verified. Scheduled execution was confirmed successful at 18:17 UTC on 2026-09-09. Existing collection-triggered cleanup remains as a fallback. This is not approval for derived metrics. Owner later authorized temporary external review access; see docs/YOUTUBE-REVIEW.md for the active-session URL and limitations.

The canonical application and Git repository are now `C:\Users\pc\Documents\ChatGPT\Heistsignal`. The previous application under `.codex/.chatgpt-projects/.../heistsignal` is preserved as an older copy. Do not use it for ongoing edits. `.redesign`, `brief-stage`, and `scripts-stage` are historical scratch directories, ignored by Git and excluded from checks. Secrets, build output, logs and dependency caches are ignored.

## Validation and CI

Use Node 24. Run `npm ci`, `npm run check`, `npm run build`, then `npm run test:http:auto`. The last command starts and stops an isolated loopback demo server. The private repository is [vukmir67/heistsignal](https://github.com/vukmir67/heistsignal), with GitHub Actions on pushes and pull requests. CI explicitly uses demo mode and a matching canonical origin for its build and HTTP requests; it needs no Development secrets.

On this Windows network, set `$env:NODE_USE_SYSTEM_CA = '1'` in PowerShell before `npm ci`. A fresh lockfile installation succeeded with system certificate trust enabled; TLS verification stays enabled.

Fresh validation on 2026-09-09: 68 domain/database/feature tests, 12 operational tests, TypeScript, ESLint, production build and 33 HTTP checks passed after the clean install. The real Development auth flow also passed, and its temporary user was removed. The interactive server is launched from this checkout with `npm run dev`; logs are in ignored `.ops/dev.stdout.log` and `.ops/dev.stderr.log`.

`npm run test:auth:live` is an explicit Development integration test. It creates one temporary unconfirmed user via generateLink, verifies a real email token through the application callback, checks session cookies, onboarding, access protection, logout, subsequent login and reused-token failure, then deletes that test user. It sends no email and disables welcome email in its temporary server. On this Windows machine set `NODE_USE_SYSTEM_CA=1` before testing remote Auth. Never run this test against production.

## Collection

`npm run data:collect` reads ignored `.env.local`, requires explicit live mode, starts a temporary production server on a dynamically selected loopback port and reads authenticated job status. A successful build must already exist. The interactive server need not be running.

- Discovery is due after six hours without successful discovery. Otherwise collect snapshots.
- Recent attempts are skipped for 110 minutes, allowing tolerance for a two-hour scheduler cadence. Active jobs are not duplicated. Failed or uncertain requests are not automatically retried in the same run.
- AI clustering is explicitly disabled in the child server. Existing daily search limits and provider quotas apply.
- Snapshot batches now prioritize up to 2,500 existing videos, oldest updated_at first with ID tie-breaking. Discovery reserves up to 250 slots for new IDs and prioritizes up to 2,250 existing sources. Database reads paginate in pages of at most 1,000. A rolling 24-hour collector budget of 900 read calls reduces capacity when needed, reserving two reads per 50 selected videos for video details and worst-case distinct channels. The configured search limit remains 90; no quota increase was requested. Recalculation now pages through all eligible video records and topic links instead of truncating at 2,000 videos / 10,000 links. Computer availability and growing source counts still bound coverage.
- Output contains only status, timestamps and validated numeric summaries; no tokens or provider payloads.
- `npm run data:collect -- --status` reads scheduling state without collection.
- The Codex heartbeat runs every two hours and stays quiet on normal results. It reports failure, stale/empty data and recovery. It depends on the computer and Codex being available; this is not an always-on hosted scheduler.
- `npm run data:refresh` remains the manual snapshot helper for an already-running development server.

The first controlled discovery found a real provider response with missing `contentDetails.duration`, which previously failed the whole job. Missing duration is now stored as empty/unknown, without dropping the video or inventing a duration. The next discovery succeeded: 999 videos processed, 1,312 videos available to recalculation, 10 topics, 16 searches and 38 read requests. An immediate repeat correctly skipped collection as fresh.

## Analytics limits

Observations are sorted and deduplicated by timestamp; invalid counts and future observations are ignored. Acceleration uses actual elapsed intervals, including a midpoint observation during the first day of history. Missing comparison history or a zero baseline yields unknown momentum rather than a measured zero. Empty topics receive no opportunity score or confidence.

Scores remain heuristics, not calibrated forecasts. Mathematical tests and successful collection do not establish predictive value. Review several days of coverage and compare rankings against subsequent measured view growth before claiming calibration. Centralized scan limits still bound coverage.

Run `npm run data:quality` for a read-only aggregate report. It uses a PostgreSQL read-only transaction, verifies TLS and reports collection waves, gaps, recent-video coverage and stale topics without reading account details. On 2026-09-09, four waves span approximately 35 hours, with a nearly 20-hour historical gap. Of 1,312 recent videos, 665 have at least three samples and 647 have one; 313 have not been refreshed in six hours. All 10 topic signals are less than 12 hours old. These are collection-health observations, not a validation of predictive accuracy. Avoid comparing scores across the 2026-09-09 scoring correction as if the formula were unchanged.

## Registration and remaining email dependency

The callback supports existing PKCE codes and email token hashes. Failure redirects use no-store/no-referrer headers, and login explains unsuccessful confirmations. Real token-to-session verification passed without sending an email. Existing emails still use the current provider template.

`supabase/templates/confirmation.html` is ready to install once custom SMTP is configured. It follows the [Supabase server-side email template guidance](https://supabase.com/docs/guides/auth/auth-email-templates). Recovery tokens are not accepted by the signup callback.

Direct dashboard inspection confirmed that custom SMTP is disabled and editing email templates requires custom SMTP. The prepared template has **not** been applied remotely. External-recipient delivery is **not** verified. Complete this with an owned/verified sender domain, SMTP credentials, a permitted sender, matching Site URL/callback configuration and a real registration-email delivery test. Keep email confirmation enabled. This remains the blocker to public onboarding.

On 2026-09-09 the user confirmed they do not own a domain. No domain purchase, SMTP activation or email sending has been performed.

OpenAI, Paddle, Resend welcome email and public deployment remain deferred. No paid service was enabled. The application is not yet production-ready.
## Coverage repair and access verification — 2026-09-10

At 19:42 UTC, 1,131 of 2,124 recent videos had observations older than six hours. Job history showed discovery runs at 13:35 and 19:37 UTC with no snapshot run between them; the preceding run was on September 9 at 19:38 UTC. The active Codex automation still specifies a two-hour cadence, so configured cadence must not be reported as actual execution. The former 750-existing-video batch limit compounded missed runs.

After the pagination/capacity correction, one controlled manual snapshot run succeeded from 19:45:38 to 19:46:24 UTC: 2,120 videos refreshed, 10 topics recalculated, zero searches and 78 reads. The 19:46:37 UTC read-only report found 2,120 recent videos, zero stale-over-six-hour sources, zero missing samples, and zero stale topics. This verifies current coverage recovery, not future uptime or predictive accuracy. No failed collection was retried. AI clustering remained disabled.

Validation: 79 application/database tests, 12 operational tests, 33 HTTP checks, typecheck, lint and production build passed. The test runner required execution outside the Windows sandbox because esbuild could not access a parent directory.

The production server is running at http://127.0.0.1:3000 from this checkout. Homepage, privacy and terms returned 200; anonymous dashboard access returned a login redirect. The prior temporary public URL was unavailable during checking. Automatic approval review rejected restarting the Cloudflare tunnel because the service to be exposed on port 3001 and its payload were not sufficiently verified; no new public tunnel was started. Durable public access, reviewer credentials and external auth callback verification remain incomplete. No YouTube submission or paid service activation occurred. OpenAI key and model are still absent.
