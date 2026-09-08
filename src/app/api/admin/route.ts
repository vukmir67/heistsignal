import { z } from 'zod';
import { route, jsonBody } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { opportunityScore, DEFAULT_WEIGHTS } from '@/lib/scoring';
import { recalculate } from '@/lib/jobs/recalculate';
export const maxDuration = 300;
const weight = z.number().min(0).max(1);
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('query'), id: z.uuid(), enabled: z.boolean() }),
  z.object({
    action: z.literal('weights'),
    weights: z.object({
      velocity: weight,
      breakout: weight,
      competition: weight,
      freshness: weight,
      confidence: weight,
    }),
  }),
  z.object({ action: z.literal('recalculate') }),
]);
export const POST = route(async (req) => {
  await requireAdmin();
  const input = schema.parse(await jsonBody(req));
  const db = adminClient();
  if (input.action === 'query') {
    checked(await db.from('search_queries').update({ enabled: input.enabled }).eq('id', input.id));
    return { ok: true };
  }
  if (input.action === 'weights') {
    opportunityScore(DEFAULT_WEIGHTS, input.weights);
    checked(
      await db.from('app_config').upsert({
        key: 'score_weights',
        value: input.weights,
        updated_at: new Date().toISOString(),
      }),
    );
    return { ok: true };
  }
  return recalculate();
});
