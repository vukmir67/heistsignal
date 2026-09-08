import { Brand } from '@/components/brand';
import { ProfileForm } from '@/components/profile-form';
import { requirePageUser } from '@/lib/auth';
import { isDemo } from '@/lib/env';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Set up your workspace', robots: { index: false, follow: false } };
export default async function Onboarding() {
  await requirePageUser();
  return (
    <main id="main-content" className="onboarding">
      <Brand />
      <h1>Make this your workspace.</h1>
      <p>
        A little about your channel helps shape your research. You can change all of this later.
      </p>
      <section className="panel">
        <ProfileForm onboarding demo={isDemo()} />
      </section>
    </main>
  );
}
