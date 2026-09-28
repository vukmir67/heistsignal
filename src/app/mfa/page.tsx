import { notFound, redirect } from 'next/navigation';
import { currentUser, isAdminEmail } from '@/lib/auth';
import { authClient } from '@/lib/supabase/server';
import { AdminMfa } from '@/components/admin-mfa';
export const metadata = {
  title: 'Administrator verification',
  robots: { index: false, follow: false },
};
export default async function Mfa() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (!isAdminEmail(user.email)) notFound();
  const db = await authClient();
  const { data, error } = await db.auth.mfa.listFactors();
  if (error) throw new Error('Administrator verification is temporarily unavailable.');
  const factors = data.totp.filter((factor) => factor.status === 'verified').map(({ id }) => id);
  return (
    <main id="main-content" className="legal-page">
      <AdminMfa factors={factors} />
    </main>
  );
}
