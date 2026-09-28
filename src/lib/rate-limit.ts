import 'server-only';
import { createHmac } from 'node:crypto';
import { adminClient, checked } from './supabase/server';
import { AppError } from './auth';

// Shared PostgreSQL counters survive restarts and multiple application instances.
// Do not trust client-controlled forwarding headers or store plain email addresses.
export async function limitRequest(
  scope: string,
  identity: string,
  limit: number,
  seconds: number,
) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new AppError('Request protection is temporarily unavailable.', 503);
  const key = createHmac('sha256', secret)
    .update(JSON.stringify(['request-limit', scope, identity]))
    .digest('hex');
  const allowed = checked(
    await adminClient().rpc('consume_request_limit', {
      p_key: key,
      p_limit: limit,
      p_seconds: seconds,
    }),
  );
  if (!allowed)
    throw new AppError('Too many requests. Please wait before trying again.', 429, seconds);
}

export async function limitAuthentication(action: string, email?: string) {
  await limitRequest('auth-global', 'shared', 120, 60);
  if (email) await limitRequest(`auth-${action}`, email.trim().toLowerCase(), 10, 900);
}
