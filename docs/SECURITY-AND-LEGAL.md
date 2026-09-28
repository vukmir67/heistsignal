# Security and legal review — September 28, 2026

This is an implementation and evidence record, not a certification, penetration-test report or promise of immunity from incidents or lawsuits. Public policy text was checked against the sources below. Jurisdiction, provider contracts and commercial disclosures still require operator/legal verification.

## Application controls

- Server-verified users must have confirmed email. Owner filters, existing plan enforcement and service-role-only business RPCs remain in place. Direct browser profile updates are removed so schema validation and plan checks cannot be bypassed.
- Auth cookies are explicitly HttpOnly, Secure in production, SameSite=Lax and path-scoped. Lax preserves confirmation and recovery entry from email. Recovery retains its short-lived, session-bound grant and Strict cookie. Existing cookie attributes update at the next issuance/refresh or login.
- Production administrator pages and actions require both the confirmed-email allowlist and a verified Supabase AAL2 session. `/mfa` provides TOTP setup and verification; setup requires the current password, and verification accepts only the provider's factors for that account. MFA recovery requires a separately verified operator procedure; password reset is not an MFA bypass.
- Every rendered page receives a fresh script nonce and strict-dynamic CSP; pages render dynamically and cannot be shared through a public cache. HTML uses no-transform to prevent CDN email rewriting from breaking React hydration. No production script unsafe-inline/unsafe-eval. Inline styles remain allowed for the current charts/UI; removing them needs a separate UI refactor. Development eval is confined to development.
- Object embeds, framing and base-URL injection are restricted; HSTS, nosniff, referrer and permissions headers are applied. Checkout frame/network sources are restricted to Paddle; enabled payment lifecycle compatibility still requires sandbox testing before activation.
- Mutating application routes require an exact permitted Origin and reject contradictory cross-site Fetch Metadata. JSON endpoints require application/json. Streamed bodies stop at 32 KiB (256 KiB for signed Paddle webhooks), including when Content-Length is absent. APIs and errors are no-store and provider exception details are not returned.
- PostgreSQL atomic request counters persist across replicas and restarts. Auth is capped globally at 120 requests/minute and at 10 attempts/action/email per 15 minutes. Other signed-in mutation endpoints allow 60 requests/user/path/minute; MFA allows five/user/minute. Identities use server-keyed digests, never plaintext emails. RPCs and counters cannot be called/read directly by browser roles. An unavailable protection database fails closed for protected requests.
- Forwarded IP headers are not trusted as identity. Provider Auth quotas still apply, but global/per-account limits are not a substitute for verified edge IP throttling and DDoS defenses. Distributed callers, direct Supabase Auth abuse and invalid/anonymous floods remain edge/provider concerns.
- Vitest is updated to the patched 4.1.11 line for GHSA-82fw-gwwq-j7x9. CI audits dependencies, runs a tracked-source secret check and has read-only GitHub permissions. Dependabot proposes weekly npm/Actions updates; merging them and reviewing advisories remain operational duties.

## Public information and consent

`/privacy`, `/terms`, `/cookies`, `/refunds` and `/security` share visible navigation and the supplied operator identity/contact (Ognjen Vukmir, vukoslav08@gmail.com). The follow-up adds the owner-confirmed address Filipa Višnjića 20, 22240 Šid, Serbia and natural-person status. No business registration, transfer certification or Google/Paddle approval has been invented. Policy revision `2026-09-28.1` distinguishes these changes from the original same-day release; a backward-compatible trigger preserves original evidence and records only matching published version pairs.

Registration requires an explicit policy checkbox and records the version in signup metadata. A database trigger records server-timestamped acceptance in an owner-readable table that browser roles cannot edit. This is evidence for new signups through the application, not proof of historical acceptance, direct provider signups or consent for unrelated marketing. Keep dated policy versions in Git; communicate material changes and request renewed agreement where required.

The privacy notice describes categories, purposes, legal bases, providers, international processing, retention, rights, complaint contacts, cookies and security limits. Refund terms preserve mandatory consumer remedies and do not assert that access automatically waives withdrawal rights. security.txt supplies a public reporting contact without promising a bounty or legal safe harbor.

## Operator work that cannot be established by changing source code

1. Operator country, public address and natural-person status are now confirmed by the owner. Business/tax registration and representative/DPO scope still need professional verification. `LEGAL-REVIEW.md` documents current Serbian-law/source findings and the unresolved commercial/transfer issues; checkout remains unavailable while providers are unconfigured.
2. Confirm the contact mailbox is monitored and use `DATA-OPERATIONS.md` for verified access/export/deletion requests. Include policy_acceptances in owned exports. Record requests/completion privately; do not export other accounts or shared raw YouTube data.
3. Current active-provider terms/DPA pages have now been reviewed and retained with a URL/date/digest manifest. `LEGAL-REVIEW.md` separates published incorporation from actual account-specific acceptance and unresolved Serbian transfer safeguards. Optional OpenAI/Paddle remain unconfigured. No signed professional opinion or complete transfer authorization is inferred.
4. Google acknowledged the YouTube review on September 28; approval is pending. Source-derived estimates and paid API-data uses remain an unresolved policy issue. A privacy notice or disclaimer does not grant permission. Follow Google's decision and suspend/adjust affected processing if required.
5. Protect provider, domain, email and repository operator accounts with MFA, least privilege and recovery codes held privately. Verify Supabase email confirmation, password/re-auth settings and Auth rate limits; restrict the YouTube key to its API. Do not revoke active keys until replacement and dependent schedulers are verified.
6. Verify Cloudflare/Render edge protections, exact proxy boundaries, direct-origin exposure and Supabase Auth anti-abuse controls. Add verified IP limits/challenges where appropriate. Do not claim WAF/DDoS coverage solely from application counters.
7. Supabase Free still has no user-restorable project backup plan. A restricted, DPAPI-protected AES-256-GCM native export and isolated restore of 48 persistent tables now passed counts, authorization, deletion reconciliation and expired-source cleanup. Limited Windows tasks refresh every six hours and prune hourly. Usable copies expire within 24 hours; offline PC/profile loss and replacement-project Auth migration remain limitations (`BACKUP-RESTORE.md`). No paid plan was purchased.
8. Actual application MFA enrollment/verification/re-login was completed against the real provider with a disposable confirmed account and a loopback-only admin allowlist; its exact account/factor was removed. This exposed/fixed the SDK verified-only factor-list bug. Independent scoped penetration testing, owner/provider-account factor recovery and actual delivered-email recovery/sign-up lifecycle remain separate verification before any certification claim.

## Incident response

Record the time an incident becomes known, affected systems/categories, evidence and decisions privately. Contain the affected path or credential, preserve minimal redacted evidence, verify scope and avoid exposing personal data in tickets/logs. Rotate credentials with controlled replacement and update hosted schedules/Vault if their secret changes. Revoke affected sessions through the provider when appropriate.

Assess harm to individuals promptly. Where GDPR applies, notify the competent authority without undue delay and, where feasible, within 72 hours unless the breach is unlikely to create risk; notify affected individuals without undue delay where high risk requires it. Applicable Serbian/provider rules must also be assessed. Incomplete information can be supplemented, and reasons for non-notification or delay must be documented. Do not automatically treat every technical alert as a reportable breach or conceal a reportable one.

Restore in isolation, reconcile deletions and run retention before enabling public reads. Record corrective actions and verify the incident is contained. Keep public communication factual and avoid unsupported claims about encryption, impact or complete safety.

## Validation record

Fill the final deployed revision and results in OPERATIONS.md after checks. `npm run check`, `npm run build` and `npm run test:http:auto` are required. `npm run security:check -- --history` checks currently configured secret values in tracked files/history and private-key markers; it is not a complete scanner for unknown, old or encoded credentials. `node scripts/security-audit.mjs` is a read-only aggregate production permission/retention probe with verified TLS, not a full policy or backup audit.

## Primary references

- [Next.js installed CSP and data-security guides](../node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md): nonce/dynamic rendering compatibility.
- [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa): enforce AAL2 on the server, not only in UI.
- [Vitest advisory](https://github.com/vitest-dev/vitest/security/advisories/GHSA-82fw-gwwq-j7x9): patched 4.1.11.
- [EDPB rights guidance](https://www.edpb.europa.eu/sme/be-compliant/respect-individuals-rights_en) and [breach guidance](https://www.edpb.europa.eu/sme/assess-the-risks/data-breaches_en).
- [Serbian Commissioner: controller duties](https://poverenik.rs/zastita-podataka/obaveze-rukovaoca/).
- [YouTube API policies](https://developers.google.com/youtube/terms/developer-policies) and [derived metrics](https://developers.google.com/youtube/terms/derived-metrics-policy).
- [Paddle Buyer Terms](https://www.paddle.com/legal/buyer-terms).
- [Cloudflare email obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/): no-transform prevents HTML rewriting.
