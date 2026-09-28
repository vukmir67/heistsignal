# Free workspace completion — September 28, 2026

## Available now

- Public HTTPS hosting on Render Free, Cloudflare DNS and Supabase database/authentication. The website and hosted collection do not require the owner's PC.
- Public signup with confirmed-email login; the owner reported successful confirmation-mail delivery September 26.
- Dashboard, radar, source-linked topic research, competitors, profile settings and plain-text research briefs. Plan limits remain enforced; paid-only workflows are unavailable to Free accounts.
- Hosted collection every two hours, discovery after six hours and independent hourly retention. September 28 read-only inspection found 14 successful application ingestion jobs in 72 hours, ten fresh topic signals and 2,019 recent videos. One source was stale over six hours; batch freshness is not universal.
- Password recovery implementation using the existing Supabase SMTP connection and PKCE callback. A verified recovery exchange issues a signed, session-bound ten-minute permission to change a password. Ordinary login sessions cannot use this endpoint. The newest reset link must be opened in the browser that requested it.
- Disabled paid checkout controls while Paddle is unconfigured, and an explicit AI-unavailable state with downloadable research briefs.

## Remaining verification and external dependencies

The September 28 follow-up added operator-confirmed Serbian address/natural-person disclosures, a documented current provider-terms/legal review (`LEGAL-REVIEW.md`), an encrypted native backup/restore drill (`BACKUP-RESTORE.md`) and a successful disposable-account real-provider application MFA lifecycle. These do not establish legal certification, business registration, account-specific signed-contract evidence, complete transfer safeguards, owner/provider-account MFA or independent penetration testing. Those external matters remain explicit.

| Item | Current evidence | Next required result |
| --- | --- | --- |
| YouTube review | Submitted September 27; Google's September 28 email acknowledges project information and attachments and says review is in progress | Google's decision or requested amendments; no approval is claimed |
| Recovery email end to end | One live email was received September 28, and its link successfully reached the reset form in the requesting browser; automated security tests passed | A disposable account completes an actual password change and signs in; the owner's password was not changed |
| Registration after hosting migration | Prior successful signup is user-reported; no fresh signup was performed after cutover | Confirm a new disposable test account through an actually delivered email without disabling confirmation |
| Registrar contact | September 10 verification email found; Namecheap now rejects its link as already used or expired; management requires a login | Registrar dashboard confirms contact verification or issues a fresh verification link; expired-link output does not establish which state applies |
| Restore readiness | Encrypted 48-table native export/restore, exact counts, RLS, deletion reconciliation and expired-source cleanup passed; limited Windows tasks refresh every six hours and prune hourly | Verify second-device/key recovery and replacement-project Auth/configuration before claiming full disaster recovery; current copies expire within 24 hours and tasks require an online logged-in PC |
| Hosted reliability | Successful observed cycles September 27–28 | Continued healthy cycles, quota and free-resource usage; idle cold starts remain a Free-plan limitation |

## Optional features outside the free launch

OpenAI drafting, paid subscriptions, founding offers and topic email alerts remain unavailable or planned. They are not required to use the currently available Free research workspace. Paid AI use requires a funded provider. Billing requires provider onboarding, legal/price configuration and sandbox lifecycle tests before activation. Do not promise these features as currently usable or enable a paid service to finish this checklist.

Render Free can sleep and has resource limits. Free SMTP allowances can restrict mail delivery. This is a working research MVP with outstanding verification and YouTube review, not a certified or continuously available commercial launch.
