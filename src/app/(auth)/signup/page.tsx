import { AuthForm } from '@/components/auth-form';
import { isDemo } from '@/lib/env';
export const metadata = { title: 'Create an account' };
export default function Signup() {
  return <AuthForm signup demo={isDemo()} />;
}
