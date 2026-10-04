import 'server-only';
import { billingConfiguration } from './billing/config';
export const hasDatabase = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const hasGenerationProvider = () =>
  Boolean(process.env.OPENAI_API_KEY?.trim() && process.env.AI_MODEL?.trim());
export const hasBillingProvider = () => billingConfiguration().checkoutReady;
export function isDemo() {
  if (process.env.HEISTSIGNAL_MODE === 'live') return false;
  if (process.env.HEISTSIGNAL_MODE === 'demo') return true;
  return !hasDatabase();
}
