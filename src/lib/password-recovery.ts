import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

export const recoveryCookie = 'heist-password-recovery';
export const recoveryLifetime = 600;
export const recoveryCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/api/auth/recovery',
  maxAge: recoveryLifetime,
};

function signature(value: string, userId: string, accessToken: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('Recovery signing is unavailable.');
  return createHmac('sha256', secret)
    .update(JSON.stringify(['password-recovery', value, userId, accessToken]))
    .digest('hex');
}

// Only the verified recovery callback issues this short-lived, session-bound proof.
export function createRecoveryGrant(userId: string, accessToken: string, now = Date.now()) {
  const expires = String(Math.floor(now / 1000) + recoveryLifetime);
  return `${expires}.${signature(expires, userId, accessToken)}`;
}

export function validRecoveryGrant(
  grant: string | undefined,
  userId: string,
  accessToken: string,
  now = Date.now(),
) {
  if (!grant || !/^\d{10}\.[a-f0-9]{64}$/.test(grant)) return false;
  const [expires, supplied] = grant.split('.');
  const remaining = Number(expires) - Math.floor(now / 1000);
  if (remaining <= 0 || remaining > recoveryLifetime) return false;
  return timingSafeEqual(
    Buffer.from(supplied, 'hex'),
    Buffer.from(signature(expires, userId, accessToken), 'hex'),
  );
}
