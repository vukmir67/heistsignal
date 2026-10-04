import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { auditFailures, bracesReviewDeadline } from './dependency-audit-policy.mjs';

const npmPath = process.env.npm_execpath;
if (!npmPath) throw new Error('Run through npm run security:dependencies.');
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
function audit(extra = []) {
  const result = spawnSync(process.execPath, [npmPath, 'audit', '--json', ...extra], {
    encoding: 'utf8',
    timeout: 60000,
    windowsHide: true,
    maxBuffer: 2 * 1024 * 1024,
    env: { ...process.env, NODE_USE_SYSTEM_CA: process.env.NODE_USE_SYSTEM_CA || '1' },
  });
  if (result.error || ![0, 1].includes(result.status))
    throw new Error('Dependency audit unavailable.');
  return JSON.parse(result.stdout);
}
try {
  const runtime = audit(['--omit=dev']);
  const runtimeFindings = Object.entries(runtime.vulnerabilities || {}).filter(([, item]) =>
    ['moderate', 'high', 'critical'].includes(item.severity),
  );
  if (runtime.error || !runtime.vulnerabilities || runtimeFindings.length)
    throw new Error('Production dependency audit failed.');
  console.log('Production dependency audit: no moderate/high/critical findings.');
  const full = audit();
  const failures = auditFailures(full, lock);
  if (failures.length) throw new Error('Dependency audit failed: ' + failures.join(', '));
  const count = Object.values(full.vulnerabilities).filter((v) =>
    ['moderate', 'high', 'critical'].includes(v.severity),
  ).length;
  if (count)
    console.log(
      `Development audit: ${count} lint-only transitive findings for GHSA-vfj7-8cjw-p6xm; review required before ${bracesReviewDeadline}. See docs/DEPENDENCY-SECURITY.md.`,
    );
  else console.log('Development dependency audit: no blocking findings.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
