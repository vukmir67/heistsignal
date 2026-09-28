import Link from 'next/link';
import { LegalLayout } from '@/components/legal-layout';
export const metadata = { title: 'Privacy' };
export default function Privacy() {
  return (
    <LegalLayout title="Privacy at HeistSignal">
      <p>
        This notice explains how the HeistSignal operator, identified below, handles personal
        information. HeistSignal uses YouTube API Services to provide creator research. Demo
        workspaces contain labeled synthetic records.
      </p>
      <h2>Information and purposes</h2>
      <ul>
        <li>
          Account email, identifier and authentication records support registration, email
          confirmation, login and recovery. Supabase Auth handles passwords; the application does
          not store plaintext passwords.
        </li>
        <li>
          Optional creator preferences, channel URLs, saved topics and tracked channels provide your
          workspace. Drafts, topic context and usage records support requested features and plan
          allowances.
        </li>
        <li>
          Subscription status and payment-provider identifiers support enabled billing. Paddle
          collects payment details; HeistSignal does not store full card numbers.
        </li>
        <li>
          Public video/channel metadata, identifiers, publication times and observed statistics come
          from YouTube API Services. We do not download or rehost videos, request private YouTube
          access or collect YouTube passwords. Third-party thumbnails load directly from their host,
          which receives connection information.
        </li>
        <li>
          Technical connection information and logs support hosting, abuse prevention and
          troubleshooting. Keyed digests of account identifiers or email addresses support request
          limits. We do not intentionally put passwords, access tokens or payment details in
          application logs.
        </li>
        <li>
          Support messages and policy-acceptance records support requests, complaints and service
          administration.
        </li>
      </ul>
      <h2>Legal bases and choices</h2>
      <p>
        Account and requested workspace processing is necessary to provide the service under our
        terms. Security, abuse prevention and proportionate service measurement rely on legitimate
        interests; you may object where applicable. Legally required records rely on legal
        obligations. Optional marketing or nonessential tracking, if introduced, requires a separate
        appropriate choice. Agreeing to this notice does not subscribe you to marketing.
      </p>
      <p>
        Account email is needed for a live workspace. Creator preferences are optional. We do not
        sell personal information or use it for targeted advertising. Topic scores evaluate content
        opportunities; they do not make decisions about individuals with legal or similarly
        significant effects.
      </p>
      <h2>Recipients and international processing</h2>
      <p>
        Supabase provides storage and authentication, Render hosts the application, and Cloudflare
        handles DNS and web traffic protection. Google/YouTube supplies public source data and
        thumbnails. Resend supplies configured transactional email. When enabled and requested,
        OpenAI receives relevant topic/source context for drafting; Paddle provides checkout and
        subscriptions. An integration does not imply that an optional provider is active.
      </p>
      <p>
        Providers may process information outside your country, including outside the EEA.
        Applicable provider agreements and transfer safeguards must support those transfers. Contact
        the operator for the providers and safeguards applicable to your account. Information may
        also be disclosed where required by law or necessary to protect legal rights.
      </p>
      <h2>Retention</h2>
      <p>
        Source observations, derived signals and source-grounded generations are scheduled for
        deletion after 29 days, including expired source copies embedded in newer records.
        Independent hourly database cleanup supports this window while the database operates.
        Downtime or restores require cleanup before expired data is served.
      </p>
      <p>
        Account settings remain until deletion or until no longer needed. Necessary subscription,
        policy-acceptance and support records may remain for applicable recordkeeping or legal
        claims; request the period and reason for any record kept after deletion. Rate-limit
        counters expire within 15 minutes and old counters are removed during subsequent requests.
        Provider logs and backups follow provider settings; retained copies may take longer to
        expire and are not ordinary workspace access.
      </p>
      <p>
        The operator also keeps encrypted database recovery copies with a maximum 24-hour usable
        window, shortened when needed to respect source-data expiry. Expired copies are refused for
        restoration and scheduled for deletion. Local backup and deletion tasks depend on the
        operator’s computer being online; if it is offline, cleanup resumes when it next runs.
        Restored databases remain isolated until expired sources and post-backup account deletions
        have been reconciled.
      </p>
      <h2>Your rights and requests</h2>
      <p>
        Contact the operator from your registered email for access, export, correction, deletion,
        restriction or portability where applicable. You can object to legitimate-interest
        processing and withdraw optional consent without affecting earlier lawful processing. We
        verify identity proportionately; never send passwords, session tokens or full card details.
        If a request is refused or limited, we explain why and the available remedies.
      </p>
      <p>
        We respond without undue delay and within the statutory deadline, normally one month under
        GDPR or 30 days under Serbian data protection law. Any lawful extension is explained within
        the initial period. Requests to delete stored YouTube-related user data are handled as soon
        as possible and within seven calendar days. Deleting HeistSignal data does not remove
        content from YouTube.
      </p>
      <p>
        You may complain to your competent data protection authority, including the{' '}
        <a href="https://www.poverenik.rs/" target="_blank" rel="noreferrer">
          Serbian Commissioner
        </a>{' '}
        where applicable, or an{' '}
        <a
          href="https://www.edpb.europa.eu/about-edpb/about-edpb/members_en"
          target="_blank"
          rel="noreferrer"
        >
          EEA authority
        </a>
        . Contacting us first is optional.
      </p>
      <h2>Cookies and security</h2>
      <p>
        Essential session, confirmation/recovery and demo cookies support requested features. Read
        the <Link href="/cookies">Cookie Notice</Link>. No optional advertising or third-party
        analytics script is included in the application. Hosting providers may process security
        information under their policies.
      </p>
      <p>
        We apply access controls, encrypted HTTPS transport and request protections. No system can
        promise that all unauthorized access or loss is impossible. Report suspected issues through
        our <Link href="/security">security contact</Link>.
      </p>
      <h2>Age and changes</h2>
      <p>
        The service is intended for adults aged 18 or over. Contact us if a child has supplied
        personal information. Material changes will be communicated through the service or account
        contact where appropriate; the date above identifies this version.
      </p>
      <h2>YouTube policies</h2>
      <p>
        YouTube use is subject to{' '}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
          YouTube’s Terms of Service
        </a>{' '}
        and{' '}
        <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
          Google’s Privacy Policy
        </a>
        . We do not request Google OAuth permissions. If you separately authorized a Google
        application, manage it in{' '}
        <a
          href="https://security.google.com/settings/security/permissions"
          target="_blank"
          rel="noreferrer"
        >
          Google security settings
        </a>
        .
      </p>
    </LegalLayout>
  );
}
