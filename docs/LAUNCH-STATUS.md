# Free workspace status — October 4, 2026

## Available now

October 4 subscription follow-up supersedes the earlier pending Sandbox status below: application checkout, actual automatic Paddle lifecycle delivery, proration, cancellation, revocation and resubscription now passed in the separate `heistsignal-billing-test` project. Production migration eight is applied. Real revenue still requires Paddle Live approval/configuration. See [subscription launch](BILLING-LAUNCH.md) and [dependency security exception](DEPENDENCY-SECURITY.md); the earlier clean full audit is superseded by the bounded development-only exception.

- Public HTTPS site on Render Free with Cloudflare DNS and Supabase authentication/database. Hosted collection does not require the owner's PC.
- Confirmed-email signup, dashboard, radar, source-linked research, competitors, profile settings and downloadable research briefs. Free limits and paid access rules remain in force.
- Content Studio AI is active on the hosted service. An owner-generated pack was saved, reopened and charged against the Free allowance on October 1. AI clustering is disabled. The restricted provider key needs rotation within its 30-day lifetime; see `OPERATIONS.md`.
- The YouTube API Services compliance review was completed September 30. Google's response said no further action was required at that time; it did not grant a quota increase or specific derived-metric approval.
- Hosted collection remains healthy in the October 2 read-only report: 36 successful jobs in 72 hours, ten topic signals with none older than 12 hours, and a largest collection gap of about two hours. After the first new collector cycle, 4,376 recent videos were present: 4,149 with at least three samples, 222 newly discovered with one, and five with two. One video was older than six hours. This measures coverage, not predictive accuracy.
- Password recovery uses confirmed email and a short-lived, session-bound reset grant. Paid checkout controls remain disabled while Paddle is unconfigured.

## October 2 live verification and Paddle sandbox

- A new disposable account using an owner-controlled Gmail alias received the production confirmation email from `noreply@heistsignal.online`. Following its link completed confirmation, onboarding and an authenticated dashboard load. The recovery email also arrived and its link opened the short-lived reset form. The owner took over the password entry; a subsequent dashboard view was observed, but a fresh sign-out/sign-in with the new password has not yet been verified. Remove the disposable account after this check.
- Supabase Auth email confirmation remains enabled and custom SMTP is configured. This proves the two tested emails arrived; it does not establish a delivery rate across providers.
- Namecheap shows `heistsignal.online` active with privacy protection and an expiry of September 10, 2027. The account does not expose a clear verified-contact indicator in the pages inspected, so registrant-contact verification remains open. Its two-factor authentication was off when inspected; the owner was directed to enable an authenticator and retain recovery codes privately.
- The owner created and email-verified a separate Paddle **Sandbox** account. Three active SaaS products match the application catalog: Creator USD 15/month, Pro USD 29/month and Studio USD 59/month, each with quantity one and no trial. Paddle marked catalog setup complete. An API key expiring December 31, 2026 has only customer, transaction and subscription read/write plus customer-portal-session write permissions. A `test_` client token and the sandbox price IDs are saved only in ignored `.env.local`; a read-only API preflight confirmed the key can read the test customer, transaction and subscription lists. Do not copy sandbox values to Render or switch Paddle to live.
- `PADDLE_WEBHOOK_SECRET` remains unset, so `hasBillingProvider()` still disables checkout even in the local app. The current `.env.local` also points to the production Supabase project. A complete sandbox payment/webhook/cancellation test must use a separate database and Auth environment so it cannot create paid entitlements in production.
- A read-only aggregate preflight counted 202 signals across ten topics and 682 topic snapshots. Of the signals, 117 are at least 24 hours old. These are candidate observation records, not labeled outcomes or calibrated predictive accuracy.

## October 3 isolated Paddle checkout

- Paddle Sandbox accepted the default payment link at `https://heistsignal.online/billing`. An isolated local Paddle.js page opened a Creator checkout for a synthetic customer and completed it with Paddle's test card. The browser displayed checkout success; the Paddle API then returned a completed transaction and active subscription. No real payment or production application account was involved.
- The same sandbox subscription accepted an immediate Creator-to-Pro change. Paddle's preview showed USD 14.00 due immediately and USD 29.00 recurring; the API then reported the Pro price. A cancellation request for the next billing period left the subscription active with a scheduled cancellation. These checks exercised Paddle directly, not HeistSignal's webhook or entitlement code.
- The local application still has no `PADDLE_WEBHOOK_SECRET` and its Supabase connection targets production. Paid access remains disabled. An isolated Supabase database and Auth project is needed to verify the application webhook, entitlements, failed payments, renewals and revocation without altering production records.

## October 4 follow-up

- A fresh read-only collection report found 35 successful jobs and one failed job in the preceding 72 hours. The failed record was a previous worker marked timed out after two hours on October 3; subsequent collection recovered. The latest wave was about 1.1 hours old, no topic signal was older than 12 hours, and 4,326 of 4,563 recent videos had at least three samples. Two were older than six hours. This measures collection coverage, not predictive accuracy.
- A Paddle Sandbox customer portal session was created for the synthetic subscriber; the returned portal host was `sandbox-customer-portal.paddle.com`. A second isolated checkout used Paddle's documented declined test card. Its browser displayed the decline message; the API reported a retryable `ready` transaction and no subscription. This still does not test HeistSignal's webhook or entitlement handling.

## Work in this audit

- Update Next.js and its ESLint package to 16.3.6 and repair the development dependency tree. The dependency audit now reports no known findings.
- Refresh YouTube channel metadata daily rather than on every two-hour video scan, reducing read calls while retaining current video statistics.
- Enforce one current topic per video and reassign its link when classification changes. The database migration removes legacy duplicate links before adding the unique constraint.
- Complete only the Paddle checkout whose transaction created an active subscription, instead of completing every checkout for that customer. Paid checkout remains disabled pending provider onboarding and sandbox testing.

Migration `202610010007_collection_billing_integrity.sql` was applied October 2. Commit `087e61f` passed [GitHub CI run 37004254911](https://github.com/vukmir67/heistsignal/actions/runs/37004254911) and was deployed manually to Render as `dep-davpqpfavr4c73cvkgj0` (`Deploy succeeded | Live`). Render's webpack build and dependency audit passed. The post-migration read-only audit found 27/27 public tables protected by RLS, zero browser-executable privileged functions and no expired inspected source records. Signed-in production browser checks loaded the dashboard, a topic analysis and billing; paid checkout controls remained disabled and no application console error appeared. The homepage and dashboard had no horizontal overflow at 390, 768 and 1440 px; the mobile menu opened. The first scheduled collection using the new classification path finished successfully at 12:38 UTC: 2,200 selected videos, 2,198 snapshots, 47 YouTube read calls and zero videos assigned to multiple topics.

The local backup task initially returned exit code 1 because its newest encrypted copy predated the migration while the updated verifier required the new RPC. Two abandoned local restore clusters and four plaintext drill directories were found; the clusters were stopped and all four directories removed after exact-path and process checks. The backup tooling now bounds queries and child processes and retries drill cleanup. A new post-migration encrypted copy passed the 48-table isolated restore and authorization/retention checks. The actual scheduled backup wrapper was run again and returned 0, with no active drill process or remaining drill directory. This confirms same-machine restore mechanics; independent-device/key recovery remains open.

## Remaining verification and external dependencies

| Item | Current evidence | Next required result |
| --- | --- | --- |
| Recovery email end to end | Live reset email arrived; the owner used the reset page and a dashboard was later visible | Verify fresh password sign-in, then remove only the exact disposable account; the owner's primary password must not be changed |
| Registration after hosting migration | New disposable account confirmed through the delivered production email and reached the dashboard | Complete disposable-account cleanup after the recovery check |
| Registrar contact | Domain active; no explicit contact-verification status found in inspected Namecheap pages | Obtain an authoritative contact-verification status or resend/complete current verification if needed |
| Restore readiness | A fresh encrypted 48-table export and isolated restore drill passed after the migration; the scheduled task returned 0 and left no drill files/processes | Verify independent-device/key recovery and replacement-project Auth configuration; local backup tasks require an online signed-in PC |
| Provider account protection | Disposable-account application MFA lifecycle passed; Namecheap 2FA was off when inspected | Owner enables and confirms MFA for Namecheap and other provider accounts without sharing recovery secrets |
| Commercial launch | Paddle Sandbox catalog, completed checkout, declined checkout, customer portal, plan change and scheduled cancellation were verified directly with Paddle; paid checkout remains disabled | Provide isolated database/Auth, configure sandbox webhook and verify application entitlements, renewal, failed payment and revocation; resolve Serbian business/tax/transfer requirements before live onboarding |
| Prediction quality | Collection health and 202 signal records are measured | Define outcome labels and observe a prospective window before reporting calibration or accuracy |

Topic email alerts remain planned. Render Free can sleep, and free resource or SMTP allowances can limit availability. This is a working Free research workspace, not a certified or continuously available commercial service.
