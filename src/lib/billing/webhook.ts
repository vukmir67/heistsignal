import { z } from 'zod';
export const PaddleEvent = z.object({
  event_id: z.string().min(1),
  event_type: z.string(),
  occurred_at: z.iso.datetime({ offset: true }),
  data: z.object({
    id: z.string(),
    customer_id: z.string(),
    transaction_id: z.string().nullable().optional(),
    status: z.enum(['active', 'trialing', 'past_due', 'paused', 'canceled']),
    items: z.array(z.object({ price: z.object({ id: z.string() }) })).min(1),
    custom_data: z.object({ checkout_id: z.uuid().optional() }).nullable().optional(),
    current_billing_period: z
      .object({ ends_at: z.iso.datetime({ offset: true }) })
      .nullable()
      .optional(),
    scheduled_change: z.object({ action: z.string() }).nullable().optional(),
  }),
});
export function shouldApplyEvent(last: string | null, incoming: string) {
  return !last || Date.parse(incoming) >= Date.parse(last);
}
