import { afterEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/server', () => ({
  adminClient: () => ({ rpc }),
  checked: ({ data, error }: { data: boolean; error: unknown }) => {
    if (error) throw new Error('Database unavailable');
    return data;
  },
}));
import { limitRequest, limitAuthentication } from '@/lib/rate-limit';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it('uses keyed identities, shared counters and a fail-closed unavailable state', async () => {
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only-key');
  rpc.mockResolvedValue({ data: true, error: null });
  await limitAuthentication('login', 'Account@Example.test');
  const args = rpc.mock.calls[1][1];
  expect(args.p_key).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(rpc.mock.calls)).not.toContain('Account@Example.test');
  expect(args.p_limit).toBe(10);
  rpc.mockResolvedValue({ data: false, error: null });
  await expect(limitRequest('scope', 'user', 2, 60)).rejects.toMatchObject({ status: 429 });
  rpc.mockResolvedValue({ data: null, error: { message: 'outage' } });
  await expect(limitRequest('scope', 'user', 2, 60)).rejects.toThrow('Database unavailable');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  await expect(limitRequest('scope', 'user', 2, 60)).rejects.toMatchObject({ status: 503 });
});
