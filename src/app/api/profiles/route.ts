import { z } from 'zod';
import { route, jsonBody } from '@/lib/http';
import { isDemo } from '@/lib/env';
import { requireUser, getEntitlement, AppError } from '@/lib/auth';
import { adminClient } from '@/lib/supabase/server';
import { PLANS } from '@/config/plans';
export const POST = route(async (req) => {
  if (isDemo())
    throw new AppError('Additional creator profiles require a connected Studio account.', 409);
  const user = await requireUser();
  const input = z.object({ name: z.string().min(1).max(80) }).parse(await jsonBody(req));
  const { plan } = await getEntitlement(user.id);
  const result = await adminClient().rpc('create_creator_profile', {
    p_user: user.id,
    p_name: input.name,
    p_limit: PLANS[plan].profiles,
  });
  if (result.error)
    throw new AppError('Unable to create a profile. Check your plan allowance or try later.', 403);
  return { id: result.data };
});
