# YouTube API review preparation — 2026-09-09

## Final review response — September 30, 2026

Verified in the existing Gmail thread on October 1: YouTube API Services replied September 30 at 09:15 (mailbox display time) that it had completed the HeistSignal API client compliance review and required no further action at that time. Google noted that it may re-review the client and asked for continued compliance with YouTube API Services Terms and Policies. The September 29 live video and reply were sent in that same thread. This confirms completion of the current compliance review; it does not by itself confirm any quota increase, permanent exemption, or approval of particular derived-metric formulas. The dated preparation notes below are historical.

Status: Submitted September 27, 2026 through the YouTube Data API Services form. Google displayed a successful email-sent confirmation. No amendment approval has been received or is claimed. The preparation notes below preserve the state and proposed answers before submission and may be historical.
Update September 28: the owner supplied Google's email acknowledging the project information and attachments and stating the compliance review is in progress. No additional information was requested in that message. This is receipt/review acknowledgment, not approval.
Update September 29: the owner supplied a new email screenshot requesting a complete screencast/video showing trend review, topic saving and public competitor tracking, including end results, within seven business days. This supersedes the September 28 information-request status. The current signed-in production account was verified as Free; Saved ideas visibly requires Creator or above. No complete recording, full-feature reviewer account, reply transmission or Google approval is claimed. See [the September 29 evidence plan and response draft](YOUTUBE-SCREENCAST-2026-09-29.md).
This document describes current code, not a certification of compliance.

## Current external access — 2026-09-14

Primary Access URL: https://heistsignal.online

Public Privacy Policy: https://heistsignal.online/privacy

Terms: https://heistsignal.online/terms

These pages returned 200 over HTTPS on September 14. Namecheap DNS now points to Cloudflare Free; the named tunnel `heistsignal-pc` routes to the owner's PC on loopback port 3001. The SSL certificate is active, HTTP redirects to HTTPS, and `www` redirects to the apex while preserving path/query. Availability depends on the PC being awake, online and logged in. A Windows logon task starts the app and tunnel.

Supabase's canonical Site URL and allowed public callback are configured. A temporary account passed real confirmation, password login, onboarding, dashboard and logout through the public domain and was removed afterward. No email was sent; SMTP delivery remains unverified. Full-feature reviewer credentials and screenshots still need preparation. No review form was submitted and no YouTube approval is claimed. All Quick Tunnel URLs and access-blocker statements below describe historical states, not the current access URL.

Latest verification: the independent scheduled job succeeded at 2026-09-09 18:17 UTC. Migration `202609090004_embedded_retention.sql` is applied: cleanup also removes signal and content-generation wrappers containing expired source observation/refresh timestamps. New wrapper creation dates cannot extend those embedded timestamps. Tests cover nested timestamps, preservation of fresh sources and exclusion of publication dates from expiry. Backups, missing timestamp provenance and complete downstream deletion remain separate review items.

Hourly cleanup is ACTIVE in the Development Supabase database. Job heistsignal-retention-hourly runs at minute 17 of every hour, independently of the PC. The active schedule and a successful manual execution of the same SQL were verified on 2026-09-09. Scheduled execution succeeded at 18:17 UTC on 2026-09-09. No YouTube approval is implied.

## Operator fields still required

- Owner name supplied by the user: Ognjen Vukmir.
- Public contact email supplied by the user: vukoslav08@gmail.com. Configure LEGAL_CONTACT_EMAIL with this address; delivery monitoring is the owner's responsibility.
- Google Cloud console shows HeistSignal, project ID nice-particle-507911-i9, project number 156491343701, signed in as vukoslav08@gmail.com. Verified in the dashboard on 2026-09-09. Match the configured API key to this project before final submission; the dashboard alone does not prove that association.
- Temporary external access, authorized by the owner: https://searching-electronic-keeping-oak.trycloudflare.com . This Quick Tunnel is for testing, not a durable review URL; it expires when the tunnel is stopped and has no uptime guarantee.
- Temporary public privacy URL: https://searching-electronic-keeping-oak.trycloudflare.com/privacy ; terms: https://searching-electronic-keeping-oak.trycloudflare.com/terms . Both returned HTTP 200. Replace with durable addresses before submission.
- Reviewer access and dashboard screenshots: prepare after a reviewed build is available. Never send API keys, service-role credentials or real user passwords.

## Suggested form answers (English)

Application name: HeistSignal.

Use case: Analytics & Reporting (Section 5).

Description: HeistSignal is a development-stage research workspace for creators covering GTA VI. It discovers relevant public videos, groups them into topics, and presents source-linked observations and independently calculated research estimates. Users can save topics, track competitor channels and plan content. We intend to offer subscriptions to the research application. Public launch and billing have not been activated.

API integration: Server-side YouTube Data API v3 requests use search.list (snippet), videos.list (snippet, statistics, contentDetails), and channels.list (snippet, statistics). No YouTube OAuth or private channel analytics are used. Application accounts use Supabase email/password authentication. We do not upload, like, comment, subscribe, download or rehost audiovisual content. Source links open YouTube; thumbnails use the API-provided URLs.

Collection: Discovery is targeted every six hours and statistics refresh every two hours, subject to quota and availability of the local collector. Requests are batched and bounded. Existing videos are rotated, so these are targets, not guarantees that every video is refreshed at that frequency. Missing requested videos are removed and associated cached signals are invalidated.

Derived metrics request: We request review and permission for topic categorization, observed views-per-hour and acceleration, age-matched channel comparison ratios (with a labeled subscriber fallback), competition estimates and a weighted opportunity score. These are our estimates from a limited sample, not YouTube metrics or predictions guaranteed by Google. Please confirm whether topic-level aggregation and these formulas fall within the additional derived-metrics terms, and identify any required changes.

Storage request: We are not requesting 36-month storage at this stage. Our cleanup function removes source snapshots, topic snapshots, signal records, clustering cache and source-grounded content generations older than 29 days. Stale videos are deleted based on last refresh, and stale channels without remaining videos are removed. Independent hourly cleanup is active in the hosted database and has been manually exercised successfully. Collection also invokes cleanup. Account and billing records have separate purposes and retention. Database pause/outage and backups/restoration need an operational retention procedure before public launch.

AI: OpenAI content drafting is implemented but not configured in the current environment. Scheduled AI clustering is disabled. If enabled, bounded source metadata and derived research inputs would be sent to OpenAI. No model training on YouTube data is implemented. This intended processing should be included in the review before activation.

Monetization: Proposed subscriptions pay for research workflows, saved topics, competitor tracking and optional drafting. No external API resale, sale of raw YouTube datasets, paid video playback or incentivized YouTube engagement is planned. The exact plan gates and use of source data will be shown to the reviewer; we do not claim that a paid wrapper alone establishes compliance.

## Formula evidence

- `src/lib/scoring.ts`: observed differences divided by elapsed hours; acceleration compares observed intervals. Missing comparison history produces unknown acceleration.
- Breakout: views divided by age-matched channel median where at least five peers exist; otherwise a labeled subscriber ratio. Normalized score is clamped log2(1 + ratio) * 25.
- `src/lib/analyze.ts`: topic sample limited to videos published within seven days. Competition uses upload count, distinct established channels, publishing rate and title overlap. Confidence reflects observation coverage, source diversity and freshness.
- Default opportunity weights: velocity 35%, breakout 25%, inverse competition 20%, freshness 10%, confidence 10%. Configurable weights can override defaults; capture effective values for submission.
- Source-grounded estimates are not calibrated forecasts. Historical observations are timestamped; synthetic demo examples are explicitly marked.

## Before submission

1. Fill operator and Google project details and confirm ownership.
2. Capture the reviewed dashboard, topic evidence, plan limits, privacy and terms screens. Include access instructions; demo screenshots alone do not prove the live integration.
3. Verify hourly cleanup and restore procedures, including stale copies embedded in JSON and deletion requests. Do not claim a full retention audit from the existence of one cleanup function.
4. Ensure public contact works; validate the data deletion process and policy acceptance flow.
5. Owner authorized continued work and submission preparation. Read the actual amendment and final attestations before submission; do not attest to unresolved compliance or invent required fields. No approval status should be inferred from an API key working or from this draft.

Until permission is established, use synthetic demo data for public demonstrations of derived metrics. Labeling alone does not authorize derived processing of live API data, including private development use; the existing live analytics remain an unresolved review item.

## Primary sources

- https://developers.google.com/youtube/terms/developer-policies — III.E.4, III.G, III.I.15 and III.L.
- https://developers.google.com/youtube/terms/derived-metrics-policy — permitted examples, amendment route and storage distinctions.
- https://support.google.com/youtube/contact/yt_api_form — submission form; Analytics & Reporting.
- https://supabase.com/docs/guides/cron/quickstart — named database scheduling and job history.

## Verified submission blocker

The signed-in form requires a Primary Access URL and publicly accessible Privacy Policy URL. Selecting a private application additionally asks for full-feature reviewer credentials and an access acknowledgment. Localhost cannot provide Google with access. The owner subsequently authorized external review access. A temporary Quick Tunnel was enabled and checked, but a durable review address and full-feature reviewer account are not ready; the form remains unsubmitted. Review screenshots and credentials remain to be prepared with the reviewer-accessible build; no existing personal credentials should be supplied.

## Retention operations

The hosted setup is in supabase/operations/schedule-retention.sql and was applied via Supabase migration schedule_heistsignal_retention_hourly. Inspect cron.job and cron.job_run_details for health. If the database is paused or restored, keep application access and collection off until retain_youtube_data() succeeds and expired-row checks pass. Review restored copies, embedded source metadata and any backup retention before claiming full compliance. A database outage can still interrupt cleanup; this schedule does not establish a hard guarantee during downtime.

## External access checks — 2026-09-09

The separate review server binds to 127.0.0.1:3001 and sets server-only APP_ORIGIN to the temporary HTTPS origin. Local configuration is unchanged. Homepage, privacy and terms return 200, dashboard redirects to login, an empty confirmation callback redirects to the HTTPS review origin, accepted-origin input validation returns 400, and a foreign origin is rejected with 403. These checks do not establish successful reviewer login or email delivery. Full reviewer credentials, screenshots and durable availability still need completion. No form was submitted.

## Access status — 2026-09-10

The September 9 Quick Tunnel URL above is historical and was unavailable in the September 10 check. Local production access at http://127.0.0.1:3000 was verified (homepage/privacy/terms 200; dashboard redirects to login). Automatic approval review rejected tunnel reactivation pending verification/approval of the exposed service. No replacement public URL is active. Reviewer credentials, durable access and allowed external auth callbacks remain unverified; do not submit the historical URL as working evidence.

A separate review server is prepared locally at http://127.0.0.1:3001 with AI clustering disabled and a loopback APP_ORIGIN. It is not exposed publicly. Its origin must be set to the assigned HTTPS address if temporary tunnel access is approved, and auth checks repeated against that address.
