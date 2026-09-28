# Data requests and recovery procedure

These are operator procedures. The September 28 follow-up completed an encrypted export and native isolated restore/deletion/retention drill; see `BACKUP-RESTORE.md` for evidence and limits. No existing owner/customer account or production data was deleted for that drill. One separately created synthetic MFA account was removed after its bounded test.

September 28 dashboard check: Supabase explicitly reports that the current Free plan does not include project backups. No upgrade was activated. A DPAPI-protected encrypted operator copy now has a verified native restore, with a maximum 24-hour usable window and limited local scheduled refresh/cleanup. It is not device-loss recovery or verified replacement-project Auth migration.

## Account access, export and deletion requests

The privacy page directs requests to the configured operator contact. Verify the requester controls the account email through the existing authenticated channel; do not accept a user ID or an email from an unrelated sender as proof. Do not request passwords, API keys or payment-card details.

For an export, select only rows owned by the verified account: profiles, watchlists, tracked channels, alerts, content generations, subscriptions, usage events, generation reservations, billing checkouts, daily signal access and plan-change quotes. Select by `user_id` using a privileged server/operator connection, exclude credentials and unrelated users, and provide the result privately to that verified requester. Do not export the raw shared YouTube dataset as account information. Send an expiring/private delivery link rather than making an export public.

After the September 28 security migration, also include the verified account's `policy_acceptances` row. It references `auth.users` directly and cascades on account deletion. Request-limit counters contain keyed digests rather than plain emails/IDs and expire independently. See `SECURITY-AND-LEGAL.md` for incident response, rate-limit boundaries and the remaining provider/legal verification.

For deletion, first inspect subscription state and pending billing checkouts. Deleting an account does not cancel a Paddle subscription; resolve any real subscription and legal recordkeeping obligations before deletion. With no provider subscription, use Supabase's supported administrative Auth user deletion after verifying the exact account. The application's `public.users` row references `auth.users` with `ON DELETE CASCADE`; the personal tables listed above cascade from that row. Shared public-video research and provider webhook deduplication records have separate purposes. Verify that no owner-scoped rows remain, rather than assuming the UI operation completed every downstream obligation.

Do not delete shared video/channel/topic records when deleting one user's account. Do not log exports, email tokens or credentials. Track completion privately, and meet the privacy page's seven-calendar-day commitment for YouTube-related user-data requests. Provider copies/backups and any justified retained billing records must be considered separately. Review this procedure before enabling paid billing, because cascading account deletion also removes local billing records.

## Database outage or restore

1. Keep public workspace access and collection stopped while a restored database can contain expired source data. Pause the collection cron, and ensure the old Windows collector/tunnel remains disabled. Do not disable independent retention.
2. Restore only into an isolated project first. Use the reviewed migrations to confirm the expected schema, permissions and retention implementation; a restore can resurrect old scheduler configuration or secrets. Do not expose a test restore publicly or start duplicate collectors.
3. Run `select public.retain_youtube_data();` with a privileged connection before enabling reads. This operation permanently removes expired source records; use the isolated restore for the drill.
4. In a read-only transaction, check zero expired `captured_at` rows in video/topic snapshots, zero expired `updated_at` video/cache rows, and zero expired signal/content-generation wrappers. Also test `public.expired_source_copy(analytics, now()-interval '29 days')` and `public.expired_source_copy(input_context, now()-interval '29 days')`. Publication dates alone are not expiry timestamps.
5. Reconcile account deletions that occurred after the backup point before exposing the restored data. Verify owner-only table access and service-role-only quota/billing RPCs using the database tests and isolated authenticated checks.
6. Check actual backup/export destinations, encryption, access and retention in the provider account. Do not create indefinite raw YouTube-data archives or claim a backup policy from the application cleanup schedule. If no usable backup exists, document that limitation; do not purchase a backup plan under the free-only instruction.
7. Verify SMTP redirect/template settings, live-mode configuration, API restrictions and the canonical public origin. Enable exactly one hosted collector, verify a completed application job as well as cron dispatch, and recheck data quality before reopening access.

Repository code is retained in the private Git repository; this alone does not back up user data. PGlite tests and the new native isolated restore validate retention/cascades. The provider MFA test deleted only its newly created synthetic account and confirmed consent-row cascade; existing customer deletion requests still require exact identity/subscription checks.

## Normal read-only checks

`npm run data:quality` reports source coverage and application job outcomes with TLS verification and a read-only transaction. Inspect `cron.job` and `cron.job_run_details` separately for enabled schedules and scheduler outcomes. A successful pg_net dispatch is not sufficient proof of completed ingestion. Never print the cron command, Vault secrets, connection URLs or provider responses containing credentials.
