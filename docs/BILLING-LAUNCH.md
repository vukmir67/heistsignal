# Subscription launch — October 4, 2026

The public Free workspace is available at https://heistsignal.online. The application integration passed isolated Paddle Sandbox checks. Real revenue requires the owner's approved Paddle Live account, website/business verification and Live credentials. Sandbox payments do not generate revenue. Never enable Sandbox billing on the production Auth/database project.

## Verified behavior

- Separate Supabase project `heistsignal-billing-test` has all eight migrations. Synthetic accounts and official test cards were used; production users were not used for billing QA.
- Real Sandbox checkout resumes the same unpaid transaction and refuses a conflicting second checkout. An unpaid checkout can be closed only after Paddle confirms cancellation. Uncertain provider outcomes remain held for reconciliation.
- A new Creator subscription after a canceled Studio subscription was activated by actual Paddle `subscription.created` and `subscription.activated` deliveries. The browser waited for database confirmation; the return URL did not grant access.
- Actual proration previews and confirmations changed Creator → Pro → Studio. Automatic `subscription.updated` delivery was verified for the final upgrade. Earlier activation and first upgrade used signed fixtures built from actual Sandbox API state before automatic delivery was configured.
- Cancel renewal delivered an actual webhook and preserved Studio access until period end. Immediate test cancellation delivered `subscription.canceled` and returned the app to Free. Calendar expiry, past-due suspension/recovery, duplicates, out-of-order events, foreign ownership and atomic rollback passed database/handler tests. A real monthly renewal has not been observed.
- Studio's second creator profile persisted and changed Content Studio format to Shorts. Ownership/plan limits are checked before reserving AI quota. No production AI call was made during billing QA.
- Billing was inspected at actual 390/768/1440 px without horizontal overflow after repairing mobile pricing. Content Studio profile selection was checked on mobile. Final checkout tab console had no application errors. Reduced-motion emulation is unavailable; no motion behavior changed.

Automatic-delivery testing used a temporary relay exposing only `/api/webhooks/paddle`. Its Sandbox signing secret appeared once in tool output. Cleanup is complete: the destination is inactive, the secret is removed from test configuration, both new test subscriptions are canceled, and helper/dev/relay/tunnel processes are stopped. Subsequent testing/Live needs a fresh destination and secret.

## Live setup

1. Complete Paddle Live account, website and business verification using accurate owner information. The owner enters identity/financial details, credentials and binding agreements privately. Current public legal disclosure describes a natural person; do not invent a registered company.
2. Recreate three monthly USD SaaS prices in Live, quantity one and no trial: Creator $15, Pro $29, Studio $59. Sandbox IDs/keys cannot be reused. Keep the optional Founding offer disabled: it is outside the verified payment flow.
3. Approve `heistsignal.online`; set default checkout payment link `https://heistsignal.online/billing`. Check public pricing/contact/privacy/terms/refunds against the approved business identity.
4. Create a Live API key with customer/transaction/subscription read and write plus customer-portal-session write, and a Live client token. Keep the API key private and record its expiry/rotation date.
5. Create a new **platform** notification destination `https://heistsignal.online/api/webhooks/paddle` for `subscription.created`, `subscription.activated`, `subscription.updated`, `subscription.canceled`, `subscription.past_due`, `subscription.paused`, `subscription.resumed`, `subscription.trialing`. Store its new signing secret privately.
6. Set server `PADDLE_ENVIRONMENT=production`, `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET` and all three `PADDLE_PRICE_CREATOR/PRO/STUDIO`. Set browser `NEXT_PUBLIC_PADDLE_ENVIRONMENT=production`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`. Leave `PADDLE_SANDBOX_SUPABASE_URL` unset and retain production Supabase configuration.
7. Rebuild/deploy after browser environment changes. Verify Live catalog, portal and destination before inviting paid users. The guard refuses environment mismatch and incomplete catalog configuration.
8. The owner performs an authorized first real purchase and verifies invoice/funds, automatic activation/quota and portal. Real charges/refunds require owner authorization.

Official sources checked October 4: [go-live checklist](https://developer.paddle.com/build/go-live-checklist/), [account verification](https://www.paddle.com/help/start/account-verification/what-is-account-verification), [website review](https://www.paddle.com/help/start/account-verification/what-is-domain-verification), [notification destinations](https://developer.paddle.com/webhooks/about/notification-destinations/).

## Operations

- Inspect Paddle delivery logs after first checkout, deployment and reported access mismatch. Correct the cause, then redeliver authentic failed notifications. Duplicate delivery is safe; known-price entitlement and matching checkout completion commit together.
- For `unknown`/stuck `creating` checkout, inspect that customer's actual transactions/subscriptions in the correct environment. Do not release the hold or create another payment until the original result is known. Cancel only a verified unpaid transaction; record reconciliation before releasing its hold. Uncertain financial actions are never automatically retried.
- Access follows authenticated database state. Past-due/paused/canceled/expired access falls back to Free; canceled renewal preserves active access until period end. Plan changes while renewal cancellation is pending are blocked.
- Free weekly/paid monthly AI allowances use Monday UTC/calendar month UTC, independently of the subscription anniversary. Refunds/disputes use the documented operator/Paddle process; no automated refund/dispute workflow was added.
- Render Free may sleep. Monitor webhook retries and resource limits; do not promise continuous availability. Local encrypted backups require an online signed-in operator PC; independent-device recovery remains unverified.
- `npm run security:dependencies` rejects runtime findings and unexpected advisories. A precise unpatched development-only ESLint exception expires October 18; see [dependency security](DEPENDENCY-SECURITY.md). The full dependency audit is not clean.

## Evidence

`npm run check`: 154 application/database tests, 19 operations tests, typecheck and lint passed. Production build and all 41 HTTP checks passed. Production migration `202610040008_atomic_billing.sql` was applied after a fresh encrypted 48-table native backup; all 27 public tables retain RLS. Source/client scans, temporary cleanup and hosted release evidence are recorded in `OPERATIONS.md` after completion.
