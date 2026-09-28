import { cookies } from 'next/headers';
import { z } from 'zod';
import { authClient } from '@/lib/supabase/server';
import { route, jsonBody } from '@/lib/http';
import { AppError } from '@/lib/auth';
import { isDemo } from '@/lib/env';
import { recoveryCookie, recoveryCookieOptions, validRecoveryGrant } from '@/lib/password-recovery';
import { limitAuthentication } from '@/lib/rate-limit';

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('request'), email: z.email().max(254) }),
  z.object({
    action: z.literal('update'),
    password: z.string().min(10, 'Use at least 10 characters.').max(128),
  }),
]);

export const POST = route(async (req) => {
  if (isDemo()) throw new AppError('Password recovery is unavailable in the demo.', 503);
  const input = schema.parse(await jsonBody(req));
  await limitAuthentication('recovery', input.action === 'request' ? input.email : undefined);
  const db = await authClient();
  if (input.action === 'request') {
    const origin =
      process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const { error } = await db.auth.resetPasswordForEmail(input.email, {
      redirectTo: `${origin}/auth/callback`,
    });
    // Do not reveal whether an address belongs to an account. Provider rate limits still apply.
    if (error && error.status === 429)
      throw new AppError('Please wait before requesting another reset email.', 429);
    if (error && (!error.status || error.status >= 500))
      throw new AppError('Email delivery is temporarily unavailable. Please try again later.', 503);
    return {
      message:
        'If an account exists for this email, a reset link will arrive shortly. Open the newest link in this browser. Check your spam folder too.',
    };
  }
  const store = await cookies();
  const { data: userData, error: userError } = await db.auth.getUser();
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  if (
    userError ||
    sessionError ||
    !userData.user ||
    !sessionData.session ||
    !validRecoveryGrant(
      store.get(recoveryCookie)?.value,
      userData.user.id,
      sessionData.session.access_token,
    )
  )
    throw new AppError('Open a new password reset link before changing your password.', 401);
  const { error } = await db.auth.updateUser({ password: input.password });
  if (error)
    throw new AppError(
      'Unable to update the password. Try a different password or request a new link.',
      400,
    );
  store.set(recoveryCookie, '', { ...recoveryCookieOptions, maxAge: 0 });
  return { redirect: '/dashboard' };
});
