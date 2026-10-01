# YouTube screencast request — September 29, 2026

## Google's response — September 30, 2026

Verified October 1 in the existing Gmail thread: YouTube API Services said the compliance review was complete and no further action was required at this time. It reserved the possibility of re-review and requested continued policy compliance. This closes the September 29 request for supporting evidence for now. The email did not state that quota was increased or separately approve specific derived metrics. Earlier pending-status statements below are historical.

## Sent follow-up — September 29, 15:27 Serbia time

Following the owner's instruction to finish, the current English reply and the 1,626K video attachment were sent in the existing YouTube API Services review thread. The latest request was independently checked in Gmail: September 29 at 09:30, sender/reply recipient `youtube-disputes+0rqzu4k6cd5jz1n@google.com`. Gmail confirmed **Message sent**, and the sent message visibly includes `heistsignal-youtube-live-review.mp4`. Local proof: `.ops/youtube-review-live-2026-09-29-final/google-reply-sent.png`. No reviewer credentials, provider secrets or extra recipients were supplied. The earlier unsent/pending statements below are historical. Google acceptance/compliance approval remains pending.

## Completed production follow-up — supersedes earlier pending status below

The owner approved ten days of review access for the existing confirmed account. Commit `2311c11aa00820f9d9ff95d197269e7f9586db9d` passed [CI run 36571343309](https://github.com/vukmir67/heistsignal/actions/runs/36571343309). Render deployment `dep-datraoqd0e5s73d84iqg` became Live at 12:57:48 UTC. The grant expires October 9 at 12:53:49 UTC (14:53 in Serbia). Billing remains Free; generation, subscription, administrator and authentication permissions are unchanged.

Actual local evidence: `.ops/youtube-review-live-2026-09-29-final/heistsignal-youtube-live-review.mp4`. H.264, 1346×538, silent, decoded duration **4:40.05**, 1,664,834 bytes. SHA-256: `6afe17ea9d5d9eb644fd9c14529878bb2c6ea0687027c36d90e6be9adcd48126`. Full decoding passed and an extracted frame was visually inspected. It repeats 22 real browser captures at 20 output frames/second: **a sampled walkthrough with stationary gaps, not continuous motion capture**. Intermittent browser capture failures prevented recording every transition. Actual request/before/after and reload states are present; no synthetic demo or provider console is used.

Approximate source timestamps (encoding may shift them slightly): 00:00 live overview and temporary-access notice; 00:29 Radar; 00:34 search; 01:46 persisted Trailer Analysis; 02:10–02:35 public Aladin GTA 6 addition and persisted results (3 videos, 2 breakouts, 2 topics); 02:54–03:20 search/topic metrics/source links; 03:32–03:48 save Map & World Details and reload the two saved topics; 04:10–04:34 add Mo'din and reload (9 videos, 2 breakouts, 4 topics, 3/5 tracked channels); 04:37 public Privacy. The existing MrBeast preference was preserved.

Validation: 115 application/database tests plus 13 operations tests, lint/typecheck, both production builders, 41 HTTP checks and application CI passed. Live topic/channel persistence was verified. The review notice wraps at an observed 375px mobile viewport without document overflow. A requested tablet override returned the same observed width, so no new tablet-width verification is claimed; prior demo QA covered desktop/390/768px. Inspected console warnings were browser-extension warnings, with no application error. No animation changed; reduced-motion emulation is unavailable.

**No Google upload or reply was sent.** Google acceptance of this sampled walkthrough and compliance/derived-metric approval remain external decisions. The following original notes are retained as historical prerequisites.

### Current English reply draft — attach the actual file before sending

Hello YouTube API Services Review Team,

Thank you for your request for additional evidence for HeistSignal, project nice-particle-507911-i9 (156491343701).

Please review the accompanying video, heistsignal-youtube-live-review.mp4, showing the live client at https://heistsignal.online. It demonstrates reviewing/searching trends and public source metadata, saving topics and checking persistence after reload, and adding public competitor channels with their collected uploads, breakout counts and topic coverage.

The video is a silent sampled browser walkthrough with stationary gaps, rather than continuous motion capture. It uses real live data and records the actions and resulting pages. Approximate timestamps: trends 00:29 and 02:54; saving/reload 03:32–03:48; public competitor addition/results 02:10–02:35 and 04:10–04:34. Temporary research access is disclosed and the billing plan remains Free.

HeistSignal uses public YouTube Data API metadata. It requests no Google OAuth permissions or private YouTube data, does not download/rehost videos or collect YouTube passwords, and links source videos to YouTube. Research scores and estimates are labeled as HeistSignal calculations rather than YouTube-supplied or endorsed metrics. We request your determination regarding these derived features and do not assert prior approval.

Policies: https://heistsignal.online/privacy and https://heistsignal.online/terms. We seek to complete the compliance review while retaining the current quota allocation; this response does not request a quota increase. Please let us know if a continuous screencast or further evidence is required. This email remains the preferred review contact.

Regards,
Ognjen Vukmir — HeistSignal

Implementation update: the owner requested enabling the functions and recording tool. A server-only, expiring, single-account review entitlement is implemented and tested locally; it preserves billing, generation and administrator permissions. It is not configured/deployed yet. Automatic approval review rejected preparation of a ten-day grant for the confirmed owner account, requiring specific authorization for the recipient and duration. FFmpeg is installed locally and a 95-second segmented synthetic-demo recording was encoded and fully decoded successfully at `.ops/review-video/demo-recorder-check.mp4`. This is a tool test, not Google's requested live integration evidence. Earlier prerequisite statements below describe the state before this implementation.

## Request and verified state

The owner supplied a screenshot of a YouTube API Quota email asking for a complete screencast or video reference showing how users review trends, save topics and track public competitor channels, with end results. The requested response window is seven business days. The screenshot is the evidence for this request; sender authenticity and the exact email timestamp have not been independently checked in the mailbox during this follow-up. Reply in the existing verified Google review thread, rather than copying an address from an image.

The request means Google needs more evidence to conduct the review. It is neither approval nor a final determination that the application failed an audit. The existing application was submitted September 27.

On September 29 the existing signed-in account at https://heistsignal.online/dashboard visibly showed Free Plan, three available signals, live topic timestamps and the research-estimates disclosure. Opening Saved ideas showed “Topic watchlists are included in Creator and above.” Source inspection confirms a server-side 403 for live Free-plan topic saving. Free supports one tracked competitor; successful live competitor addition was not exercised in this follow-up. No owner preferences or billing records were changed.

This is an evidence-preparation document, not a completed video or a claim that all three workflows passed.

## Recording prerequisites

- Use an isolated application reviewer account with legitimate access to topic saving and enough signal access to follow the selected topic. Current billing configuration must not be described as working paid checkout. Do not create a fabricated Paddle subscription to unlock the recording.
- Temporary review access is implemented separately from subscription/payment records, restricted to one account UUID with a start and expiry of at most 14 days. It displays its status honestly and does not grant administrator rights, access to other users, or bypass RLS/MFA. Activation and live validation are pending.
- Record actual browser interactions at the primary application URL. Supported browser screenshot sampling with FFmpeg encoding has now been verified in bounded recording segments. Background capture cannot continue across REPL calls, so each action segment must await its capture loop. Preserve actual frames/timestamps and disclose any segment joins. A set of staged screenshots without actual interaction capture does not demonstrate the requested workflows.
- Use actual collected public YouTube metadata for the API integration evidence. A synthetic demo may supplement the explanation if clearly labeled, but cannot establish successful live integration or live persistence.
- Keep login passwords, confirmation links, API keys, service credentials, cookies, other users' records and provider consoles out of the video. Begin after sign-in. Supply any approved reviewer credentials separately through the verified review channel.

## Recording sequence — approximately four to six minutes

| Segment | Browser actions | Visible end result and narration |
| --- | --- | --- |
| Introduction | Show `heistsignal.online/dashboard` and the workspace research disclosure. | “HeistSignal is a creator research application. This recording shows its use of public YouTube Data API metadata. HeistSignal estimates are distinguished from YouTube-provided statistics.” Identify any temporary review entitlement. |
| Review trends | Open Radar, inspect the available topics, use a visible filter/search, then open a topic detail page. | Show the topic name, observation/refresh timestamps, source video titles and links, available public statistics, and the labels explaining calculated scores. Open one source link to show the corresponding public YouTube video, then return. Unknown/missing observations stay unknown. |
| Save a topic | Save the same topic using its tracking control, open Saved ideas, then reload the page. | The topic remains in the list after reload, with its actual current/previous values and update timestamp. A plan upsell or a toast alone does not prove successful saving. Reopen its details from the saved row. |
| Track a public competitor | Open Competitors, enter a real public YouTube handle/channel URL relevant to the collected sample, and add it. Reload. | The correct channel name and public link remain in the tracked list. Show the number of collected videos and the actual available uploads/topics. Addition only resolves/stores the channel; new videos appear after the next central scan. If the channel has no collected videos, explain that honestly and wait for a successful scan before filming the upload results. |
| Outcome | Return to Overview, Saved ideas and Competitors. | Show the selected topic and channel in their resulting locations. Explain that tracking is an application preference, not a YouTube subscription or access to private channel analytics. |
| Disclosures | Open Privacy and Terms using the workspace links. | Show accessible policies and the public contact route. Say review is pending; do not claim endorsement or approved derived metrics. |

Use a channel already present in the actual collected sample where possible. Select it from visible source information rather than inventing a channel or reclassifying synthetic records as live. Do not remove the owner's existing tracked channel merely to make room for filming.

## Technical explanation to accompany the recording

- Public client: https://heistsignal.online
- Privacy: https://heistsignal.online/privacy
- Terms: https://heistsignal.online/terms
- Project identifier from the existing review record: `nice-particle-507911-i9`; project number `156491343701`.
- Server-side YouTube Data API v3 integration: `search.list` for discovery; `videos.list` with snippet, statistics and contentDetails; `channels.list` with snippet and statistics for public channel details. No YouTube OAuth/private analytics flow is implemented.
- Scheduled discovery/statistics refresh and independent retention jobs are described in current operations notes; configured cadence must not be described as guaranteed freshness. The UI exposes actual observation timestamps.
- Saving a topic stores an application watchlist preference. Tracking a channel stores an application tracking preference and public channel metadata. Neither action subscribes to a YouTube channel, posts content or changes YouTube engagement.
- Additional metrics/aggregation permission remains part of the pending review. Display labels and working API calls are not evidence of permission.
- No quota increase is requested in the existing submission. Ask Google to keep the existing allocation and clarify that its generic “quota increase” wording does not amend the request. Current actual quotas should be checked in the project console before quoting numerical limits. Google's September 14 guide now separately describes search/upload allocations and the other-endpoint daily units; avoid presenting the older single 10,000-unit formulation as a verified complete current quota description.

## English interim reply — draft, not sent

Hello YouTube API Services team,

Thank you for specifying the additional evidence needed for the HeistSignal review. We are preparing a complete screencast covering trend review, saving a topic and tracking a public competitor channel, including the persisted results.

The application is available at https://heistsignal.online, with its Privacy Policy at https://heistsignal.online/privacy and Terms at https://heistsignal.online/terms. The current account is on the Free plan, which includes one tracked competitor but does not include topic saving. We are resolving full-feature review access so the recording can demonstrate the complete workflow accurately.

For clarification, our submission requests a compliance review and review of the proposed additional research metrics; it does not request an increase to our existing API quota. The project identifier is nice-particle-507911-i9 (project number 156491343701). The integration uses server-side YouTube Data API v3 requests for public video/channel metadata and does not use YouTube OAuth or private channel analytics.

We acknowledge the seven-business-day response window. Please let us know if you require a particular video format or access method in addition to the screencast.

Kind regards,
Ognjen Vukmir
HeistSignal

## Final reply completion criteria

Replace the interim draft with the actual verified recording attachment/link and timestamp index only after recording exists and can be played. State the recording date and application version, demonstrate all three workflows with persistence, test reviewer access, and ensure Google can open the supplied file/link without an unrelated access approval. Do not leave placeholders in a sent reply or imply a recording is attached when it is not.

Remaining: activation and live validation of legitimate review access, actual live workflow recording/playback, verified email-thread reply and Google's external review decision. No upload, outgoing message or access grant occurred. The only recording produced is the explicitly labeled synthetic-demo tool test.

Sources checked September 29: [Google quota and compliance audit guide](https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits), application source, the visible production workspace and the owner-supplied email screenshot.
