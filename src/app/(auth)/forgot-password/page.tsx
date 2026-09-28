import { PasswordRecoveryForm } from '@/components/password-recovery-form';
import { isDemo } from '@/lib/env';
export const metadata = { title: 'Forgot password' };
export default function ForgotPassword() {
  return <PasswordRecoveryForm demo={isDemo()} />;
}
