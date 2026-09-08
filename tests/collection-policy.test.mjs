import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectionDecision } from '../scripts/collection-policy.mjs';
const now = Date.parse('2026-09-09T12:00:00Z');
const ago = (hours) => new Date(now - hours * 3600_000).toISOString();
const state = (hours = 3) => ({
  latest: { status: 'success', started_at: ago(hours), finished_at: ago(hours) },
  discovery: { finished_at: ago(3) },
  running: null,
});
test('starts discovery when there is no history or discovery is older than six hours', () => {
  assert.equal(
    collectionDecision({ latest: null, discovery: null, running: null }, now).kind,
    'discovery',
  );
  assert.equal(
    collectionDecision({ ...state(), discovery: { finished_at: ago(7) } }, now).kind,
    'discovery',
  );
});
test('collects snapshots between discovery runs', () => {
  assert.equal(collectionDecision(state(), now).kind, 'snapshots');
});
test('does not duplicate fresh observations or an active worker', () => {
  assert.equal(collectionDecision(state(1), now).reason, 'fresh');
  assert.equal(
    collectionDecision({ ...state(), running: { started_at: ago(0.1) } }, now).reason,
    'running',
  );
});
test('does not immediately retry failed or uncertain attempts', () => {
  assert.equal(
    collectionDecision({ ...state(), latest: { status: 'failed', started_at: ago(0.2) } }, now)
      .reason,
    'recent-attempt',
  );
});
test('permits a later attempt after a timed-out worker', () => {
  assert.equal(
    collectionDecision({ ...state(), running: { started_at: ago(3) } }, now).kind,
    'snapshots',
  );
});
test('refuses malformed status and future timestamps', () => {
  assert.throws(() => collectionDecision({}, now));
  assert.throws(() => collectionDecision({ ...state(), latest: { started_at: 'invalid' } }, now));
  assert.throws(() => collectionDecision({ ...state(), latest: { started_at: ago(-2) } }, now));
});
