import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

export function encryptArchive(archive, metadata, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const header = { ...metadata, sha256: createHash('sha256').update(archive).digest('hex') };
  cipher.setAAD(Buffer.from(JSON.stringify(header)));
  const ciphertext = Buffer.concat([cipher.update(archive), cipher.final()]);
  return {
    header,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

export function decryptArchive(envelope, key, now = Date.now()) {
  const expiry = Date.parse(envelope.header.expiresAt);
  if (!Number.isFinite(expiry) || now >= expiry)
    throw new Error('Backup expired; restoration refused.');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64'));
  decipher.setAAD(Buffer.from(JSON.stringify(envelope.header)));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const archive = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
    decipher.final(),
  ]);
  if (createHash('sha256').update(archive).digest('hex') !== envelope.header.sha256)
    throw new Error('Archive digest mismatch.');
  return archive;
}
