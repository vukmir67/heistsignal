// Shared by Proxy and tests. Inline styles remain necessary for charts and current UI.
export function contentSecurityPolicy(nonce: string, development = false) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://i.ytimg.com https://yt3.ggpht.com https://*.paddle.com",
    "font-src 'self' data:",
    `connect-src 'self' https://*.paddle.com${development ? ' ws://127.0.0.1:* ws://localhost:*' : ''}`,
    'frame-src https://*.paddle.com',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const, // Confirmation/recovery links arrive from external mail sites.
  path: '/',
};
