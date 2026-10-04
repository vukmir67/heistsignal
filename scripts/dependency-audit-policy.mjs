export const bracesAdvisory = 'https://github.com/advisories/GHSA-vfj7-8cjw-p6xm';
export const bracesReviewDeadline = '2026-10-18T00:00:00Z';

// Temporary exception for an unpatched lint-only dependency. Every affected
// package must remain development-only in the lockfile; any new advisory fails.
export function auditFailures(report, lock, now = Date.now()) {
  if (!report || report.error || !report.vulnerabilities || !lock?.packages)
    return ['Dependency audit did not return a complete report.'];
  const vulnerabilities = report.vulnerabilities;
  const visited = new Set();
  function onlyKnownDevelopmentIssue(name) {
    const item = vulnerabilities[name];
    if (!item || visited.has(name)) return false;
    if (
      !Array.isArray(item.nodes) ||
      !item.nodes.length ||
      item.nodes.some((node) => lock.packages[node]?.dev !== true)
    )
      return false;
    if (!Array.isArray(item.via) || !item.via.length) return false;
    visited.add(name);
    const allowed = item.via.every((cause) =>
      typeof cause === 'string'
        ? onlyKnownDevelopmentIssue(cause)
        : cause?.url === bracesAdvisory && cause?.name === 'braces',
    );
    visited.delete(name);
    return allowed;
  }
  const reviewExpired = now >= Date.parse(bracesReviewDeadline);
  return Object.entries(vulnerabilities)
    .filter(([, item]) => ['moderate', 'high', 'critical'].includes(item.severity))
    .filter(([name]) => reviewExpired || !onlyKnownDevelopmentIssue(name))
    .map(([name, item]) => `${name}: ${item.severity}`);
}
