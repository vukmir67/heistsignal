# Free workspace status — October 2, 2026

## Available now

- Public HTTPS site on Render Free with Cloudflare DNS and Supabase authentication/database. Hosted collection does not require the owner's PC.
- Confirmed-email signup, dashboard, radar, source-linked research, competitors, profile settings and downloadable research briefs. Free limits and paid access rules remain in force.
- Content Studio AI is active on the hosted service. An owner-generated pack was saved, reopened and charged against the Free allowance on October 1. AI clustering is disabled. The restricted provider key needs rotation within its 30-day lifetime; see `OPERATIONS.md`.
- The YouTube API Services compliance review was completed September 30. Google's response said no further action was required at that time; it did not grant a quota increase or specific derived-metric approval.
- Hosted collection remains healthy in the October 2 read-only report: 36 successful jobs in 72 hours, ten topic signals with none older than 12 hours, and a largest collection gap of about two hours. After the first new collector cycle, 4,376 recent videos were present: 4,149 with at least three samples, 222 newly discovered with one, and five with two. One video was older than six hours. This measures coverage, not predictive accuracy.
- Password recovery uses confirmed email and a short-lived, session-bound reset grant. Paid checkout controls remain disabled while Paddle is unconfigured.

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
| Recovery email end to end | A live email reached the reset form in the requesting browser; security tests passed | A disposable account completes an actual password change and signs in; the owner's password must not be changed |
| Registration after hosting migration | Earlier confirmation-mail delivery was user reported | Confirm a new disposable account through a delivered email after the hosting cutover |
| Registrar contact | Namecheap rejects the old verification link as used or expired | Check current contact status in the authenticated registrar dashboard |
| Restore readiness | A fresh encrypted 48-table export and isolated restore drill passed after the migration; the scheduled task returned 0 and left no drill files/processes | Verify independent-device/key recovery and replacement-project Auth configuration; local backup tasks require an online signed-in PC |
| Provider account protection | Disposable-account application MFA lifecycle passed | Confirm owner and provider-account MFA without changing owner credentials in an unattended test |
| Commercial launch | Serbian operator disclosures and a source-based legal review exist; paid checkout is disabled | Resolve business/tax/transfer requirements, Paddle onboarding and complete sandbox billing lifecycle tests before enabling payments |
| Prediction quality | Collection health is measured | Calibrate scores against explicit outcome labels and a prospective observation window; the current coverage report does not prove accuracy |

Topic email alerts remain planned. Render Free can sleep, and free resource or SMTP allowances can limit availability. This is a working Free research workspace, not a certified or continuously available commercial service.
