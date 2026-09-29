'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, ArrowUpRight, Zap, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { EmptyState, ScoreBadge } from './radar';
import type { Dataset } from '@/types/domain';
import { compact } from '@/lib/utils';
import { breakout } from '@/lib/scoring';
import { PLANS } from '@/config/plans';
export function CompetitorsView({ data }: { data: Dataset }) {
  const [channel, setChannel] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const tracked = data.channels.filter((c) => data.tracked_channel_ids.includes(c.id));
  const available = data.channels.filter((c) => !data.tracked_channel_ids.includes(c.id));
  const windows = data.topics
    .map((t) => ({
      topic: t,
      covered: new Set(
        t.videos
          .filter((v) => data.tracked_channel_ids.includes(v.channel_id))
          .map((v) => v.channel_id),
      ).size,
    }))
    .filter(
      (w) =>
        w.topic.score.total >= 75 && w.covered <= Math.max(0, Math.floor(tracked.length * 0.25)),
    );
  async function change(action: 'add' | 'remove', value: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, channel: value }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success(
        action === 'add'
          ? 'Competitor added. New videos will appear after the next central scan.'
          : 'Competitor removed',
      );
      setChannel('');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update competitor list.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">KNOW WHAT YOUR NICHE IS MAKING</div>
          <h1>
            Competitors<span className="heading-dot">.</span>
          </h1>
          <p>Their latest uploads, their breakout topics, and your next opening.</p>
        </div>
        <span className="tag">
          {tracked.length} /{' '}
          {Math.max(PLANS[data.plan].competitors, data.reviewUntil ? PLANS.creator.competitors : 0)}{' '}
          CHANNELS
        </span>
      </div>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (channel) void change('add', channel);
        }}
      >
        {data.mode === 'demo' ? (
          <select
            aria-label="Choose sample competitor"
            required
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            style={{ flex: 1 }}
          >
            <option value="">Add a sample channel…</option>
            {available.map((c) => (
              <option value={c.id} key={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        ) : (
          <input
            aria-label="YouTube channel URL or handle"
            placeholder="YouTube @handle or channel URL"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            maxLength={250}
            required
          />
        )}
        <Button disabled={busy || !channel}>
          <Plus size={16} />
          Add competitor
        </Button>
      </form>
      {tracked.length ? (
        <div className="channel-grid">
          {tracked.map((c) => {
            const videos = data.topics
              .flatMap((t) => t.videos)
              .filter((v) => v.channel_id === c.id)
              .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
            const unique = [...new Map(videos.map((v) => [v.id, v])).values()];
            const topics = data.topics.filter((t) => t.videos.some((v) => v.channel_id === c.id));
            return (
              <article className="panel channel-card" key={c.id}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <div className="avatar">
                    {c.title
                      .split(' ')
                      .map((s) => s[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <button
                    className="icon-button"
                    aria-label={`Remove ${c.title}`}
                    onClick={() => change('remove', c.id)}
                    disabled={busy}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <h3>
                  {c.is_demo ? (
                    c.title
                  ) : (
                    <a
                      href={`https://www.youtube.com/channel/${c.youtube_channel_id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {c.title} ↗
                    </a>
                  )}
                </h3>
                <p>
                  {c.subscriber_count === null
                    ? 'Subscriber count hidden'
                    : `${compact(c.subscriber_count)} subscribers`}
                  {c.is_demo ? ' · DEMO CHANNEL' : ''}
                </p>
                <div className="channel-stats">
                  <div>
                    <strong>{unique.length}</strong>
                    <small>COLLECTED VIDEOS</small>
                  </div>
                  <div>
                    <strong>
                      {
                        unique.filter(
                          (v) =>
                            breakout(
                              v.snapshots.at(-1)?.views || 0,
                              c.subscriber_count,
                              v.baseline_views,
                            ).is_breakout,
                        ).length
                      }
                    </strong>
                    <small>BREAKOUTS</small>
                  </div>
                  <div>
                    <strong>{topics.length}</strong>
                    <small>TOPICS</small>
                  </div>
                </div>
                <div className="eyebrow" style={{ fontSize: 9 }}>
                  LATEST COLLECTED UPLOADS
                </div>
                {unique.length ? (
                  unique.slice(0, 3).map((v) => (
                    <Link key={v.id} className="channel-video" href={`/topics/${v.topic_slug}`}>
                      {v.title} <ArrowUpRight size={11} style={{ display: 'inline' }} />
                    </Link>
                  ))
                ) : (
                  <p style={{ marginTop: 14 }}>
                    Waiting for a scheduled scan. We never search YouTube on dashboard visits.
                  </p>
                )}
                <p style={{ fontSize: 11, marginTop: 17 }}>
                  Last collected upload:{' '}
                  {unique[0]
                    ? new Date(unique[0].published_at).toLocaleDateString('en', { timeZone: 'UTC' })
                    : 'Not yet available'}
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="panel" style={{ marginTop: 25 }}>
          <EmptyState
            title="Build your competitive picture."
            body="Add a channel to follow its GTA VI uploads and find topics your tracked creators haven’t covered in the collected sample."
          />
        </section>
      )}
      <section className="panel" style={{ marginTop: 28 }}>
        <div className="panel-heading">
          <div>
            <div className="eyebrow">
              <Zap size={14} />
              BEAT THEM TO IT
            </div>
            <h2 style={{ marginTop: 8 }}>Your next content window</h2>
          </div>
          <span className="tag">PRO & STUDIO</span>
        </div>
        {!PLANS[data.plan].beat ? (
          <EmptyState
            title="See where you have room to create."
            body="Beat Them To It compares high-scoring signals with your competitor coverage."
            href="/billing"
            label="Explore Pro"
          />
        ) : tracked.length && windows.length ? (
          windows.map(({ topic, covered }) => (
            <div className="video-row" key={topic.id}>
              <ScoreBadge score={topic.score.total} />
              <div>
                <div className="eyebrow" style={{ fontSize: 9 }}>
                  CONTENT WINDOW OPEN
                </div>
                <h3 style={{ marginTop: 5 }}>{topic.name}</h3>
                <p>
                  {covered} / {tracked.length} tracked competitors appear in the collected sample.
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/generate?topic=${topic.slug}`}>
                  Create content <ArrowUpRight size={14} />
                </Link>
              </Button>
            </div>
          ))
        ) : (
          <div className="panel-body">
            <p>
              {tracked.length
                ? 'No high-scoring topics currently meet the low competitor-coverage threshold. Keep watching the radar.'
                : 'Add competitors to see whether a content window is open.'}
            </p>
          </div>
        )}
        <div className="evidence-note">
          Coverage is limited to collected public videos. No coverage in the sample does not mean no
          coverage exists, and an opening does not guarantee views.
        </div>
      </section>
    </>
  );
}
