import { z } from 'zod';
import { cookies } from 'next/headers';
import { route, jsonBody } from '@/lib/http';
import { isDemo } from '@/lib/env';
import { getDataset, demoPreferences } from '@/lib/data';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { YoutubeClient } from '@/lib/youtube/client';
import { PLANS } from '@/config/plans';
export const POST = route(async (req) => {
  const input = z
    .object({ action: z.enum(['add', 'remove']), channel: z.string().min(1).max(250) })
    .parse(await jsonBody(req));
  if (isDemo()) {
    const data = await getDataset();
    const prefs = await demoPreferences();
    const tracked = new Set(prefs.tracked || data.tracked_channel_ids);
    const channel = data.channels.find(
      (c) => c.id === input.channel || c.title.toLowerCase() === input.channel.toLowerCase(),
    );
    if (!channel)
      throw new AppError(
        'Choose one of the sample channels in demo mode. Live YouTube handles require a connected workspace.',
      );
    if (input.action === 'add') tracked.add(channel.id);
    else tracked.delete(channel.id);
    const jar = await cookies();
    jar.set('heist-demo', JSON.stringify({ ...prefs, tracked: [...tracked] }), {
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
  if (input.action === 'remove') {
    z.uuid().parse(input.channel);
    checked(
      await db
        .from('tracked_channels')
        .delete()
        .eq('user_id', user.id)
        .eq('channel_id', input.channel),
    );
    return { ok: true };
  }
  const { plan, reviewUntil } = await getEntitlement(user.id);
  const channelLimit = Math.max(
    PLANS[plan].competitors,
    reviewUntil ? PLANS.creator.competitors : 0,
  );
  const count = await db
    .from('tracked_channels')
    .select('channel_id', { count: 'exact', head: true })
    .eq('user_id', user.id);
  checked(count);
  if ((count.count || 0) >= channelLimit)
    throw new AppError(
      'Your competitor limit has been reached. Upgrade your plan to track more channels.',
      403,
    );
  const recent = await db
    .from('usage_events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('event_type', 'competitor_lookup')
    .gte('created_at', new Date(Date.now() - 3600000).toISOString());
  checked(recent);
  if ((recent.count || 0) >= 10)
    throw new AppError('Please wait before adding more competitors.', 429);
  checked(
    await db.from('usage_events').insert({ user_id: user.id, event_type: 'competitor_lookup' }),
  );
  const source = await new YoutubeClient(0).resolveChannel(input.channel);
  const stored = checked(
    await db
      .from('channels')
      .upsert(
        {
          youtube_channel_id: source.id,
          title: source.snippet.title,
          subscriber_count: source.statistics.hiddenSubscriberCount
            ? null
            : (source.statistics.subscriberCount ?? null),
          video_count: source.statistics.videoCount || 0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'youtube_channel_id' },
      )
      .select('id')
      .single(),
  );
  if (!stored) throw new AppError('Unable to save channel.', 503);
  const added = await db.rpc('add_competitor', {
    p_user: user.id,
    p_channel: stored.id,
    p_limit: channelLimit,
  });
  if (added.error)
    throw new AppError('Unable to add a competitor. Check your plan allowance or try later.', 403);
  return { ok: true };
});
