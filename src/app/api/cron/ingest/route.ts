import { timingSafeEqual } from 'node:crypto';
import { route } from '@/lib/http';
import { AppError } from '@/lib/auth';
import { ingest } from '@/lib/jobs/ingest';
import { adminClient, checked } from '@/lib/supabase/server';
import { isDemo } from '@/lib/env';
export const maxDuration = 300;
export const GET = route(async (req) => {
  const expected = process.env.CRON_SECRET;
  const supplied = req.headers.get('authorization') || '';
  const wanted = `Bearer ${expected}`;
  if (
    !expected ||
    Buffer.byteLength(supplied) !== Buffer.byteLength(wanted) ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(wanted))
  )
    throw new AppError('Unauthorized.', 401);
  if (new URL(req.url).searchParams.get('kind') === 'status') {
    if (isDemo()) throw new AppError('Collection status is unavailable in demo mode.', 409);
    const db = adminClient();
    const [latest, discovery, running] = await Promise.all([
      db
        .from('job_runs')
        .select('status,started_at,finished_at')
        .eq('job_type', 'ingestion')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      db
        .from('job_runs')
        .select('finished_at')
        .eq('job_type', 'ingestion')
        .eq('status', 'success')
        .eq('metadata->>kind', 'discovery')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      db
        .from('job_runs')
        .select('started_at')
        .eq('job_type', 'ingestion')
        .eq('status', 'running')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    return { latest: checked(latest), discovery: checked(discovery), running: checked(running) };
  }
  if (new URL(req.url).searchParams.get('kind') === 'retention') {
    if (isDemo()) throw new AppError('Retention is disabled in demo mode.', 409);
    checked(await adminClient().rpc('retain_youtube_data', {}));
    return { ok: true };
  }
  const kind =
    new URL(req.url).searchParams.get('kind') === 'snapshots' ? 'snapshots' : 'discovery';
  return ingest(kind);
});
