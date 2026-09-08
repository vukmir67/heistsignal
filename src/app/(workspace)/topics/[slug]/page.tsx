import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Zap,
  Youtube,
  ArrowUpRight,
} from 'lucide-react';
import { getDataset } from '@/lib/data';
import { compact } from '@/lib/utils';
import { breakout } from '@/lib/scoring';
import { ScoreBadge, CompetitionBadge } from '@/components/radar';
import { Button } from '@/components/ui/button';
import { TrackButton } from '@/components/track-button';
import { BriefDownload } from '@/components/brief-download';
import { researchBrief, briefFilename } from '@/lib/research-brief';
import { MomentumChart } from '@/components/charts';
import { EventTracker } from '@/components/event-tracker';
import type { Video } from '@/types/domain';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getDataset();
  return { title: data.topics.find((t) => t.slug === slug)?.name || 'Topic not found' };
}
function VideoRows({ videos }: { videos: Video[] }) {
  return videos.map((v) => {
    const metric = breakout(
      v.snapshots.at(-1)?.views || 0,
      v.channel.subscriber_count,
      v.baseline_views,
    );
    return (
      <div className="video-row" key={v.id}>
        <div className="video-thumb">
          {v.thumbnail_url ? (
            <Image src={v.thumbnail_url} alt="" width={100} height={61} unoptimized />
          ) : (
            <Youtube size={22} />
          )}
          <span>{v.is_demo ? 'SYNTHETIC VIDEO' : 'YOUTUBE'}</span>
        </div>
        <div>
          <h3>
            {v.is_demo ? (
              v.title
            ) : (
              <a
                href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.youtube_video_id)}`}
                target="_blank"
                rel="noreferrer"
              >
                {v.title} ↗
              </a>
            )}
          </h3>
          <p>
            {v.channel.title} ·{' '}
            {v.channel.subscriber_count === null
              ? 'Subscribers hidden'
              : `${compact(v.channel.subscriber_count)} subscribers`}
          </p>
        </div>
        <div className="video-metrics">
          <strong>{compact(v.snapshots.at(-1)?.views || 0)} views</strong>
          <small>
            {metric.ratio === null
              ? 'Baseline unavailable'
              : `${metric.ratio.toFixed(1)}× ${metric.method}`}
          </small>
        </div>
      </div>
    );
  });
}
export default async function TopicDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getDataset();
  const topic = data.topics.find((t) => t.slug === slug);
  if (!topic) notFound();
  const breakouts = topic.videos.filter(
    (v) =>
      breakout(v.snapshots.at(-1)?.views || 0, v.channel.subscriber_count, v.baseline_views)
        .is_breakout,
  );
  const covered = new Set(
    topic.videos
      .filter((v) => data.tracked_channel_ids.includes(v.channel_id))
      .map((v) => v.channel_id),
  ).size;
  return (
    <>
      <EventTracker event="topic_analyzed" topicId={topic.id} />
      <Link className="back-link" href="/radar">
        <ArrowLeft size={14} />
        Back to Trend Radar
      </Link>
      <div className="detail-heading">
        <ScoreBadge score={topic.score.total} large />
        <div>
          <div className="eyebrow">OPPORTUNITY INTELLIGENCE</div>
          <h1 style={{ marginTop: 7 }}>{topic.name}</h1>
          <p>{topic.summary}</p>
          <div className="detail-meta">
            <span className="positive">
              {topic.momentum === null
                ? 'Building history'
                : `${topic.momentum >= 0 ? '+' : ''}${topic.momentum}% momentum`}
            </span>
            <span className="tag">{topic.confidence}</span>
            <CompetitionBadge level={topic.competition} />
          </div>
        </div>
        <div className="detail-actions">
          <TrackButton id={topic.id} tracked={data.watched_topic_ids.includes(topic.id)} />
          <BriefDownload text={researchBrief(topic)} filename={briefFilename(topic.slug)} />
          <Button asChild>
            <Link href={`/generate?topic=${topic.slug}`}>
              <Sparkles size={15} />
              Generate content
            </Link>
          </Button>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <span>Views gained</span>
          <div>{compact(topic.views_gained)}</div>
          <p>From historical snapshots</p>
        </div>
        <div className="stat-card">
          <span>Current view velocity</span>
          <div>
            {compact(topic.velocity)}
            <small>VIEWS / HOUR</small>
          </div>
          <p>Measured across tracked videos</p>
        </div>
        <div className="stat-card">
          <span>Recent videos</span>
          <div>{topic.video_count}</div>
          <p>Published in the past 72 hours</p>
        </div>
        <div className="stat-card">
          <span>Breakout videos</span>
          <div>{topic.breakout_count}</div>
          <p>Within the last seven days</p>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Momentum over time</h2>
                <p>Views per hour · six-hour observations · UTC</p>
              </div>
              <span className="tag">48 HOURS</span>
            </div>
            <MomentumChart topics={[topic]} />
            <div className="evidence-note">
              Last snapshot: {new Date(topic.updated_at).toUTCString()}.{' '}
              {topic.is_demo
                ? 'All values are synthetic demo data.'
                : 'Measurements may lag public YouTube counts.'}
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>What the data says</h2>
              <span className="tag">STATISTICAL OBSERVATIONS</span>
            </div>
            <div className="panel-body">
              <div className="observation">
                <TrendingUp size={18} />
                <div>
                  <h3>{compact(topic.views_gained)} views gained in the measured window</h3>
                  <p>
                    {topic.momentum === null
                      ? 'More snapshots are needed before acceleration can be estimated.'
                      : `View velocity changed ${topic.momentum >= 0 ? '+' : ''}${topic.momentum}% relative to the prior observed window.`}
                  </p>
                </div>
              </div>
              <div className="observation">
                <Zap size={18} />
                <div>
                  <h3>{topic.breakout_count} videos outperform a creator-relative reference</h3>
                  <p>
                    Age-matched channel medians are preferred. Subscriber ratios are a fallback and
                    can overstate performance for small channels.
                  </p>
                </div>
              </div>
              <div className="observation">
                <ShieldCheck size={18} />
                <div>
                  <h3>{topic.statistical_confidence}/100 data confidence</h3>
                  <p>
                    This measures sample coverage and freshness. It does not confirm any GTA VI
                    feature or creator claim.
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>Breakout videos</h2>
              <span className="count-badge">{breakouts.length}</span>
            </div>
            {breakouts.length ? (
              <VideoRows videos={breakouts.slice(0, 5)} />
            ) : (
              <div className="panel-body">
                <p>No videos have crossed the breakout threshold yet.</p>
              </div>
            )}
            <div className="evidence-note">
              YouTube public metadata · Source videos open on YouTube. Demo uploads have no external
              video link.
            </div>
          </section>
          <details className="additional-evidence">
            <summary>
              More activity & source videos <span>+</span>
            </summary>
            <section className="panel">
              <div className="panel-heading">
                <h2>Views gained over time</h2>
              </div>
              <MomentumChart topics={[topic]} kind="views" />
            </section>
            <section className="panel">
              <div className="panel-heading">
                <h2>Publishing activity</h2>
                <span className="tag">VIDEOS / 6 HOURS</span>
              </div>
              <MomentumChart topics={[topic]} kind="videos" />
            </section>
            <section className="panel">
              <div className="panel-heading">
                <h2>Recent videos</h2>
                <span className="tag">LATEST 10</span>
              </div>
              <VideoRows
                videos={[...topic.videos]
                  .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
                  .slice(0, 10)}
              />
            </section>
          </details>
        </div>
        <aside className="detail-aside">
          <section className="panel">
            <div className="panel-heading">
              <h2>Inside the score</h2>
              <span className="positive">{topic.score.total} / 100</span>
            </div>
            <div className="panel-body">
              {(Object.keys(topic.score.components) as (keyof typeof topic.score.components)[]).map(
                (key) => (
                  <div className="score-row" key={key}>
                    <div>
                      <span>
                        {
                          {
                            velocity: 'Trend velocity',
                            breakout: 'Breakout strength',
                            competition: 'Low competition',
                            freshness: 'Freshness',
                            confidence: 'Data confidence',
                          }[key]
                        }
                        <small>{Math.round(topic.score.weights[key] * 100)}%</small>
                      </span>
                      <strong>{Math.round(topic.score.components[key])}</strong>
                    </div>
                    <div className="progress-track">
                      <span style={{ width: `${topic.score.components[key]}%` }} />
                    </div>
                    <p>{topic.score.explanations[key]}</p>
                  </div>
                ),
              )}
              <p style={{ fontSize: 11 }}>
                Weighted deterministic estimate. Scores are not a prediction or guarantee of views.
              </p>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>Content gap</h2>
              <Sparkles size={17} className="positive" />
            </div>
            <div className="panel-body">
              <div className="eyebrow" style={{ fontSize: 9, marginBottom: 12 }}>
                OBSERVED COVERAGE
              </div>
              {topic.observed_coverage.map((t) => (
                <p key={t} style={{ fontSize: 12, marginBottom: 9 }}>
                  • {t}
                </p>
              ))}
              <div className="context-chip" style={{ marginTop: 20, marginBottom: 0 }}>
                <strong>SUGGESTED ANGLE · NOT A MEASURED GAP</strong>
                {topic.content_gap}
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>Competitor coverage</h2>
            </div>
            <div className="panel-body">
              <p>
                <strong className="positive">
                  {covered} / {data.tracked_channel_ids.length}
                </strong>{' '}
                tracked channels appear in this topic’s collected videos.
              </p>
              <p style={{ fontSize: 11, marginTop: 12 }}>
                Limited to the scanned sample. Absence here does not establish that a competitor has
                never covered this topic.
              </p>
              <Link className="text-link" style={{ marginTop: 17 }} href="/competitors">
                Open competitor watch <ArrowUpRight size={14} />
              </Link>
            </div>
          </section>
          <section className="notice">
            <strong>{topic.confidence}</strong>
            <p style={{ fontSize: 12, marginTop: 8 }}>
              This classification describes game-claim evidence. Only authoritative material can
              support CONFIRMED claims. Video titles alone are not proof.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
