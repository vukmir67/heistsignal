import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const root = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  return ['', '/pricing', '/privacy', '/terms', '/cookies', '/refunds', '/security'].map(
    (path) => ({ url: `${root}${path}` }),
  );
}
