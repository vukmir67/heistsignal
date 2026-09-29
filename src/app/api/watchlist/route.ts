import { z } from 'zod';
import { cookies } from 'next/headers';
import { route, jsonBody } from '@/lib/http';
import { getDataset, demoPreferences } from '@/lib/data';
import { isDemo } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { PLANS } from '@/config/plans';
import { recordEvent } from '@/lib/analytics';
export const POST = route(async (req) => {
  const input = z
    .object({ topic_id: z.string().min(1).max(80), tracked: z.boolean() })
    .parse(await jsonBody(req));
  if (!isDemo()) await requireUser();
  const data = await getDataset();
  if (!data.topics.some((t) => t.id === input.topic_id))
    throw new AppError('This topic is outside your available signals.', 403);
  if (isDemo()) {
    const prefs = await demoPreferences();
    const watched = new Set(prefs.watched || data.watched_topic_ids);
    if (input.tracked) watched.add(input.topic_id);
    else watched.delete(input.topic_id);
    const jar = await cookies();
    jar.set('heist-demo', JSON.stringify({ ...prefs, watched: [...watched] }), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 2592000,
    });
    return { tracked: input.tracked, is_demo: true };
  }
  const user = await requireUser();
  const { plan, reviewUntil } = await getEntitlement(user.id);
  if (!PLANS[plan].watchlists && !reviewUntil)
    throw new AppError('Topic watchlists are available on Creator and above.', 403);
  const db = adminClient();
  checked(
    input.tracked
      ? await db.from('watchlists').upsert({ user_id: user.id, topic_id: input.topic_id })
      : await db.from('watchlists').delete().eq('user_id', user.id).eq('topic_id', input.topic_id),
  );
  if (input.tracked) await recordEvent(user.id, 'topic_tracked', { topic_id: input.topic_id });
  return { tracked: input.tracked };
});
