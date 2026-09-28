import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';
import './design.css';
import './marketing.css';
import './responsive.css';
import './cinematic.css';
import { PageMotion } from '@/components/motion';
import { connection } from 'next/server';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: 'HeistSignal — Find the topic before it blows up.',
    template: '%s | HeistSignal',
  },
  description:
    'Creator intelligence for GTA VI. Find accelerating YouTube topics, understand breakout videos, and make your next video with evidence.',
  openGraph: {
    title: 'HeistSignal — Find the topic before it blows up.',
    description: 'Find emerging GTA VI topics before they become saturated.',
    type: 'website',
  },
  twitter: { card: 'summary' },
};
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Nonce-bearing scripts must be rendered for the incoming request, never prerendered.
  await connection();
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
        <PageMotion />
        <Toaster theme="dark" richColors position="bottom-right" />
      </body>
    </html>
  );
}
