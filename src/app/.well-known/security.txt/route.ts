import { operatorDetails } from '@/lib/legal';
export function GET() {
  const expires = new Date(Date.now() + 180 * 86400000).toISOString();
  const origin = new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').origin;
  return new Response(
    [
      `Contact: mailto:${operatorDetails().email}`,
      `Expires: ${expires}`,
      `Canonical: ${origin}/.well-known/security.txt`,
      `Policy: ${origin}/security`,
      'Preferred-Languages: en, sr',
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}
