import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/privacy', '/terms'],
      disallow: [
        '/dashboard',
        '/radar',
        '/topics/',
        '/generate',
        '/watchlist',
        '/competitors',
        '/settings',
        '/billing',
        '/admin',
        '/api/',
        '/onboarding',
      ],
    },
    sitemap: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/sitemap.xml`,
  };
}
