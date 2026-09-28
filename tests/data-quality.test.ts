import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, expect, it } from 'vitest';
let db: PGlite;
const reportSql = readFileSync(new URL('../scripts/data-quality.sql', import.meta.url), 'utf8');
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create table videos(id integer, is_demo boolean, published_at timestamptz);
    create table video_snapshots(video_id integer, captured_at timestamptz, is_demo boolean);
    create table signals(topic_id integer, opportunity_score integer, created_at timestamptz, is_demo boolean);
    create table job_runs(job_type text, started_at timestamptz, status text);
    insert into videos values(1,false,now());
  `);
});
afterAll(async () => {
  await db.close();
});
async function gap(hours: number[]) {
  await db.exec('begin; delete from video_snapshots;');
  try {
    for (const hour of hours)
      await db.query("insert into video_snapshots values(1,now()-$1 * interval '1 hour',false)", [
        hour,
      ]);
    const result = await db.query<{ report: { history: { largest_gap_last_72h: number | null } } }>(
      reportSql,
    );
    return result.rows[0].report.history.largest_gap_last_72h;
  } finally {
    await db.exec('rollback');
  }
}
it('clips an old gap to the reporting window', async () => {
  expect(await gap([400, 20, 18, 16, 2])).toBe(52);
});
it('includes the current gap after the last collection', async () => {
  expect(await gap([10, 8])).toBe(8);
});
it('caps a fully stale window at 72 hours', async () => {
  expect(await gap([400])).toBe(72);
});
it('reports unknown when there have been no observations', async () => {
  expect(await gap([])).toBeNull();
});
