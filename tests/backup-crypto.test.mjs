import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { encryptArchive, decryptArchive } from '../scripts/backup-crypto.mjs';

test('backup restores exact bytes and authenticates archive, expiry and key', () => {
  const key = randomBytes(32),
    data = randomBytes(4096);
  const envelope = encryptArchive(
    data,
    { expiresAt: new Date(Date.now() + 60000).toISOString() },
    key,
  );
  assert.deepEqual(decryptArchive(envelope, key), data);
  assert.throws(() => decryptArchive(envelope, randomBytes(32)));
  const damaged = structuredClone(envelope);
  damaged.ciphertext = 'AA' + damaged.ciphertext.slice(2);
  assert.throws(() => decryptArchive(damaged, key));
  const changedExpiry = structuredClone(envelope);
  changedExpiry.header.expiresAt = new Date(Date.now() + 120000).toISOString();
  assert.throws(() => decryptArchive(changedExpiry, key));
  assert.throws(() => decryptArchive(envelope, key, Date.now() + 60001), /expired/);
});
