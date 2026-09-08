import { Brand, Disclaimer } from '@/components/brand';
import { SignalSculpture } from '@/components/signal-sculpture';
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-page">
      <aside className="auth-story">
        <Brand />
        <div>
          <div className="eyebrow">A LITTLE CLARITY GOES A LONG WAY</div>
          <h1>
            Less noise.
            <br />
            <em>More signal.</em>
          </h1>
          <p>A clearer direction for your next GTA VI video.</p>
        </div>
        <SignalSculpture compact />
        <Disclaimer />
      </aside>
      <main id="main-content" className="auth-main">
        {children}
      </main>
    </div>
  );
}
