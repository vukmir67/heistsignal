import { z } from 'zod';
import { cookies } from 'next/headers';
import { route, jsonBody } from '@/lib/http';
import { isDemo } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { recordEvent } from '@/lib/analytics';
import { sendWelcome } from '@/lib/email';
import { PLANS } from '@/config/plans';
const schema = z.object({
  id: z.uuid().optional(),
  name: z.string().min(1).max(80),
  channel_url: z
    .string()
    .max(250)
    .refine(
      (s) =>
        !s ||
        /^@[\p{L}\p{N}_.-]{3,30}$/u.test(s) ||
        /^https:\/\/(www\.|m\.)?youtube\.com\/(channel\/UC[A-Za-z0-9_-]{22}|@[\p{L}\p{N}_.-]{3,30})\/?$/u.test(
          s,
        ),
      'Enter a YouTube @handle or channel URL.',
    )
    .default(''),
  subscriber_range: z.enum(['Not specified', 'Under 1K', '1K–10K', '10K–100K', '100K+']),
  content_type: z.enum(['Long-form', 'Shorts', 'Both']),
  upload_frequency: z.enum([
    'Weekly',
    'Twice a week',
    'Daily',
    'Monthly',
    'When there is a good topic',
  ]),
  topics_of_interest: z.array(z.string().max(80)).max(12),
  onboarding_completed: z.boolean(),
});
export const POST = route(async (req) => {
  const input = schema.parse(await jsonBody(req));
  if (isDemo()) {
    const jar = await cookies();
    jar.set('heist-demo-profile', JSON.stringify({ ...input, is_demo: true }), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 2592000,
    });
    return { ok: true, is_demo: true };
  }
  const user = await requireUser();
  const db = adminClient();
  const profiles =
    checked(await db.from('profiles').select('*').eq('user_id', user.id).order('created_at')) || [];
  const prior = input.id ? profiles.find((p) => p.id === input.id) : profiles[0];
  if (input.id && !prior) throw new AppError('Profile not found.', 404);
  const { plan } = await getEntitlement(user.id);
  const { id: profileId, ...fields } = input;
  void profileId;
  if (prior && !profiles.slice(0, PLANS[plan].profiles).some((p) => p.id === prior.id))
    throw new AppError('This profile is outside your current plan allowance.', 403);
  if (!prior)
    throw new AppError(
      'Your account profile is not ready. Please contact your workspace administrator.',
      409,
    );
  checked(await db.from('profiles').update(fields).eq('id', prior.id).eq('user_id', user.id));
  if (input.onboarding_completed && !prior.onboarding_completed) {
    await recordEvent(user.id, 'onboarding_completed');
    if (user.email) await sendWelcome(user.email);
  }
  return { ok: true };
});
