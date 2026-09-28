import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { randomBytes } from 'node:crypto';
import { contentSecurityPolicy, sessionCookieOptions } from '@/lib/security-policy';
export async function proxy(request: NextRequest) {
  const nonce = randomBytes(24).toString('base64');
  const csp = contentSecurityPolicy(nonce, process.env.NODE_ENV === 'development');
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const next = () => {
    const response = NextResponse.next({ request: { headers } });
    response.headers.set('Content-Security-Policy', csp);
    // Auth refresh can set cookies on otherwise public pages. Never share these responses.
    // HTML rewriting (for example CDN email obfuscation) breaks React hydration.
    response.headers.set('Cache-Control', 'private, no-store, no-transform');
    return response;
  };
  if (
    process.env.HEISTSIGNAL_MODE === 'demo' ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return next();
  let response = next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          headers.set('cookie', request.cookies.toString());
          response = next();
          items.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, { ...options, ...sessionCookieOptions }),
          );
        },
      },
    },
  );
  try {
    await supabase.auth.getUser();
  } catch {
    // Authorization is enforced again by the server data layer. Do not expose provider errors.
  }
  return response;
}
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.well-known).*)',
  ],
};
