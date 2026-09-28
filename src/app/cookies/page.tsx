import { LegalLayout } from '@/components/legal-layout';
export const metadata = { title: 'Cookies' };
export default function Cookies() {
  return (
    <LegalLayout title="Cookies at HeistSignal">
      <p>
        The application uses cookies for requested workspace functionality. It includes no
        advertising cookies or optional third-party analytics script.
      </p>
      <h2>Essential cookies</h2>
      <ul>
        <li>
          Supabase session cookies (<code>sb-…</code>, sometimes split into numbered chunks)
          maintain login and refresh the session. They are HttpOnly, Secure in production and
          SameSite=Lax. The SDK controls expiry and renewal; browser cookie lifetime does not
          override server token validity.
        </li>
        <li>
          Supabase PKCE verifier cookies connect a confirmation or recovery request with its
          callback. Open the link in the requesting browser.
        </li>
        <li>
          <code>heist-password-recovery</code> is a signed, session-bound password-change grant
          lasting ten minutes. It is HttpOnly, Secure in production, SameSite=Strict, limited to the
          recovery API and cleared after successful update.
        </li>
        <li>
          <code>heist-demo</code> stores synthetic saved/tracked topics and weekly sample-generation
          counters; <code>heist-demo-profile</code> stores demo preferences. Both expire after 30
          days, subject to renewal during use. The weekly allowance resets independently of cookie
          expiry.
        </li>
      </ul>
      <h2>Providers</h2>
      <p>
        YouTube thumbnail hosts receive connection information when images load. Cloudflare may
        process security information or set security cookies depending on enabled protections.
        Paddle may use checkout storage when you open an enabled payment flow. Providers publish
        their own policies. Future optional tracking must be explained and offered with appropriate
        controls before it runs.
      </p>
      <h2>Your controls</h2>
      <p>
        Clear or block cookies in your browser and sign out to end the current application session.
        Clearing cookies logs you out, resets demo data and may invalidate a pending
        confirmation/reset link. It does not delete live records or cancel subscriptions. Essential
        cookies support functionality you request; we do not present an “accept all” banner for
        optional tracking that the application does not run.
      </p>
    </LegalLayout>
  );
}
