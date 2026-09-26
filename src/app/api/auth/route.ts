import { z } from 'zod';
import { authClient } from '@/lib/supabase/server';
import { route, jsonBody } from '@/lib/http';
import { AppError } from '@/lib/auth';
import { isDemo } from '@/lib/env';
const schema = z.object({
  action: z.enum(['login', 'signup', 'logout']),
  email: z.email().optional(),
  password: z.string().min(10, 'Use at least 10 characters.').max(128).optional(),
});
export const POST = route(async (req) => {
  if (isDemo())
    throw new AppError(
      'Authentication is not connected. Explore the demo workspace without creating an account.',
      503,
    );
  const input = schema.parse(await jsonBody(req));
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
