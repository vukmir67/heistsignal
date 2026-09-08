import { AuthForm } from '@/components/auth-form';
import { isDemo } from '@/lib/env';
export const metadata = { title: 'Log in' };
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      demo={isDemo()}
      initialMessage={
        params.error === 'confirmation'
          ? 'We could not finish email confirmation. The link may have expired or already been used. If your email is confirmed, sign in below. Otherwise, reopen the newest confirmation link in the browser where you signed up.'
          : ''
      }
    />
  );
}
