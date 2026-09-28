# Encrypted backup and native restore — September 28, 2026

## Verified implementation

`npm run backup:create` takes a TLS-verified, read-only repeatable-read PostgreSQL snapshot of the existing project. Native PostgreSQL 17.11 `pg_dump` exports `auth` and `public`, including schema, policies and grants. Counts are captured from the same exported snapshot. The compressed archive stays in memory until AES-256-GCM encryption; authenticated metadata covers the digest, source/count scope and expiration. Its random key is protected with Windows CurrentUser DPAPI. The ignored `.ops/backups/` folder grants access only to the actual Windows operator and SYSTEM. No database password/rows/archive are printed or committed.

The successful initial export contained 48 persistent tables and 6,551,149 compressed bytes. Native restoration passed exact snapshot counts, empty ephemeral Auth tables, RLS, protected RPC privileges, owner-only profile reads, post-backup account deletion reconciliation and expired/nested source cleanup. All drill writes occurred in a new SCRAM-protected PostgreSQL cluster bound only to 127.0.0.1. The cluster was stopped and its verified disposable directory removed. Production had no restore/update/delete operation.

Portable tools came from the [official PostgreSQL Windows download route](https://www.postgresql.org/download/windows/) to EDB PostgreSQL 17.11 binaries; no OS PostgreSQL service or application dependency was installed. Zip SHA-256: `b9424ee7bc60b52450ff910a3630225df32e633f3cb29c1d126d9299d59aea28`. PostgreSQL server was 17.6; the client is the same major version. Tool paths are local/ignored `.ops/tools/postgresql/pgsql/bin/`.

## Operation and retention

Commands must run as the same actual Windows user that created the copy, from this checkout with the existing private `.env.local` and portable tools. `backup:verify` restores only to a fresh local cluster; it has no production-destination option. `backup:prune` removes expired named backup files without database access.

`HeistSignal Encrypted Backup` runs every six hours and at operator logon: create, then verify. `HeistSignal Backup Cleanup` prunes hourly and at logon. Both tasks use limited privileges and the current interactive user; no Windows password is stored. They require this PC online and that user logged in. These are local backup tasks; the hosted application/collector continue without this PC.

The usable expiration is the earlier of 24 hours from snapshot creation and the earliest stored source timestamp plus 29 days minus a one-hour buffer. Nested source observation timestamps are included. Malformed/no usable retention windows fail closed. Decryption rejects expiration and authenticated-header/ciphertext tampering. Expired files are removed when tasks next run; an offline PC delays physical removal. Do not claim continuous backups or guaranteed deletion while the machine is offline. Aggregate task outcome and `last-restore-report.json` remain private in the restricted directory.

## Scope and recovery limits

- The copy includes account identities/password hashes and persistent MFA records, encrypted at rest. Auth session/refresh-token/challenge/flow/one-time-token **data** is excluded; old login sessions are not intentionally resurrected.
- Only `auth`/`public` database schemas are copied. This does **not** export storage object contents, Vault secrets, platform configuration, cron/network scheduler state, SMTP credentials, JWT/signing keys, Auth configuration or provider role passwords. No application storage-object feature is currently used. Rebuild provider settings/schedulers from reviewed operations documents privately.
- This is outside Supabase on the operator's PC, but not an independently recoverable copy for loss of that PC/Windows profile. DPAPI recovery depends on the original user/profile. No second-device/cloud vault or independently held recovery key was configured. Do not copy the encrypted file elsewhere and call it fully recoverable without testing the key recovery there.
- Native restoration verifies schema/data mechanics, not a new Supabase project's Auth sign-in or portability of provider-encrypted MFA secrets. A project replacement needs supported provider migration, renewed signing material, factor/recovery validation and secrets reconfiguration before opening access. No paid backup/PITR plan was purchased.
- The deletion test fetched current source user IDs, added a synthetic local-only user, then removed restored users absent from that current list. An actual outage still requires a reliable deletion record maintained after the backup; unavailable production cannot be used as that record. The drill does not establish historical deletion-log completeness.

For recovery, keep collection/public access stopped, restore in isolation, reconcile deletions, run `retain_youtube_data()`, verify policies/source expiry and provider credentials/redirects, then enable exactly one collector. Follow `DATA-OPERATIONS.md`; never restore an expired archive or expose a drill publicly. Backups improve recovery; they do not prevent every incident.
