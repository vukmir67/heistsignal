import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Brand, Disclaimer } from './brand';
import { Button } from './ui/button';
export function MarketingHeader() {
  return (
    <header className="site-header">
      <Brand />
      <nav aria-label="Main navigation">
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/#signals">The product</Link>
        <Link href="/pricing">Pricing</Link>
      </nav>
      <div className="site-header-actions">
        <Link className="login-link" href="/login">
          Log in
        </Link>
        <Button asChild>
          <Link href="/signup">
            Start free <ArrowUpRight size={16} />
          </Link>
        </Button>
        <details className="site-mobile-menu">
          <summary aria-label="Open menu">
            <span />
            <span />
          </summary>
          <nav aria-label="Mobile navigation">
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#signals">The product</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/login">Log in</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
export function MarketingFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <Brand />
        <p>A little signal goes a long way.</p>
        <nav aria-label="Footer">
          <Link href="/pricing">Pricing</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/refunds">Refunds</Link>
          <Link href="/security">Security & contact</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getUTCFullYear()} HeistSignal</span>
        <Disclaimer />
      </div>
    </footer>
  );
}
