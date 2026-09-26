import Link from 'next/link';
import { Brand, Disclaimer } from '@/components/brand';
export const metadata = { title: 'Privacy' };
export default function Privacy() {
  return (
    <main id="main-content" className="legal-page">
      <Brand />
      <h1>Privacy at HeistSignal</h1>
      <p>
        HeistSignal uses account information and creator preferences to provide research workspaces.
        In demo mode, sample preferences and sample-generation counts are stored in cookies in your
        browser. No real YouTube analytics are implied by these samples.
      </p>
      <h2>Data we use</h2>
      <p>
        A connected workspace stores your account identifier, optional creator profile, tracked
        channels, saved topics, generated content, usage events, and subscription status. Public
        YouTube video and channel metadata is collected through the official YouTube API. We do not
        download or rehost videos or ask for access to your private YouTube account.
      </p>
      <h2>Service providers</h2>
      <p>
        Supabase provides authentication and storage. Relevant topic metadata is sent to OpenAI when
        you request a content pack. Paddle handles payments; HeistSignal stores provider identifiers
        and subscription status, not full card details. Resend may deliver transactional email.
      </p>
      <h2>Retention and control</h2>
      <p>
        Source snapshots, derived signal records, and source-grounded content generations are
        scheduled for deletion once they are older than 29 days, with independent hourly database
        cleanup. This keeps the normal retention window below 30 days while the database is
        operational. Account and billing records remain for the duration of the service relationship
        and any required recordkeeping. You can remove tracked topics and competitors in your
        workspace. Contact the workspace operator for account access, export, or deletion requests.
      </p>
      <p>
        Requests to delete stored YouTube-related user data are handled as soon as possible and
        within seven calendar days. Removing data from HeistSignal does not delete anything on
        YouTube. Use YouTube directly to manage or delete your original content.
      </p>
      <h2>Third-party policies</h2>
      <p>
        YouTube use is subject to{' '}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
          YouTube’s Terms of Service
        </a>{' '}
        and{' '}
        <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
          Google’s Privacy Policy
        </a>
        . Providers process data under their own applicable policies.
      </p>
      <h2>Operator contact</h2>
      <p>
        {process.env.LEGAL_CONTACT_EMAIL ? (
          <a href={`mailto:${process.env.LEGAL_CONTACT_EMAIL}`}>
            {process.env.LEGAL_CONTACT_EMAIL}
          </a>
        ) : (
          'This development preview has no public service operator contact configured. Live account and payment services must be configured before public launch.'
        )}
      </p>
      <div style={{ marginTop: 35 }}>
        <Disclaimer />
        <Link href="/" className="text-link" style={{ marginTop: 20 }}>
          Back to HeistSignal
        </Link>
      </div>
    </main>
  );
}
