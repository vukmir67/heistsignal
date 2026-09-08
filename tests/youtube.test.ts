import { afterEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => ({ AppError: class extends Error {} }));
import { YoutubeClient, YTVideo } from '@/lib/youtube/client';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const source = {
  id: 'observed-video',
  snippet: {
    title: 'An observed video',
    publishedAt: '2026-09-08T12:00:00Z',
    channelId: 'channel',
  },
  contentDetails: {},
  statistics: { viewCount: '120' },
};
it('accepts unavailable duration without inventing one or dropping the video', async () => {
  vi.stubEnv('YOUTUBE_API_KEY', 'test-only');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ items: [source] })));
  const videos = await new YoutubeClient().videos(['observed-video']);
  expect(videos).toHaveLength(1);
  expect(videos[0].id).toBe('observed-video');
  expect(videos[0].contentDetails.duration).toBe('');
  expect(videos[0].statistics.viewCount).toBe(120);
});
it('still rejects malformed required metadata and preserves a supplied duration', () => {
  expect(YTVideo.safeParse({ ...source, snippet: {} }).success).toBe(false);
  expect(
    YTVideo.parse({ ...source, contentDetails: { duration: 'PT3M' } }).contentDetails.duration,
  ).toBe('PT3M');
});
