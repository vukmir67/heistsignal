import Link from 'next/link';
import { ArrowUpRight, Bookmark, Users } from 'lucide-react';
import type { Dataset } from '@/types/domain';
import { ScoreBadge } from './radar';
export function DashboardResearch({ data }: { data: Dataset }) {
  const saved = data.topics.filter((t) => data.watched_topic_ids.includes(t.id)).slice(0, 3);
  const activity = [
    ...new Map(
      data.topics
        .flatMap((t) => t.videos)
        .filter((v) => data.tracked_channel_ids.includes(v.channel_id))
        .map((v) => [v.id, v]),
    ).values(),
  ]
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .slice(0, 3);
  return (
    <div className="quick-grid">
      <section className="panel">
        <div className="panel-heading">
          <h2>
            <Bookmark size={16} /> Saved ideas
          </h2>
          <Link href="/watchlist" className="text-link">
            Watchlist <ArrowUpRight size={14} />
          </Link>
        </div>
        {saved.map((t) => (
          <Link href={`/topics/${t.slug}`} key={t.id} className="video-row">
            <ScoreBadge score={t.score.total} />
            <div>
              <h3>{t.name}</h3>
              <p>
                {t.previous_score === null
                  ? 'Building score history'
                  : `${t.score.total - t.previous_score >= 0 ? '+' : ''}${t.score.total - t.previous_score} since the previous score`}{' '}
                · {t.competition.toLowerCase()} competition
              </p>
            </div>
            <ArrowUpRight size={15} className="muted" />
          </Link>
        ))}
        {!saved.length && (
          <div className="panel-body">
            <p>Keep your best finds in one place. Save a topic from the radar.</p>
          </div>
        )}
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>
            <Users size={16} /> Competitor activity
          </h2>
          <Link href="/competitors" className="text-link">
            All channels <ArrowUpRight size={14} />
          </Link>
        </div>
        {activity.map((v) => (
          <Link href={`/topics/${v.topic_slug}`} key={v.id} className="video-row">
            <div className="avatar">{v.channel.title.slice(0, 2).toUpperCase()}</div>
            <div>
              <h3>{v.channel.title}</h3>
              <p>{v.title}</p>
            </div>
          </Link>
        ))}
        {!activity.length && (
          <div className="panel-body">
            <p>Follow a channel to see its latest collected videos here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
