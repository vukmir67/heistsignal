import 'server-only';
import { z } from 'zod';
import { AppError } from '@/lib/auth';
const thumbnail = z.object({ url: z.url() }).optional();
const snippet = z.object({
  title: z.string(),
  description: z.string().optional().default(''),
  publishedAt: z.string(),
  channelId: z.string().optional(),
  thumbnails: z.object({ medium: thumbnail, default: thumbnail }).optional(),
});
const statistic = z.coerce.number().nonnegative();
export const YTVideo = z.object({
  id: z.string(),
  snippet,
  // Some returned videos omit duration. Empty means unknown, matching the database convention.
  contentDetails: z.object({ duration: z.string().optional().default('') }),
  statistics: z.object({
    viewCount: statistic.optional(),
    likeCount: statistic.optional(),
    commentCount: statistic.optional(),
  }),
});
export const YTChannel = z.object({
  id: z.string(),
  snippet,
  statistics: z.object({
    subscriberCount: statistic.optional(),
    hiddenSubscriberCount: z.boolean().optional(),
    videoCount: statistic.optional(),
  }),
});
export type YoutubeVideo = z.infer<typeof YTVideo>;
export type YoutubeChannel = z.infer<typeof YTChannel>;
export class YoutubeClient {
  searchCalls = 0;
  readCalls = 0;
  constructor(
    private searchBudget = 15,
    private onUsage?: (kind: 'search' | 'read') => Promise<void>,
  ) {}
  private async request(endpoint: string, params: Record<string, string>) {
    if (!process.env.YOUTUBE_API_KEY) throw new AppError('YouTube API is not configured.', 503);
    if (endpoint === 'search') {
      if (this.searchCalls >= this.searchBudget)
        throw new AppError('YouTube search budget exhausted for this scan.', 429);
      this.searchCalls++;
      await this.onUsage?.('search');
    } else {
      this.readCalls++;
      await this.onUsage?.('read');
    }
    const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
    Object.entries({ ...params, key: process.env.YOUTUBE_API_KEY }).forEach(([k, v]) =>
      url.searchParams.set(k, v),
    );
    let res: Response;
    try {
      res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
    } catch {
      throw new AppError('YouTube API is temporarily unavailable.', 502);
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const reason = body?.error?.errors?.[0]?.reason;
      if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded')
        throw new AppError(
          'YouTube daily quota exhausted. Cached analytics remain available until the next successful scan.',
          429,
        );
      throw new AppError(`YouTube request failed (${res.status}).`, 502);
    }
    return res.json();
  }
  async search(query: string, channelId?: string) {
    const body = await this.request('search', {
      part: 'snippet',
      q: query,
      type: 'video',
      order: 'date',
      maxResults: '50',
      publishedAfter: new Date(Date.now() - 7 * 86400000).toISOString(),
      ...(channelId ? { channelId } : {}),
    });
    return z
      .object({ items: z.array(z.object({ id: z.object({ videoId: z.string().optional() }) })) })
      .parse(body)
      .items.map((i) => i.id.videoId)
      .filter((id): id is string => !!id);
  }
  async videos(ids: string[]) {
    const result: YoutubeVideo[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const body = await this.request('videos', {
        part: 'snippet,statistics,contentDetails',
        id: ids.slice(i, i + 50).join(','),
      });
      result.push(...z.object({ items: z.array(YTVideo) }).parse(body).items);
    }
    return result;
  }
  async channels(ids: string[]) {
    const result: YoutubeChannel[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const body = await this.request('channels', {
        part: 'snippet,statistics',
        id: ids.slice(i, i + 50).join(','),
      });
      result.push(...z.object({ items: z.array(YTChannel) }).parse(body).items);
    }
    return result;
  }
  async resolveChannel(input: string) {
    const value = input.trim();
    let handle = value;
    let id = '';
    if (value.startsWith('https://')) {
      const url = new URL(value);
      if (!['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname))
        throw new AppError('Enter a youtube.com channel URL or @handle.');
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'channel') id = parts[1] || '';
      else handle = parts[0] || '';
    }
    if (/^UC[A-Za-z0-9_-]{22}$/.test(value)) id = value;
    if (id && !/^UC[A-Za-z0-9_-]{22}$/.test(id)) throw new AppError('Invalid YouTube channel ID.');
    if (!id && !/^@[\p{L}\p{N}_.-]{3,30}$/u.test(handle))
      throw new AppError('Use a YouTube @handle or /channel/ URL.');
    const body = await this.request('channels', {
      part: 'snippet,statistics',
      ...(id ? { id } : { forHandle: handle }),
    });
    const channel = z.object({ items: z.array(YTChannel) }).parse(body).items[0];
    if (!channel) throw new AppError('No channel found. Check the handle and try again.');
    return channel;
  }
}
