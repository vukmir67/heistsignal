'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  SlidersHorizontal,
  Radar as RadarIcon,
  TrendingUp,
  Radio,
  Clock3,
} from 'lucide-react';
import type { Dataset, Topic } from '@/types/domain';
import { compact, relativeTime } from '@/lib/utils';
import { Button } from './ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './ui/table';
import { Sparkline, MomentumChart } from './charts';
export function CompetitionBadge({ level }: { level: Topic['competition'] }) {
  return (
    <span className={`competition ${level.toLowerCase()}`}>
      <i />
      {level}
    </span>
  );
}
export function ScoreBadge({ score, large = false }: { score: number; large?: boolean }) {
  return (
    <span
      className={`score-badge ${large ? 'score-large' : ''} ${score < 65 ? 'score-neutral' : ''}`}
    >
      {score}
    </span>
  );
}
export function TopicTable({ topics, demo = false }: { topics: Topic[]; demo?: boolean }) {
  return (
    <Table className="topic-table">
      <TableHeader>
        <TableRow>
          <TableHead>Topic</TableHead>
          <TableHead>Score</TableHead>
          <TableHead>Momentum</TableHead>
          <TableHead>48h activity</TableHead>
          <TableHead>Competition</TableHead>

          <TableHead>
            <span className="sr-only">Analyze</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {topics.map((t, i) => (
          <TableRow key={t.id}>
            <TableCell>
              <Link className="topic-name" href={`/topics/${t.slug}`}>
                <span className={`topic-index index-${i % 4}`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>
                  <strong>{t.name}</strong>
                  <small>
                    {t.confidence} <span>·</span>{' '}
                    {demo
                      ? 'Sample'
                      : new Date(t.updated_at).toLocaleDateString('en', {
                          month: 'short',
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}{' '}
                    {t.statistical_confidence < 60 ? '· Limited data' : ''}
                  </small>
                </span>
              </Link>
            </TableCell>
            <TableCell>
              <ScoreBadge score={t.score.total} />
            </TableCell>
            <TableCell>
              <span className={t.momentum !== null && t.momentum >= 0 ? 'positive' : 'muted'}>
                {t.momentum === null
                  ? 'Collecting…'
                  : `${t.momentum >= 0 ? '+' : ''}${t.momentum}%`}
              </span>
            </TableCell>
            <TableCell>
              <Sparkline data={t.history} />
            </TableCell>
            <TableCell>
              <CompetitionBadge level={t.competition} />
            </TableCell>
            <TableCell>
              <Link
                className="icon-button"
                aria-label={`Analyze ${t.name}`}
                href={`/topics/${t.slug}`}
              >
                <ArrowUpRight size={18} />
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
export function EmptyState({
  title,
  body,
  href,
  label,
}: {
  title: string;
  body: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className="empty-state">
      <RadarIcon size={30} />
      <h3>{title}</h3>
      <p>{body}</p>
      {href && (
        <Button asChild>
          <Link href={href}>
            {label || 'Explore signals'}
            <ArrowRight size={16} />
          </Link>
        </Button>
      )}
    </div>
  );
}
export function RadarView({ data, overview = false }: { data: Dataset; overview?: boolean }) {
  const [query, setQuery] = useState('');
  const [competition, setCompetition] = useState('ALL');
  const [sort, setSort] = useState('score');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const filtered = data.topics
    .filter(
      (t) =>
        t.name.toLowerCase().includes(query.toLowerCase()) &&
        (competition === 'ALL' || t.competition === competition) &&
        (tab !== 'breakouts' || t.breakout_count > 0) &&
        (tab !== 'emerging' || (t.momentum || 0) > 100),
    )
    .sort((a, b) =>
      sort === 'momentum'
        ? (b.momentum || 0) - (a.momentum || 0)
        : sort === 'competition'
          ? b.score.components.competition - a.score.components.competition
          : b.score.total - a.score.total,
    );
  const top = data.topics[0];
  const totalViews = data.topics.reduce((s, t) => s + t.views_gained, 0);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="status-dot" />
            {overview ? 'YOUR WORKSPACE' : 'YOUR RESEARCH, IN FOCUS'}
          </div>
          <h1>
            {overview ? 'Your overview' : 'Trend radar'}
            <span className="heading-dot">.</span>
          </h1>
          <p>
            {overview
              ? 'A clear picture of what’s moving. Your next idea starts here.'
              : 'Find a topic. Check the evidence. Decide what’s worth making.'}
          </p>
        </div>
        <div className="heading-meta">
          <span>
            <Clock3 size={14} />
            {data.mode === 'demo'
              ? 'Sample scan · 12:00 UTC'
              : data.updated_at
                ? `Updated ${relativeTime(data.updated_at)}`
                : 'Awaiting first scan'}
          </span>
        </div>
      </div>
      {data.error && <div className="notice notice-error">{data.error}</div>}
      <div className="stats-grid clean-stats">
        <div className="stat-card">
          <span>
            Topics detected
            <Radio size={17} />
          </span>
          <div>
            {data.total_signals}
            <small>{data.mode === 'demo' ? 'sample' : 'latest scan'}</small>
          </div>
          <p>Across the tracked GTA VI sample</p>
        </div>
        <div className="stat-card">
          <span>
            Highest opportunity
            <TrendingUp size={17} />
          </span>
          <div>
            {top?.score.total ?? '—'}
            <small>/ 100</small>
          </div>
          <p>{top?.name || 'Waiting for enough data'}</p>
        </div>
        <div className="stat-card">
          <span>
            Views gained
            <TrendingUp size={17} />
          </span>
          <div>
            {compact(totalViews)}
            <small>available topics</small>
          </div>
          <p>Measured between saved snapshots</p>
        </div>
      </div>
      <section className="panel radar-panel">
        <div className="panel-heading">
          <div>
            <h2>
              {overview ? 'Worth a closer look' : 'All opportunities'}
              <span className="count-badge">{filtered.length}</span>
            </h2>
            <p>Research estimates, ranked by opportunity score.</p>
          </div>
          {overview && (
            <Link className="text-link" href="/radar">
              Explore full radar <ArrowRight size={15} />
            </Link>
          )}
        </div>
        <div className="radar-toolbar">
          <div className="tabs" role="tablist" aria-label="Signal type">
            {[
              ['all', 'All signals'],
              ['emerging', 'Accelerating'],
              ['breakouts', 'Breakouts'],
            ].map(([value, label]) => (
              <button
                key={value}
                role="tab"
                aria-selected={tab === value}
                className={tab === value ? 'selected' : ''}
                onClick={() => {
                  setTab(value);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="filter-controls">
            <label className="search-input">
              <Search size={16} />
              <input
                aria-label="Search topics"
                placeholder="Search topics…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label className="select-control">
              <SlidersHorizontal size={15} />
              <select
                aria-label="Filter competition"
                value={competition}
                onChange={(e) => {
                  setCompetition(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">Competition</option>
                <option>LOW</option>
                <option>MEDIUM</option>
                <option>HIGH</option>
              </select>
            </label>
            {!overview && (
              <select
                aria-label="Sort signals"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="score">Highest score</option>
                <option value="momentum">Fastest momentum</option>
                <option value="competition">Lowest competition</option>
              </select>
            )}
          </div>
        </div>
        {filtered.length ? (
          <TopicTable
            topics={filtered.slice((page - 1) * 8, page * 8)}
            demo={data.mode === 'demo'}
          />
        ) : (
          <EmptyState
            title={data.topics.length ? 'No matching signals' : 'Your radar is warming up'}
            body={
              data.topics.length
                ? 'Try another topic or broaden the competition filter.'
                : 'New signals appear after ingestion collects enough historical snapshots. Live data is never replaced with samples.'
            }
          />
        )}
        <div className="table-footer">
          <span>
            {filtered.length
              ? `${(page - 1) * 8 + 1}–${Math.min(page * 8, filtered.length)} of ${filtered.length} signals`
              : '0 signals'}
            <span className="footer-dot">·</span>Scores are opportunity estimates, not view
            guarantees.
          </span>
          <div>
            <Button
              variant="ghost"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={page * 8 >= filtered.length}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
      {overview && top && (
        <details className="activity-disclosure">
          <summary>
            <span>
              <TrendingUp size={18} /> Activity over time
            </span>
            <span>Explore chart +</span>
          </summary>
          <section className="panel momentum-panel">
            <div className="panel-heading">
              <div>
                <h2>Views per hour</h2>
                <p>Observed history · last 48 hours</p>
              </div>
            </div>
            <MomentumChart topics={data.topics.slice(0, 3)} />
            <div className="chart-legend">
              {data.topics.slice(0, 3).map((t, i) => (
                <span key={t.id}>
                  <i
                    style={{
                      background: ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'][i],
                    }}
                  />
                  {t.name}
                </span>
              ))}
            </div>
          </section>
        </details>
      )}
    </>
  );
}
