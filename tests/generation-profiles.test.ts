import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ eq: vi.fn(), limit: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({
  adminClient: () => ({ from: () => ({ select: () => ({ eq: mocks.eq }) }) }),
  checked: <T>({ data }: { data: T }) => data,
}));
import { generationProfiles, selectGenerationProfile } from '@/lib/ai/profiles';
import type { GenerationProfile } from '@/lib/ai/profiles';
const first: GenerationProfile = {
  id: 'first',
  name: 'Main',
  content_type: 'Long-form',
  topics_of_interest: ['Evidence'],
  upload_frequency: 'Weekly',
  subscriber_range: 'Under 1K',
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.eq.mockReturnValue({ order: () => ({ limit: mocks.limit }) });
  mocks.limit.mockResolvedValue({ data: [first], error: null });
});
it.each([
  ['free', 1],
  ['creator', 1],
  ['pro', 1],
  ['studio', 5],
] as const)('loads only owned, plan-allowed profiles for %s', async (plan, limit) => {
  expect(await generationProfiles('owner', plan)).toEqual([first]);
  expect(mocks.eq).toHaveBeenCalledWith('user_id', 'owner');
  expect(mocks.limit).toHaveBeenCalledWith(limit);
});
it('rejects foreign, missing and out-of-plan profile IDs instead of using browser-supplied preferences', () => {
  expect(selectGenerationProfile([first])).toEqual(first);
  expect(selectGenerationProfile([first], 'first')).toEqual(first);
  expect(() => selectGenerationProfile([first], 'foreign')).toThrow(/current plan/);
  expect(() => selectGenerationProfile([])).toThrow(/current plan/);
});
