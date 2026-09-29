import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getDataset } from '@/lib/data';
import { EmptyState, ScoreBadge, CompetitionBadge } from '@/components/radar';
import { TrackButton } from '@/components/track-button';
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { compact } from '@/lib/utils';
export const metadata = { title: 'Saved ideas' };
export default async function Watchlist() {
  const data = await getDataset();
  const topics = data.topics.filter((t) => data.watched_topic_ids.includes(t.id));
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">KEEP YOUR BEST IDEAS IN SIGHT</div>
          <h1>
            Saved ideas<span className="heading-dot">.</span>
          </h1>
          <p>Your saved topics, and how the opportunity is changing.</p>
        </div>
        <Link className="text-link" href="/radar">
          Discover topics <ArrowUpRight size={16} />
        </Link>
      </div>
      {topics.length ? (
        <section className="panel">
          <Table className="watchlist-table">
            <TableHeader>
              <TableRow>
                <TableHead>TOPIC</TableHead>
                <TableHead>CURRENT</TableHead>
                <TableHead>PREVIOUS</TableHead>
                <TableHead>CHANGE</TableHead>
                <TableHead>VIEWS / HOUR</TableHead>
                <TableHead>COMPETITION</TableHead>
                <TableHead>LAST UPDATED</TableHead>
                <TableHead>TRACKING</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topics.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <Link href={`/topics/${t.slug}`} className="topic-name">
                      <strong>{t.name}</strong>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <ScoreBadge score={t.score.total} />
                  </TableCell>
                  <TableCell>{t.previous_score ?? '—'}</TableCell>
                  <TableCell>
                    <span className="positive">
                      {t.previous_score === null
                        ? 'Building history'
                        : `${t.score.total - t.previous_score >= 0 ? '+' : ''}${t.score.total - t.previous_score}`}
                    </span>
                  </TableCell>
                  <TableCell>{compact(t.velocity)}</TableCell>
                  <TableCell>
                    <CompetitionBadge level={t.competition} />
                  </TableCell>
                  <TableCell>{new Date(t.updated_at).toUTCString()}</TableCell>
                  <TableCell>
                    <TrackButton id={t.id} tracked />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ) : (
        <section className="panel">
          <EmptyState
            title="A good idea deserves a second look."
            body={
              data.plan === 'free' && data.mode === 'live' && !data.reviewUntil
                ? 'Topic watchlists are included in Creator and above.'
                : 'Track a topic from the radar to follow its score, momentum, and competition here.'
            }
            href={
              data.plan === 'free' && data.mode === 'live' && !data.reviewUntil
                ? '/billing'
                : '/radar'
            }
            label={
              data.plan === 'free' && data.mode === 'live' && !data.reviewUntil
                ? 'Explore plans'
                : 'Find a topic to track'
            }
          />
        </section>
      )}
      <div className="notice" style={{ marginTop: 24 }}>
        Email alerts are planned. Your watchlist currently updates when you open this page.
      </div>
    </>
  );
}
