import { NextResponse } from 'next/server';
import { authClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import {
  createRecoveryGrant,
  recoveryCookie,
  recoveryCookieOptions,
} from '@/lib/password-recovery';
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const flowId = url.searchParams.get('sb_flow_id');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  let destination = '/login?error=confirmation';
  try {
    if (!url.searchParams.has('error') && (code || (tokenHash && type === 'email'))) {
      const db = await authClient();
      const { data, error } = code
        ? await (flowId === null
            ? db.auth.exchangeCodeForSession(code)
            : db.auth.exchangeCodeForSession(code, { flowId }))
        : await db.auth.verifyOtp({ token_hash: tokenHash!, type: 'email' });
      if (!error) {
        if (
          code &&
          data &&
          'redirectType' in data &&
          data.redirectType === 'recovery' &&
          data.session &&
          data.user
        ) {
          (await cookies()).set(
            recoveryCookie,
            createRecoveryGrant(data.user.id, data.session.access_token),
            recoveryCookieOptions,
          );
          destination = '/reset-password';
        } else destination = '/onboarding';
      }
    }
  } catch {
    // Never log the callback URL, authorization code, token, or provider response.
    destination = '/login?error=confirmation';
  }
  const response = NextResponse.redirect(
    new URL(destination, process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || url.origin),
  );
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
