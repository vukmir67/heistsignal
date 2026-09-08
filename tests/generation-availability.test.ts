import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDataset: vi.fn(),
  adminClient: vi.fn(),
  generatePack: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('@/lib/http', () => ({
  route: (handler: (request: Request) => Promise<unknown>) => handler,
  jsonBody: (request: Request) => request.json(),
}));
vi.mock('@/lib/auth', () => ({
  requireUser: mocks.requireUser,
  getEntitlement: vi.fn(),
  AppError: class extends Error {
    constructor(
      message: string,
      public status: number,
    ) {
      super(message);
    }
  },
}));
vi.mock('@/lib/data', () => ({ getDataset: mocks.getDataset, demoPreferences: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ adminClient: mocks.adminClient, checked: vi.fn() }));
vi.mock('@/lib/ai/client', () => ({ generatePack: mocks.generatePack }));
import { POST } from '@/app/api/generate/route';

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('HEISTSIGNAL_MODE', 'live');
  mocks.requireUser.mockResolvedValue({ id: 'user' });
  mocks.getDataset.mockResolvedValue({ topics: [{ id: 'topic' }] });
});
afterEach(() => vi.unstubAllEnvs());
const request = () =>
  new Request('http://localhost/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic_id: 'topic',
      angle: 'Evidence first',
      format: 'Both',
      request_id: '00000000-0000-4000-8000-000000000001',
    }),
  });

it.each([
  ['', 'model'],
  ['test-key', ''],
  ['  ', 'model'],
])('rejects missing provider configuration before touching quotas (%s, %s)', async (key, model) => {
  vi.stubEnv('OPENAI_API_KEY', key);
  vi.stubEnv('AI_MODEL', model);
  await expect(POST(request())).rejects.toMatchObject({ status: 503 });
  expect(mocks.requireUser).toHaveBeenCalled();
  expect(mocks.adminClient).not.toHaveBeenCalled();
  expect(mocks.generatePack).not.toHaveBeenCalled();
});

it('still checks authentication before reporting provider availability', async () => {
  vi.stubEnv('OPENAI_API_KEY', '');
  mocks.requireUser.mockRejectedValue(new Error('Authentication required'));
  await expect(POST(request())).rejects.toThrow('Authentication required');
  expect(mocks.getDataset).not.toHaveBeenCalled();
  expect(mocks.adminClient).not.toHaveBeenCalled();
});
