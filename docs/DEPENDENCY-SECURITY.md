# Dependency audit — October 4, 2026

`npm run security:dependencies` audits runtime and development dependencies. Runtime moderate, high and critical findings always fail. New development advisories also fail.

The October 2 GitHub review of [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) affects `braces` through 3.0.3, with no patched version published at the time of this audit. In this lockfile the only chain is `eslint-config-next → @next/eslint-plugin-next → fast-glob → micromatch → braces`. Every node is a development dependency. Application source does not import this chain or accept browser-provided glob patterns. ESLint uses repository-controlled patterns. Production `npm audit --omit=dev` reports zero vulnerabilities.

A temporary exception accepts **only this advisory**, only while every affected node remains development-only in the lockfile, and only until **October 18, 2026 at 00:00 UTC**. The command reports the exception explicitly. A new advisory, runtime dependency, missing report, incomplete dependency evidence or expired review window fails validation. Regression tests cover these boundaries.

Replace the exception with a verified upstream fix when available. Do not run `npm audit fix --force`: its current proposal downgrades the Next.js lint configuration to 14.2.35 and does not supply a patched `braces` version. Dependency versions are unchanged in this release.
