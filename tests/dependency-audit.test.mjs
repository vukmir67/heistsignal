import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditFailures, bracesAdvisory } from '../scripts/dependency-audit-policy.mjs';
const now = Date.parse('2026-10-04T00:00:00Z');
const lock = {
  packages: { 'node_modules/braces': { dev: true }, 'node_modules/micromatch': { dev: true } },
};
const report = () => ({
  vulnerabilities: {
    braces: {
      severity: 'high',
      nodes: ['node_modules/braces'],
      via: [{ name: 'braces', url: bracesAdvisory }],
    },
    micromatch: { severity: 'high', nodes: ['node_modules/micromatch'], via: ['braces'] },
  },
});
test('allows only the documented unpatched development advisory before its deadline', () =>
  assert.deepEqual(auditFailures(report(), lock, now), []));
test('rejects the same advisory in a runtime dependency', () =>
  assert.ok(
    auditFailures(
      report(),
      { packages: { ...lock.packages, 'node_modules/braces': { dev: false } } },
      now,
    ).length,
  ));
test('rejects any additional advisory in the same dependency', () => {
  const next = report();
  next.vulnerabilities.braces.via.push({
    name: 'braces',
    url: 'https://github.com/advisories/new-issue',
  });
  assert.equal(auditFailures(next, lock, now).length, 2);
});
test('requires a fresh review when the temporary exception expires', () =>
  assert.equal(auditFailures(report(), lock, Date.parse('2026-10-18T00:00:00Z')).length, 2));
test('fails closed on incomplete registry data or missing lockfile evidence', () => {
  assert.ok(auditFailures({ error: { code: 'offline' } }, lock, now).length);
  assert.ok(auditFailures(report(), { packages: {} }, now).length);
});
test('accepts a clean report without retaining an unnecessary exception', () =>
  assert.deepEqual(
    auditFailures({ vulnerabilities: {} }, lock, Date.parse('2026-12-01T00:00:00Z')),
    [],
  ));
