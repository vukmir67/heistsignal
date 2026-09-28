import { z } from 'zod';
import { authClient } from '@/lib/supabase/server';
import { route, jsonBody } from '@/lib/http';
import { AppError } from '@/lib/auth';
import { isDemo } from '@/lib/env';
import { limitAuthentication } from '@/lib/rate-limit';
import { legalVersion } from '@/lib/legal';
const schema = z.object({
  action: z.enum(['login', 'signup', 'logout']),
  email: z.email().max(254).optional(),
  password: z.string().min(10, 'Use at least 10 characters.').max(128).optional(),
  accepted_policies: z.boolean().optional(),
});
export const POST = route(async (req) => {
  if (isDemo())
    throw new AppError(
      'Authentication is not connected. Explore the demo workspace without creating an account.',
      503,
    );
  const input = schema.parse(await jsonBody(req));
  if (input.action === 'signup' && input.accepted_policies !== true)
    throw new AppError('Please accept the Terms and Privacy Notice before creating an account.');
  await limitAuthentication(input.action, input.email);
  const db = await authClient();
  if (input.action === 'logout') {
    const { error } = await db.auth.signOut();
    if (error) throw new AppError('Unable to sign out. Please try again.', 503);
    return { redirect: '/' };
  }
  if (!input.email || !input.password) throw new AppError('Email and password are required.');
  const { data, error } =
    input.action === 'login'
      ? await db.auth.signInWithPassword({ email: input.email, password: input.password })
      : await db.auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: {
              accepted_policies: true,
              terms_version: legalVersion,
              privacy_version: legalVersion,
            },
            emailRedirectTo: `${process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin}/auth/callback`,
          },
        });
  if (error)
    throw new AppError(
      input.action === 'login'
        ? 'Unable to sign in. Check your email and password.'
        : 'Unable to create an account. Try again later.',
      400,
    );
  return data.session
    ? { redirect: input.action === 'signup' ? '/onboarding' : '/dashboard' }
    : { message: 'Check your email to confirm your account, then sign in.' };
});
