import { z } from 'zod';
import { AppError, isAdminEmail, requireUser } from '@/lib/auth';
import { jsonBody, route } from '@/lib/http';
import { authClient } from '@/lib/supabase/server';
import { limitRequest } from '@/lib/rate-limit';

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('enroll'), password: z.string().min(1).max(128) }),
  z.object({ action: z.literal('verify'), factor_id: z.uuid(), code: z.string().regex(/^\d{6}$/) }),
]);
export const POST = route(async (req) => {
  const user = await requireUser();
  if (!isAdminEmail(user.email)) throw new AppError('Administrator access required.', 403);
  await limitRequest('admin-mfa', user.id, 5, 60);
  const input = schema.parse(await jsonBody(req));
  const db = await authClient();
  const { data: factors, error: factorError } = await db.auth.mfa.listFactors();
  if (factorError) throw new AppError('Verification is temporarily unavailable.', 503);
  if (input.action === 'enroll') {
    if (factors.totp.some((f) => f.status === 'verified'))
      throw new AppError('Verify with your existing authenticator.', 409);
    // A stolen session alone cannot enroll a privileged factor: require the account password.
    const { data, error } = await db.auth.signInWithPassword({
      email: user.email!,
      password: input.password,
    });
    if (error || data.user?.id !== user.id)
      throw new AppError('Unable to verify account credentials.', 401);
    const enrolled = await db.auth.mfa.enroll({ factorType: 'totp', issuer: 'HeistSignal' });
    if (enrolled.error)
      throw new AppError('Unable to set up an authenticator. Contact support.', 503);
    return {
      factor_id: enrolled.data.id,
      qr: enrolled.data.totp.qr_code,
      secret: enrolled.data.totp.secret,
    };
  }
  // `totp` contains only verified factors; initial enrollment is returned in `all`.
  if (!factors.all.some((f) => f.id === input.factor_id && f.factor_type === 'totp'))
    throw new AppError('Authenticator not found.', 403);
  const { error } = await db.auth.mfa.challengeAndVerify({
    factorId: input.factor_id,
    code: input.code,
  });
  if (error)
    throw new AppError('Unable to verify this code. Try the current authenticator code.', 400);
  return { redirect: '/admin' };
});
