import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
let db: PGlite;
const user = randomUUID();
const other = randomUUID();
beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;`,
  );
  for (const file of [
    '202609050001_initial.sql',
    '202609060002_transactions.sql',
    '202609060003_checkout_capacity.sql',
    '202609090004_embedded_retention.sql',
    '202609280005_security.sql',
    '202609280006_policy_revision.sql',
    '202610010007_collection_billing_integrity.sql',
    '202610040008_atomic_billing.sql',
  ])
    await db.exec(readFileSync(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8'));
  await db.query('insert into auth.users(id,email) values($1,$2),($3,$4)', [
    user,
    'one@example.test',
    other,
    'two@example.test',
  ]);
});
afterAll(async () => {
  await db.close();
});
describe('PostgreSQL migrations and protected business transactions', () => {
  it('shares atomic request limits, isolates keys and resets expired windows', async () => {
    const key = 'a'.repeat(64),
      otherKey = 'b'.repeat(64);
    for (const expected of [true, true, false, false]) {
      const result = await db.query<{ allowed: boolean }>(
        'select consume_request_limit($1,2,60) as allowed',
        [key],
      );
      expect(result.rows[0].allowed).toBe(expected);
    }
    expect(
      (
        await db.query<{ allowed: boolean }>('select consume_request_limit($1,2,60) as allowed', [
          otherKey,
        ])
      ).rows[0].allowed,
    ).toBe(true);
    await db.query(
      "update request_limit_buckets set expires_at=now()-interval '1 second' where key=$1",
      [key],
    );
    expect(
      (
        await db.query<{ allowed: boolean }>('select consume_request_limit($1,2,60) as allowed', [
          key,
        ])
      ).rows[0].allowed,
    ).toBe(true);
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`set role ${role}`);
      try {
        await expect(db.query('select consume_request_limit($1,2,60)', [key])).rejects.toThrow(
          /permission denied/,
        );
      } finally {
        await db.exec('reset role');
      }
    }
  });
  it('records signup acceptance once and prevents browser profile/acceptance writes', async () => {
    const id = randomUUID();
    await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)', [
      id,
      'accepted@example.test',
      { accepted_policies: true, terms_version: '2026-09-28', privacy_version: '2026-09-28' },
    ]);
    await db.query("update auth.users set raw_user_meta_data='{}' where id=$1", [id]);
    expect(
      (await db.query('select user_id from policy_acceptances where user_id=$1', [id])).rows,
    ).toEqual([{ user_id: id }]);
    await db.exec('grant usage on schema public,auth to authenticated');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    await db.exec('set role authenticated');
    try {
      expect((await db.query('select user_id from policy_acceptances')).rows).toEqual([
        { user_id: id },
      ]);
      await expect(db.exec("update profiles set name='bypassed'")).rejects.toThrow(
        /permission denied/,
      );
      await expect(db.exec("update policy_acceptances set terms_version='forged'")).rejects.toThrow(
        /permission denied/,
      );
    } finally {
      await db.exec('reset role');
    }
  });
  it('distinguishes published policy revisions and rejects mismatched or invented versions', async () => {
    for (const [terms, privacy, accepted] of [
      ['2026-09-28', '2026-09-28', true],
      ['2026-09-28.1', '2026-09-28.1', true],
      ['2026-09-28.1', '2026-09-28', false],
      ['invented', 'invented', false],
    ] as const) {
      const id = randomUUID();
      await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)', [
        id,
        'revision@example.test',
        { accepted_policies: true, terms_version: terms, privacy_version: privacy },
      ]);
      const evidence = (
        await db.query(
          'select terms_version,privacy_version from policy_acceptances where user_id=$1',
          [id],
        )
      ).rows;
      expect(evidence).toEqual(
        accepted ? [{ terms_version: terms, privacy_version: privacy }] : [],
      );
    }
  });
  it('expires copied source timestamps, not the publication date or wrapper creation date', async () => {
    const old = new Date(Date.now() - 31 * 86400000).toISOString();
    const fresh = new Date().toISOString();
    for (const [payload, expected] of [
      [{ videos: [{ snapshots: [{ captured_at: old }] }] }, true],
      [{ videos: [{ channel: { updated_at: old } }] }, true],
      [{ published_at: old, sources: [{ statistics: { captured_at: fresh } }] }, false],
      [{ updated_at: 'invalid' }, true],
      [{ updated_at: null }, true],
    ] as const) {
      const result = await db.query<{ expired: boolean }>(
        "select expired_source_copy($1::jsonb, now()-interval '29 days') as expired",
        [JSON.stringify(payload)],
      );
      expect(result.rows[0].expired).toBe(expected);
    }
    await db.exec('BEGIN');
    try {
      const ids = [randomUUID(), randomUUID()];
      for (const [index, captured_at] of [old, fresh].entries()) {
        await db.query(
          "insert into content_generations(id,user_id,input_context,output,model) values($1,$2,$3,'{}','test')",
          [ids[index], user, JSON.stringify({ sources: [{ statistics: { captured_at } }] })],
        );
      }
      await db.exec('select retain_youtube_data()');
      expect(
        (await db.query('select id from content_generations where id=any($1::uuid[])', [ids])).rows,
      ).toEqual([{ id: ids[1] }]);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('retention removes expired observations without deleting fresh sources or account data', async () => {
    await db.exec('BEGIN');
    try {
      const channel = randomUUID(),
        video = randomUUID();
      await db.query(
        'insert into channels(id,youtube_channel_id,title) values($1::uuid,$1::text,$2)',
        [channel, 'Retention fixture'],
      );
      await db.query(
        'insert into videos(id,youtube_video_id,channel_id,title,published_at) values($1::uuid,$1::text,$2,$3,now())',
        [video, channel, 'Retention fixture'],
      );
      await db.query(
        "insert into video_snapshots(video_id,views,captured_at) values($1,10,now()-interval '30 days'),($1,20,now()-interval '28 days')",
        [video],
      );
      await db.exec('select retain_youtube_data()');
      expect(
        (await db.query('select views from video_snapshots where video_id=$1', [video])).rows,
      ).toEqual([{ views: 20 }]);
      expect((await db.query('select id from videos where id=$1', [video])).rows).toHaveLength(1);
      expect((await db.query('select id from users where id=$1', [user])).rows).toHaveLength(1);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('ordinary users cannot trigger data retention', async () => {
    await db.exec('set role authenticated');
    try {
      await expect(db.exec('select public.retain_youtube_data()')).rejects.toThrow(
        /permission denied/,
      );
    } finally {
      await db.exec('reset role');
    }
  });
  it('stabilizes the free daily signal selection atomically', async () => {
    const ids = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const first = await db.query<{ daily_topics: string[] }>(
      'select daily_topics($1,current_date,$2,3)',
      [other, ids],
    );
    expect(first.rows[0].daily_topics).toEqual(ids.slice(0, 3));
    const again = await db.query<{ daily_topics: string[] }>(
      'select daily_topics($1,current_date,$2,3)',
      [other, ids.slice().reverse()],
    );
    expect(again.rows[0].daily_topics).toEqual(ids.slice(0, 3));
  });
  it('commits the generated pack and quota usage in one transaction', async () => {
    const result = await db.query<{ reserve_generation: string }>(
      'select reserve_generation($1,$2,now(),3)',
      [other, randomUUID()],
    );
    const id = result.rows[0].reserve_generation;
    const topic = await db.query<{ id: string }>(
      "insert into topics(game_id,slug,name) select id,'test-topic','Test topic' from games where slug='gta-vi' returning id",
    );
    await db.query('select complete_generation($1,$2,$3,$4,$5,$6,$7)', [
      id,
      other,
      topic.rows[0].id,
      {},
      { primary_title: 'Saved' },
      'test-model',
      42,
    ]);
    expect(
      (
        await db.query<{ status: string }>(
          'select status from generation_reservations where id=$1',
          [id],
        )
      ).rows[0].status,
    ).toBe('complete');
    expect(
      (await db.query('select * from content_generations where user_id=$1', [other])).rows,
    ).toHaveLength(1);
    await expect(
      db.query('select complete_generation($1,$2,$3,$4,$5,$6,$7)', [
        id,
        other,
        topic.rows[0].id,
        {},
        {},
        'test',
        0,
      ]),
    ).rejects.toThrow('not pending');
  });
  it('enforces the additional creator-profile allowance', async () => {
    await db.query('select create_creator_profile($1,$2,2)', [other, 'Second creator']);
    await expect(
      db.query('select create_creator_profile($1,$2,2)', [other, 'Third creator']),
    ).rejects.toThrow('limit reached');
  });
  it('creates a profile and free subscription when auth creates a user', async () => {
    const result = await db.query<{ plan: string }>(
      'select plan from subscriptions where user_id=$1',
      [user],
    );
    expect(result.rows[0].plan).toBe('free');
    expect((await db.query('select * from profiles where user_id=$1', [user])).rows).toHaveLength(
      1,
    );
  });
  it('enables RLS on every application table', async () => {
    const result = await db.query<{ relname: string }>(
      'select relname from pg_class join pg_namespace n on n.oid=relnamespace where n.nspname=$1 and relkind=$2 and not relrowsecurity',
      ['public', 'r'],
    );
    expect(result.rows).toEqual([]);
  });
  it('reserves quota atomically and rejects duplicate requests', async () => {
    const request = randomUUID();
    await db.query("select reserve_generation($1,$2,date_trunc('week',now()),2)", [user, request]);
    await expect(
      db.query("select reserve_generation($1,$2,date_trunc('week',now()),2)", [user, request]),
    ).rejects.toThrow('already submitted');
    await db.query("select reserve_generation($1,$2,date_trunc('week',now()),2)", [
      user,
      randomUUID(),
    ]);
    await expect(
      db.query("select reserve_generation($1,$2,date_trunc('week',now()),2)", [user, randomUUID()]),
    ).rejects.toThrow('allowance');
  });
  it('releases failed reservations without charging allowance', async () => {
    await db.query("update generation_reservations set status='failed' where user_id=$1", [user]);
    const result = await db.query("select reserve_generation($1,$2,date_trunc('week',now()),2)", [
      user,
      randomUUID(),
    ]);
    expect(result.rows).toHaveLength(1);
  });
  it('enforces competitor limits without race-prone browser checks', async () => {
    const c1 = randomUUID(),
      c2 = randomUUID();
    await db.query(
      'insert into channels(id,youtube_channel_id,title) values($1,$2,$3),($4,$5,$6)',
      [c1, 'UC_test_1', 'Small creator', c2, 'UC_test_2', 'Large creator'],
    );
    await db.query('select add_competitor($1,$2,1)', [user, c1]);
    await db.query('select add_competitor($1,$2,1)', [user, c1]);
    await expect(db.query('select add_competitor($1,$2,1)', [user, c2])).rejects.toThrow(
      'limit reached',
    );
  });
  it('does not grant subscribers or admin tables to other users', async () => {
    await db.exec(
      'grant usage on schema public,auth to authenticated; grant select on all tables in schema public to authenticated;',
    );
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [other]);
    await db.exec('set role authenticated');
    try {
      expect((await db.query('select * from tracked_channels')).rows).toHaveLength(0);
      expect((await db.query('select * from subscriptions')).rows).toHaveLength(1);
      expect((await db.query('select * from app_config')).rows).toHaveLength(0);
      await expect(
        db.query('select reserve_generation($1,$2,now(),9999)', [other, randomUUID()]),
      ).rejects.toThrow('permission denied');
    } finally {
      await db.exec('reset role');
    }
  });
  it('synchronizes signed events idempotently and ignores older status', async () => {
    const sql = 'select sync_subscription($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)';
    const args = [
      'evt_new',
      'subscription.updated',
      '2026-09-05T12:00:00Z',
      user,
      'ctm_test',
      'sub_test',
      'pro',
      'active',
      '2030-01-01T00:00:00Z',
      false,
    ];
    expect(
      (await db.query<{ sync_subscription: boolean }>(sql, args)).rows[0].sync_subscription,
    ).toBe(true);
    expect(
      (await db.query<{ sync_subscription: boolean }>(sql, args)).rows[0].sync_subscription,
    ).toBe(false);
    await db.query(sql, [
      'evt_old',
      'subscription.updated',
      '2026-09-04T12:00:00Z',
      user,
      'ctm_test',
      'sub_test',
      'free',
      'canceled',
      null,
      false,
    ]);
    expect(
      (await db.query<{ plan: string }>('select plan from subscriptions where user_id=$1', [user]))
        .rows[0].plan,
    ).toBe('pro');
  });
  it('keeps one current topic per video when classification changes', async () => {
    await db.exec('BEGIN');
    try {
      const topics = await db.query<{ id: string }>(
        "insert into topics(game_id,slug,name) select games.id,x.slug,x.slug from games cross join (values('reassign-a'),('reassign-b')) as x(slug) where games.slug='gta-vi' returning topics.id",
      );
      const channel = randomUUID();
      const video = randomUUID();
      await db.query('insert into channels(id,youtube_channel_id,title) values($1,$2,$3)', [
        channel,
        `channel-${channel}`,
        'Reassignment test',
      ]);
      await db.query(
        'insert into videos(id,youtube_video_id,channel_id,title,published_at) values($1,$2,$3,$4,now())',
        [video, `video-${video}`, channel, 'Changed title'],
      );
      await db.query(
        'insert into topic_videos(topic_id,video_id,relevance_score) values($1,$2,0.6)',
        [topics.rows[0].id, video],
      );
      await db.query(
        'insert into topic_videos(topic_id,video_id,relevance_score) values($1,$2,0.9) on conflict(video_id) do update set topic_id=excluded.topic_id,relevance_score=excluded.relevance_score',
        [topics.rows[1].id, video],
      );
      expect(
        (await db.query('select topic_id from topic_videos where video_id=$1', [video])).rows,
      ).toEqual([{ topic_id: topics.rows[1].id }]);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('removes legacy duplicate topic links before adding the unique video constraint', async () => {
    await db.exec('BEGIN');
    try {
      await db.exec('drop index topic_videos_one_topic_per_video');
      const channel = randomUUID();
      const video = randomUUID();
      const topics = await db.query<{ id: string }>(
        "insert into topics(game_id,slug,name) select games.id,x.slug,x.slug from games cross join (values('legacy-a'),('legacy-b')) as x(slug) where games.slug='gta-vi' returning topics.id",
      );
      await db.query('insert into channels(id,youtube_channel_id,title) values($1,$2,$3)', [
        channel,
        `channel-${channel}`,
        'Legacy links test',
      ]);
      await db.query(
        'insert into videos(id,youtube_video_id,channel_id,title,published_at) values($1,$2,$3,$4,now())',
        [video, `video-${video}`, channel, 'Legacy title'],
      );
      await db.query(
        'insert into topic_videos(topic_id,video_id,relevance_score) values($1,$3,0.5),($2,$3,0.8)',
        [topics.rows[0].id, topics.rows[1].id, video],
      );
      await db.exec(
        readFileSync(
          new URL(
            '../supabase/migrations/202610010007_collection_billing_integrity.sql',
            import.meta.url,
          ),
          'utf8',
        ),
      );
      expect(
        (await db.query('select topic_id from topic_videos where video_id=$1', [video])).rows,
      ).toEqual([{ topic_id: topics.rows[1].id }]);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('completes only the paid checkout identified by the subscription transaction', async () => {
    await db.exec('BEGIN');
    try {
      const paid = `txn_${randomUUID()}`;
      const otherCheckout = `txn_${randomUUID()}`;
      const customer = `ctm_${randomUUID()}`;
      await db.query(
        "insert into billing_checkouts(user_id,customer_id,transaction_id,plan,price_id,is_founding) values($1,$2,$3,'creator','pri_creator',false),($1,$2,$4,'creator','pri_founding',true)",
        [user, customer, paid, otherCheckout],
      );
      await db.query('select sync_subscription($1,$2,now(),$3,$4,$5,$6,$7,$8,$9)', [
        `evt_${randomUUID()}`,
        'subscription.created',
        user,
        customer,
        `sub_${randomUUID()}`,
        'creator',
        'active',
        null,
        false,
      ]);
      expect(
        (await db.query('select count(*)::int as total from billing_checkouts where completed'))
          .rows[0],
      ).toEqual({ total: 0 });
      expect(
        (
          await db.query<{ complete_paid_checkout: boolean }>(
            'select complete_paid_checkout($1,$2,$3)',
            [user, customer, paid],
          )
        ).rows[0].complete_paid_checkout,
      ).toBe(true);
      expect(
        (await db.query('select transaction_id from billing_checkouts where completed')).rows,
      ).toEqual([{ transaction_id: paid }]);
      expect(
        (
          await db.query<{ complete_paid_checkout: boolean }>(
            'select complete_paid_checkout($1,$2,$3)',
            [user, customer, 'txn_unrelated'],
          )
        ).rows[0].complete_paid_checkout,
      ).toBe(false);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('uses real database capacity for founding offers', async () => {
    await db.exec(
      `update app_config set value='{"enabled":true,"capacity":1}' where key='founding_offer'`,
    );
    await db.query('select reserve_founding($1,$2)', [user, 'pri_founding']);
    await expect(
      db.query('select reserve_founding($1,$2)', [other, 'pri_founding']),
    ).rejects.toThrow('sold out');
  });
  it('atomically holds uncertain checkouts and reuses one payable transaction across retries', async () => {
    await db.exec('BEGIN');
    try {
      const testUser = randomUUID();
      await db.query('insert into auth.users(id,email) values($1,$2)', [
        testUser,
        'checkout-isolation@example.test',
      ]);
      await db.query(
        "update subscriptions set provider_customer_id='ctm_isolated' where user_id=$1",
        [testUser],
      );
      const reserve = async (plan = 'creator', price = 'pri_creator') =>
        (
          await db.query<{
            result: { id: string; claimed: boolean; transaction_id: string | null; plan: string };
          }>('select reserve_billing_checkout($1,$2,$3,$4) as result', [
            testUser,
            'ctm_isolated',
            plan,
            price,
          ])
        ).rows[0].result;
      const first = await reserve();
      expect(first.claimed).toBe(true);
      expect(await reserve()).toMatchObject({ id: first.id, claimed: false, transaction_id: null });
      await db.query("update billing_checkouts set request_status='unknown' where id=$1", [
        first.id,
      ]);
      expect(await reserve()).toMatchObject({ id: first.id, claimed: false });
      await db.query(
        "update billing_checkouts set transaction_id='txn_isolated',request_status='ready' where id=$1",
        [first.id],
      );
      expect(await reserve('studio', 'pri_studio')).toMatchObject({
        id: first.id,
        plan: 'creator',
        claimed: false,
        transaction_id: 'txn_isolated',
      });
      expect(
        (
          await db.query('select count(*)::int as n from billing_checkouts where user_id=$1', [
            testUser,
          ])
        ).rows[0],
      ).toEqual({ n: 1 });
      await db.query("update billing_checkouts set request_status='canceled' where id=$1", [
        first.id,
      ]);
      expect((await reserve('studio', 'pri_studio')).claimed).toBe(true);
      for (const role of ['anon', 'authenticated'])
        expect(
          (
            await db.query<{ allowed: boolean }>(
              "select has_function_privilege($1,'public.reserve_billing_checkout(uuid,text,text,text)','execute') as allowed",
              [role],
            )
          ).rows[0].allowed,
        ).toBe(false);
    } finally {
      await db.exec('ROLLBACK');
    }
  });
  it('prevents ordinary users from promoting themselves via billing', async () => {
    await db.exec('grant update on subscriptions to authenticated; set role authenticated;');
    try {
      const result = await db.query(
        "update subscriptions set plan='studio' where user_id=$1 returning *",
        [other],
      );
      expect(result.rows).toHaveLength(0);
    } finally {
      await db.exec('reset role');
    }
  });
  it('reports missing coverage honestly and excludes synthetic measurements', async () => {
    const sql = readFileSync(new URL('../scripts/data-quality.sql', import.meta.url), 'utf8');
    const empty = await db.query<{ report: { history: { latest: string | null; waves: number } } }>(
      sql,
    );
    expect(empty.rows[0].report.history.latest).toBeNull();
    expect(empty.rows[0].report.history.waves).toBe(0);
    await db.exec('BEGIN');
    try {
      const channel = randomUUID();
      const measured = randomUUID(),
        missing = randomUUID(),
        synthetic = randomUUID();
      await db.query('insert into channels(id,youtube_channel_id,title) values($1,$2,$3)', [
        channel,
        channel,
        'Quality fixture',
      ]);
      for (const [id, demo] of [
        [measured, false],
        [missing, false],
        [synthetic, true],
      ])
        await db.query(
          'insert into videos(id,youtube_video_id,channel_id,title,published_at,is_demo) values($1,$5,$2,$3,now(),$4)',
          [id, channel, 'Quality fixture', demo, id],
        );
      await db.query(
        "insert into video_snapshots(video_id,views,captured_at) select $1,100,now()-hours*interval '1 hour' from generate_series(2,6,2) hours",
        [measured],
      );
      await db.query(
        "insert into video_snapshots(video_id,views,captured_at) values($1,100,now()-interval '1 hour')",
        [synthetic],
      );
      const result = await db.query<{
        report: {
          history: { waves: number; largest_gap_last_72h: number };
          recent_video_coverage: { total: number; no_samples: number; three_plus_samples: number };
        };
      }>(sql);
      expect(result.rows[0].report.history.waves).toBe(3);
      expect(result.rows[0].report.history.largest_gap_last_72h).toBe(2);
      expect(result.rows[0].report.recent_video_coverage).toMatchObject({
        total: 2,
        no_samples: 1,
        three_plus_samples: 1,
      });
    } finally {
      await db.exec('ROLLBACK');
    }
  });
});
