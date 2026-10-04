import { z } from 'zod';
import { cookies } from 'next/headers';
import { route, jsonBody } from '@/lib/http';
import { isDemo, hasGenerationProvider } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { getDataset, demoPreferences } from '@/lib/data';
import { PLANS, usagePeriod } from '@/config/plans';
import { adminClient, checked } from '@/lib/supabase/server';
import { demoPack } from '@/lib/ai/demo-pack';
import { generatePack } from '@/lib/ai/client';
import { generationProfiles, selectGenerationProfile } from '@/lib/ai/profiles';
import type { Json } from '@/types/database';
export const maxDuration = 90;
export const POST = route(async (req) => {
  const input = z
    .object({
      topic_id: z.string().max(80),
      angle: z.string().min(1).max(300),
      format: z.enum(['Long-form', 'Shorts', 'Both']),
      request_id: z.uuid(),
      profile_id: z.uuid().optional(),
    })
    .parse(await jsonBody(req));
  if (!isDemo()) await requireUser();
  const data = await getDataset();
  const topic = data.topics.find((t) => t.id === input.topic_id);
  if (!topic) throw new AppError('Select an available topic first.', 403);
  if (isDemo()) {
    const prefs = await demoPreferences();
    if (data.usage >= 3)
      throw new AppError(
        'You have used the three sample packs for this week. You can still explore all demo analytics.',
        429,
      );
    const jar = await cookies();
    jar.set(
      'heist-demo',
      JSON.stringify({ ...prefs, usage: data.usage + 1, period: usagePeriod('free') }),
      {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 2592000,
      },
    );
    return {
      pack: demoPack(topic, input.angle),
      is_demo: true,
      model: 'demo-template',
      remaining: 2 - data.usage,
    };
  }
  if (!hasGenerationProvider())
    throw new AppError(
      'AI content generation is not connected. Your topic analytics remain available.',
      503,
    );
  const user = await requireUser();
  const { plan } = await getEntitlement(user.id);
  const profile = selectGenerationProfile(
    await generationProfiles(user.id, plan),
    input.profile_id,
  );
  const db = adminClient();
  const reservation = await db.rpc('reserve_generation', {
    p_user: user.id,
    p_request: input.request_id,
    p_period: usagePeriod(plan),
    p_limit: PLANS[plan].generations,
  });
  if (reservation.error || !reservation.data)
    throw new AppError(
      'Unable to reserve generation allowance. Check your allowance and wait before trying again.',
      429,
    );
  try {
    const result = await generatePack(topic, input.angle, input.format, plan === 'studio', profile);
    checked(
      await db.rpc('complete_generation', {
        p_reservation: reservation.data,
        p_user: user.id,
        p_topic: topic.id,
        p_context: result.context as unknown as Json,
        p_output: result.pack as unknown as Json,
        p_model: result.model,
        p_tokens: result.token_usage,
      }),
    );
    return {
      pack: result.pack,
      is_demo: false,
      model: result.model,
      remaining: Math.max(0, PLANS[plan].generations - data.usage - 1),
    };
  } catch (error) {
    await db
      .from('generation_reservations')
      .update({ status: 'failed' })
      .eq('id', reservation.data)
      .eq('status', 'pending');
    throw error;
  }
});
