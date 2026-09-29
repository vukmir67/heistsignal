import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { authClient, adminClient, checked } from './supabase/server';
import { isDemo } from './env';
import { activePlan } from '@/config/plans';
import { reviewAccessUntil } from '@/config/review-access';
import type { Plan } from '@/types/domain';
export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
    public retryAfter?: number,
  ) {
    super(message);
  }
}
export const currentUser = cache(async () => {
  if (isDemo()) return null;
  try {
    const supabase = await authClient();
    const { data, error } = await supabase.auth.getUser();
    return error || !data.user?.email_confirmed_at ? null : data.user;
  } catch {
    return null;
  }
});
export function isAdminEmail(email?: string) {
  return (
    !!email &&
    (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .includes(email.toLowerCase())
  );
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new AppError('Please sign in to continue.', 401);
  return user;
}
export async function requirePageUser() {
  if (isDemo()) return null;
  const user = await currentUser();
  if (!user) redirect('/login');
  return user;
}
export async function requireAdmin() {
  const user = await requireUser();
  if (!user.email_confirmed_at || !isAdminEmail(user.email))
    throw new AppError('Administrator access required.', 403);
  if (process.env.NODE_ENV === 'production' || process.env.ADMIN_REQUIRE_MFA === 'true') {
    const db = await authClient();
    const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || data?.currentLevel !== 'aal2')
      throw new AppError('A verified MFA session is required for administrator access.', 403);
  }
  return user;
}
export const getEntitlement = cache(
  async (
    userId: string,
  ): Promise<{
    plan: Plan;
    reviewUntil?: string;
    subscription: Awaited<ReturnType<typeof loadSubscription>>;
  }> => {
    const subscription = await loadSubscription(userId);
    return {
      plan: activePlan(
        subscription?.plan || null,
        subscription?.status || null,
        subscription?.current_period_end,
      ),
      subscription,
      reviewUntil: reviewAccessUntil(userId, process.env.YOUTUBE_REVIEW_ACCESS),
    };
  },
);
async function loadSubscription(userId: string) {
  return checked(
    await adminClient().from('subscriptions').select('*').eq('user_id', userId).maybeSingle(),
  );
}
