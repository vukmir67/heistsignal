'use client';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
export function SignOut() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      onClick={async () => {
        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'logout' }),
          });
          if (res.ok) {
            router.push('/');
            router.refresh();
          } else toast.error('Could not sign out. Try again.');
        } catch {
          toast.error('Could not sign out. Try again.');
        }
      }}
    >
      Sign out
    </Button>
  );
}
