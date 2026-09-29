import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { demoDataset } from './demo';
import { isDemo } from './env';
import { adminClient, checked } from './supabase/server';
import { requirePageUser, getEntitlement, isAdminEmail } from './auth';
import { PLANS, usagePeriod } from '@/config/plans';
import type { Dataset, Topic, Channel } from '@/types/domain';
export async function demoPreferences() {
  const jar = await cookies();
  try {
    return JSON.parse(jar.get('heist-demo')?.value || '{}') as {
      watched?: string[];
      tracked?: string[];
      usage?: number;
      period?: string;
    };
  } catch {
    return {};
  }
}
export const getDataset = cache(async (): Promise<Dataset> => {
  if (isDemo()) {
    const data = demoDataset();
    const prefs = await demoPreferences();
    return {
      ...data,
      tracked_channel_ids: prefs.tracked || data.tracked_channel_ids,
      watched_topic_ids: prefs.watched || data.watched_topic_ids,
      usage: prefs.period === usagePeriod('free') ? prefs.usage || 0 : 0,
      generation_limit: 3,
    };
  }
  const user = await requirePageUser();
  const empty: Dataset = {
    mode: 'live',
    topics: [],
    channels: [],
    updated_at: null,
    tracked_channel_ids: [],
    watched_topic_ids: [],
    plan: 'free',
    usage: 0,
    generation_limit: 3,
    total_signals: 0,
    is_admin: !!user?.email_confirmed_at && isAdminEmail(user?.email),
    email: user?.email,
  };
  if (!user) return empty;
  try {
    const db = adminClient();
    const { plan, reviewUntil } = await getEntitlement(user.id);
    const [signalsResult, tracksResult, watchesResult, usageResult] = await Promise.all([
      db.rpc('latest_signals', {}),
      db.from('tracked_channels').select('*').eq('user_id', user.id),
      db.from('watchlists').select('*').eq('user_id', user.id),
      db
        .from('generation_reservations')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'complete')
        .gte('created_at', usagePeriod(plan)),
    ]);
    const signals = (checked(signalsResult) || []).sort(
      (a, b) => b.opportunity_score - a.opportunity_score,
    );
    const tracks = checked(tracksResult) || [];
    const watches = checked(watchesResult) || [];
    checked(usageResult);
    let allowed = signals.map((s) => s.topic_id);
    if (plan === 'free' && !reviewUntil) {
      allowed =
        checked(
          await db.rpc('daily_topics', {
            p_user: user.id,
            p_day: new Date().toISOString().slice(0, 10),
            p_candidates: allowed,
            p_limit: PLANS.free.signals,
          }),
        ) || [];
    }
    const topics = signals
      .filter((s) => allowed.includes(s.topic_id))
      .map((s) => s.analytics as unknown as Topic);
    const channelIds = [
      ...new Set([
        ...tracks.map((t) => t.channel_id),
        ...topics.flatMap((t) => t.videos.map((v) => v.channel_id)),
      ]),
    ];
    const channels: Channel[] = [];
    for (let i = 0; i < channelIds.length; i += 100)
      channels.push(
        ...(checked(
          await db
            .from('channels')
            .select('*')
            .in('id', channelIds.slice(i, i + 100))
            .eq('is_demo', false),
        ) || []),
      );
    const updated =
      signals
        .map((s) => s.created_at)
        .sort()
        .at(-1) || null;
    const stale = updated && Date.now() - Date.parse(updated) > 12 * 3600000;
    return {
      ...empty,
      topics,
      channels: channels || [],
      updated_at: updated,
      plan,
      reviewUntil,
      generation_limit: PLANS[plan].generations,
      usage: usageResult.count || 0,
      total_signals: signals.length,
      tracked_channel_ids: tracks.map((t) => t.channel_id),
      watched_topic_ids: watches.map((w) => w.topic_id),
      ...(stale
        ? {
            error:
              'The latest scan is older than 12 hours. Scores may be stale; the last available data is shown.',
          }
        : {}),
    };
  } catch {
    return {
      ...empty,
      error:
        'The live data service is unavailable. Your workspace has not been replaced with demo data. Please try again later.',
    };
  }
});
