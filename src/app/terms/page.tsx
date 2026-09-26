import Link from 'next/link';
import { Brand, Disclaimer } from '@/components/brand';
export const metadata = { title: 'Terms' };
export default function Terms() {
  return (
    <main id="main-content" className="legal-page">
      <Brand />
      <h1>Using HeistSignal</h1>
      <p>
        HeistSignal provides creator research, deterministic opportunity estimates, and optional
        AI-assisted drafting. Analytics depend on the collected public-data sample and may be
        incomplete or delayed. Scores are not guarantees of views, earnings, topic demand, or the
        accuracy of claims about a game.
      </p>
      <h2>Your research and content</h2>
      <p>
        Review the original sources and verify all factual claims before publishing. Treat rumors as
        rumors. You are responsible for your finished content and the permissions needed for any
        footage, images, music, or other materials you use.
      </p>
      <h2>Accounts and subscriptions</h2>
      <p>
        Keep your account secure. Plan allowances are shown in the billing page. Paddle displays
        applicable taxes, billing frequency, and renewal terms at checkout. Cancellation stops
        renewal at the end of the current billing period. Payment and subscription access changes
        take effect after provider confirmation.
      </p>
      <h2>Acceptable use</h2>
      <p>
        Do not attempt to bypass access limits, extract secrets, interfere with the service, or use
        the product to violate another person’s rights. YouTube data is provided through the
        official API. By using HeistSignal, you also agree to be bound by{' '}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
          YouTube’s Terms of Service
        </a>
        .
      </p>
      <h2>Development preview</h2>
      <p>
        Demo workspaces use synthetic records and sample content templates. Demo payments are
        disabled. These service terms and the operator’s contact and consumer policies require
        review for the operator’s jurisdiction before commercial launch.
      </p>
      <h2>Independent identity</h2>
      <Disclaimer />
      <p style={{ marginTop: 20 }}>
        <Link href="/privacy">Read the privacy notice</Link> ·{' '}
        <Link href="/">Back to HeistSignal</Link>
      </p>
    </main>
  );
}
