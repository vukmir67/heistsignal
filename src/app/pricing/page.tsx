import Link from 'next/link';
import { MarketingHeader, MarketingFooter } from '@/components/marketing-layout';
import { PricingCards } from '@/components/pricing-cards';
export const metadata = {
  title: 'Pricing',
  description: 'A research plan for every stage of your GTA VI channel.',
};
export default function PricingPage() {
  return (
    <div className="marketing new-marketing">
      <MarketingHeader />
      <main id="main-content" className="pricing-page">
        <div className="centered-intro" data-reveal>
          <span className="section-kicker">Room for your next chapter.</span>
          <h1>
            Your ambition.
            <br />
            <em>Your pace.</em>
          </h1>
          <p>Start with a few signals. Go deeper when you’re ready.</p>
        </div>
        <PricingCards />
        <p className="pricing-footnote">
          Prices in USD, billed monthly for paid plans. Applicable tax and renewal details appear at
          checkout.
        </p>
        <div className="pricing-notes">
          <article>
            <span>01</span>
            <h2>Start without a card.</h2>
            <p>The free plan gives you a small daily selection of research opportunities.</p>
          </article>
          <article>
            <span>02</span>
            <h2>Know what you’re getting.</h2>
            <p>
              Signals are research estimates. AI generation and payments require connected
              providers. Email alerts are planned.
            </p>
          </article>
          <article>
            <span>03</span>
            <h2>Keep control.</h2>
            <p>
              Manage your subscription in billing. Cancel renewal and keep access through the paid
              period.
            </p>
          </article>
        </div>
        <div className="pricing-help">
          Want to understand the research first?{' '}
          <Link href="/#faq">See how the signals work ↗</Link>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
