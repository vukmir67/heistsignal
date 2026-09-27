import 'server-only';
export const hasDatabase = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const hasGenerationProvider = () =>
  Boolean(process.env.OPENAI_API_KEY?.trim() && process.env.AI_MODEL?.trim());
export const hasBillingProvider = () =>
  Boolean(
    process.env.PADDLE_API_KEY?.trim() &&
    process.env.PADDLE_WEBHOOK_SECRET?.trim() &&
    process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim() &&
    process.env.PADDLE_PRICE_CREATOR?.trim() &&
    process.env.PADDLE_PRICE_PRO?.trim() &&
    process.env.PADDLE_PRICE_STUDIO?.trim(),
  );
export function isDemo() {
  if (process.env.HEISTSIGNAL_MODE === 'live') return false;
  if (process.env.HEISTSIGNAL_MODE === 'demo') return true;
  return !hasDatabase();
}
