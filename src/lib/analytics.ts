import 'server-only';
import { adminClient } from './supabase/server';
import { isDemo } from './env';
import type { Json } from '@/types/database';
export const EVENTS = [
  'signup',
  'onboarding_completed',
  'signal_viewed',
  'topic_analyzed',
  'content_generated',
  'topic_tracked',
  'competitor_added',
  'upgrade_clicked',
  'checkout_started',
  'subscription_started',
  'subscription_cancelled',
] as const;
export type ProductEvent = (typeof EVENTS)[number];
export async function recordEvent(userId: string, event: ProductEvent, metadata: Json = {}) {
  if (isDemo()) return;
  try {
    const { error } = await adminClient()
      .from('usage_events')
      .insert({ user_id: userId, event_type: event, metadata });
    if (error) console.error('Analytics event unavailable');
  } catch {
    console.error('Analytics event unavailable');
  }
}
