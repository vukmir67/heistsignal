import { cookies } from 'next/headers';
import { getDataset } from '@/lib/data';
import { currentUser } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { ProfileManager } from '@/components/profile-manager';
import { PLANS } from '@/config/plans';
import { SignOut } from '@/components/sign-out';
import type { DbProfile } from '@/types/database';
import { hasBillingProvider } from '@/lib/env';
export const metadata = { title: 'Settings' };
export default async function Settings() {
  const data = await getDataset();
  const user = await currentUser();
  let profiles: Partial<DbProfile>[] = [];
  if (user)
    profiles =
      checked(
        await adminClient().from('profiles').select('*').eq('user_id', user.id).order('created_at'),
      ) || [];
  else {
    try {
      const profile = JSON.parse((await cookies()).get('heist-demo-profile')?.value || 'null');
      if (profile) profiles = [profile];
    } catch {}
  }
  const providers = [
    ['Account & saved research', !!process.env.NEXT_PUBLIC_SUPABASE_URL],
    ['YouTube discovery', !!process.env.YOUTUBE_API_KEY],
    ['AI content generation', !!process.env.OPENAI_API_KEY && !!process.env.AI_MODEL],
    ['Subscription billing', hasBillingProvider()],
    ['Transactional email', !!process.env.RESEND_API_KEY],
  ] as const;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR WORKSPACE, YOUR WAY</div>
          <h1>
            Settings<span className="heading-dot">.</span>
          </h1>
          <p>Manage your creator profile and see which services are available.</p>
        </div>
        {user && <SignOut />}
      </div>
      <div className="settings-grid">
        <section className="panel">
          <h2>Creator profile</h2>
          <ProfileManager
            profiles={profiles.slice(0, PLANS[data.plan].profiles)}
            demo={data.mode === 'demo'}
            limit={PLANS[data.plan].profiles}
          />
        </section>
        <aside>
          <section className="panel">
            <h2>Workspace connections</h2>
            {providers.map(([label, configured]) => (
              <div className="provider-row" key={label}>
                <span>{label}</span>
                <span className="tag">
                  {configured && data.mode === 'live' ? 'CONFIGURED' : 'NOT CONNECTED'}
                </span>
              </div>
            ))}
            <p style={{ fontSize: 12, marginTop: 20, lineHeight: 1.8 }}>
              Connections are managed by the workspace operator. Keys are never entered or exposed
              in your browser.
            </p>
          </section>
          <section className="notice" style={{ marginTop: 20 }}>
            <h3>Evidence before speculation.</h3>
            <p style={{ fontSize: 13, marginTop: 10 }}>
              Claim classifications describe source quality. Opportunity Scores measure creator
              activity. Neither is a guarantee of future views.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
