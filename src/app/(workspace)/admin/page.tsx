import { notFound, redirect } from 'next/navigation';
import { currentUser, isAdminEmail, requireAdmin } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { AdminControls } from '@/components/admin-controls';
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { DEFAULT_WEIGHTS } from '@/lib/scoring';
import type { Weights } from '@/types/domain';
export const metadata = { title: 'Data monitoring' };
async function generationWindowStart() {
  return new Date(Date.now() - 30 * 86400000).toISOString();
}
export default async function Admin() {
  const user = await currentUser();
  if (!user?.email_confirmed_at || !isAdminEmail(user.email)) notFound();
  try {
    await requireAdmin();
  } catch {
    redirect('/mfa');
  }
  const db = adminClient();
  const generationSince = await generationWindowStart();
  const [
    jobsResult,
    queriesResult,
    configResult,
    videoCount,
    topicCount,
    signalCount,
    userCount,
    subCount,
    generationCount,
  ] = await Promise.all([
    db.from('job_runs').select('*').order('started_at', { ascending: false }).limit(30),
    db.from('search_queries').select('*').order('query'),
    db.from('app_config').select('*').eq('key', 'score_weights').maybeSingle(),
    db.from('videos').select('id', { count: 'exact', head: true }),
    db.from('topics').select('id', { count: 'exact', head: true }),
    db.rpc('latest_signals', {}),
    db.from('users').select('id', { count: 'exact', head: true }),
    db
      .from('subscriptions')
      .select('user_id', { count: 'exact', head: true })
      .eq('status', 'active'),
    db
      .from('content_generations')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', generationSince),
  ]);
  const jobs = checked(jobsResult) || [];
  const queries = checked(queriesResult) || [];
  const config = checked(configResult);
  [videoCount, topicCount, userCount, subCount, generationCount].forEach((result) => {
    if (result.error) throw new Error('Unable to load admin statistics.');
  });
  const signals = checked(signalCount) || [];
  const success = jobs.find((j) => j.status === 'success');
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">INTERNAL · ADMINISTRATOR ACCESS</div>
          <h1>
            Data monitoring<span className="heading-dot">.</span>
          </h1>
          <p>Central ingestion, source freshness, scoring, and usage.</p>
        </div>
      </div>
      <div className="stats-grid">
        {[
          ['Collected videos', videoCount.count],
          ['Topics', topicCount.count],
          ['Current signals', signals.length],
          ['Registered users', userCount.count],
          ['Active subscriptions', subCount.count],
          ['Content packs · 30d', generationCount.count],
          ['Search calls · listed jobs', jobs.reduce((s, j) => s + j.search_calls, 0)],
          ['Read calls · listed jobs', jobs.reduce((s, j) => s + j.read_calls, 0)],
        ].map(([label, value]) => (
          <div className="stat-card" key={label}>
            <span>{label}</span>
            <div>{value ?? 0}</div>
          </div>
        ))}
      </div>
      <div className="notice">
        Latest successful scan:{' '}
        {success?.finished_at
          ? new Date(success.finished_at).toUTCString()
          : 'No successful scan yet'}
        . Quota counters are observed calls, not a claim about remaining Google Cloud quota.
      </div>
      <AdminControls
        queries={queries}
        initialWeights={(config?.value as Weights) || DEFAULT_WEIGHTS}
      />
      <section className="panel" style={{ marginTop: 25 }}>
        <div className="panel-heading">
          <h2>Recent ingestion jobs & errors</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>STARTED</TableHead>
              <TableHead>STATUS</TableHead>
              <TableHead>SEARCH</TableHead>
              <TableHead>READS</TableHead>
              <TableHead>ERROR</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((j) => (
              <TableRow key={j.id}>
                <TableCell>{new Date(j.started_at).toUTCString()}</TableCell>
                <TableCell>
                  <span className="tag">{j.status}</span>
                </TableCell>
                <TableCell>{j.search_calls}</TableCell>
                <TableCell>{j.read_calls}</TableCell>
                <TableCell style={{ whiteSpace: 'normal', minWidth: 220 }}>
                  {j.error || '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!jobs.length && (
          <div className="panel-body">
            <p>No jobs recorded. Configure the scheduler and trigger the first scan.</p>
          </div>
        )}
      </section>
    </>
  );
}
