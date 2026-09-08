import { createHmac, timingSafeEqual } from 'node:crypto';
export function verifyPaddleSignature(
  raw: string,
  header: string | null,
  secret: string,
  now = Math.floor(Date.now() / 1000),
  tolerance = 300,
) {
  if (!header || !secret) return false;
  const parts = header.split(';').map((v) => v.trim().split('='));
  const ts = parts.find(([k]) => k === 'ts')?.[1];
  const hashes = parts.filter(([k]) => k === 'h1').map(([, v]) => v);
  if (!ts || !/^\d+$/.test(ts) || Math.abs(now - Number(ts)) > tolerance) return false;
  const expected = createHmac('sha256', secret).update(`${ts}:${raw}`).digest();
  return hashes.some((hash) => {
    if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return false;
    const received = Buffer.from(hash, 'hex');
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}
