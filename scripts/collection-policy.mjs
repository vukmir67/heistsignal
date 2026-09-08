// Use persisted database timestamps, so app/scheduler restarts do not reset the cadence.
export function collectionDecision(status, now = Date.now()) {
  if (
    !status ||
    !Object.hasOwn(status, 'latest') ||
    !Object.hasOwn(status, 'discovery') ||
    !Object.hasOwn(status, 'running')
  )
    throw new Error('Collection status is incomplete.');
  const age = (value) => {
    if (value === null || value === undefined) return Infinity;
    const timestamp = Date.parse(value);
    if (!Number.isFinite(timestamp) || timestamp > now + 60_000)
      throw new Error('Collection timestamp is invalid.');
    return now - timestamp;
  };
  if (status.running && age(status.running.started_at) < 15 * 60_000)
    return { kind: null, reason: 'running' };
  // Never immediately retry an uncertain result or a failed provider call.
  if (status.latest && age(status.latest.started_at) < 110 * 60_000)
    return { kind: null, reason: status.latest.status === 'success' ? 'fresh' : 'recent-attempt' };
  if (!status.discovery || age(status.discovery.finished_at) >= 6 * 3600_000)
    return { kind: 'discovery', reason: 'discovery-due' };
  return { kind: 'snapshots', reason: 'snapshots-due' };
}
