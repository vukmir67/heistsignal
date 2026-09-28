# Free workspace completion — September 28, 2026

## Available now

- Public HTTPS hosting on Render Free, Cloudflare DNS and Supabase database/authentication. The website and hosted collection do not require the owner's PC.
- Public signup with confirmed-email login; the owner reported successful confirmation-mail delivery September 26.
- Dashboard, radar, source-linked topic research, competitors, profile settings and plain-text research briefs. Plan limits remain enforced; paid-only workflows are unavailable to Free accounts.
- Hosted collection every two hours, discovery after six hours and independent hourly retention. September 28 read-only inspection found 14 successful application ingestion jobs in 72 hours, ten fresh topic signals and 2,019 recent videos. One source was stale over six hours; batch freshness is not universal.
- Password recovery implementation using the existing Supabase SMTP connection and PKCE callback. A verified recovery exchange issues a signed, session-bound ten-minute permission to change a password. Ordinary login sessions cannot use this endpoint. The newest reset link must be opened in the browser that requested it.
- Disabled paid checkout controls while Paddle is unconfigured, and an explicit AI-unavailable state with downloadable research briefs.

## Remaining verification and external dependencies

| Item | Current evidence | Next required result |
| --- | --- | --- |
| YouTube review | Submitted September 27; Google's September 28 email acknowledges project information and attachments and says review is in progress | Google's decision or requested amendments; no approval is claimed |
| Recovery email end to end | Supabase's saved reset template uses `ConfirmationURL`, compatible with the PKCE flow; automated security tests passed; delivery and a real password change have not been tested | Controlled account receives newest email, follows link in the requesting browser, updates password and signs in; never change the owner's password for QA |
| Registration after hosting migration | Prior successful signup is user-reported; no fresh signup was performed after cutover | Confirm a new disposable test account through an actually delivered email without disabling confirmation |
| Registrar contact | Historically unverified; no current verification evidence | Registrar dashboard confirms domain contact verification |
| Restore readiness | Existing migrations/retention tests; recovery procedure in `DATA-OPERATIONS.md` | Isolated restore drill and expired-data checks before restoring public access; backup coverage and provider retention must be documented |
| Hosted reliability | Successful observed cycles September 27–28 | Continued healthy cycles, quota and free-resource usage; idle cold starts remain a Free-plan limitation |

## Optional features outside the free launch

OpenAI drafting, paid subscriptions, founding offers and topic email alerts remain unavailable or planned. They are not required to use the currently available Free research workspace. Paid AI use requires a funded provider. Billing requires provider onboarding, legal/price configuration and sandbox lifecycle tests before activation. Do not promise these features as currently usable or enable a paid service to finish this checklist.

Render Free can sleep and has resource limits. Free SMTP allowances can restrict mail delivery. This is a working research MVP with outstanding verification and YouTube review, not a certified or continuously available commercial launch.
