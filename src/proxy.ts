import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
export async function proxy(request: NextRequest) {
  if (
    process.env.HEISTSIGNAL_MODE === 'demo' ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  await supabase.auth.getUser();
  return response;
}
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/radar/:path*',
    '/topics/:path*',
    '/generate/:path*',
    '/watchlist/:path*',
    '/competitors/:path*',
    '/settings/:path*',
    '/billing/:path*',
    '/admin/:path*',
    '/onboarding',
    '/api/((?!webhooks|cron).*)',
  ],
};
