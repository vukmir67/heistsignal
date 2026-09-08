import { z } from 'zod';
import { route, jsonBody } from '@/lib/http';
import { recordEvent } from '@/lib/analytics';
import { requireUser } from '@/lib/auth';
import { isDemo } from '@/lib/env';
export const POST = route(async (req) => {
  const input = z
    .object({
      event: z.enum(['signal_viewed', 'topic_analyzed', 'upgrade_clicked']),
      topic_id: z.string().max(80).optional(),
    })
    .parse(await jsonBody(req));
  if (!isDemo()) {
    const user = await requireUser();
    await recordEvent(user.id, input.event, { topic_id: input.topic_id });
  }
  return { ok: true };
});
