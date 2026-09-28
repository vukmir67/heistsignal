import { PasswordRecoveryForm } from '@/components/password-recovery-form';
import { isDemo } from '@/lib/env';
export const metadata = { title: 'Reset password' };
export default function ResetPassword() {
  return <PasswordRecoveryForm reset demo={isDemo()} />;
}
