import { AuthForm } from '@/components/auth-form';
import { isDemo } from '@/lib/env';
export const metadata = { title: 'Log in' };
export default function Login() {
  return <AuthForm demo={isDemo()} />;
}
