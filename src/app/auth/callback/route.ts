import { NextResponse } from 'next/server';
import { authClient } from '@/lib/supabase/server';
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  let destination = '/login?error=confirmation';
  try {
    if (!url.searchParams.has('error') && (code || (tokenHash && type === 'email'))) {
      const db = await authClient();
      const { error } = code
        ? await db.auth.exchangeCodeForSession(code)
        : await db.auth.verifyOtp({ token_hash: tokenHash!, type: 'email' });
      if (!error) destination = '/onboarding';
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
