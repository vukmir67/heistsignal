import Link from 'next/link';
import { LegalLayout } from '@/components/legal-layout';
export const metadata = { title: 'Terms' };
export default function Terms() {
  return (
    <LegalLayout title="Using HeistSignal">
      <h2>The service and your account</h2>
      <p>
        These terms govern the creator-research service supplied by the operator below. You must be
        at least 18 and able to enter an agreement. Provide accurate details, keep your password
        private and report suspected compromise. Our <Link href="/privacy">Privacy Notice</Link>{' '}
        explains data handling.
      </p>
      <p>
        HeistSignal provides source-based research, opportunity estimates and optional AI drafting
        where configured. Coverage can be incomplete, delayed or unavailable. Scores and drafts are
        not promises of views, earnings, demand or factual accuracy. Demo records are synthetic and
        demo payments are disabled. Free hosting can have cold starts and interruptions.
      </p>
      <h2>Your research and intellectual property</h2>
      <p>
        Verify sources and factual claims, distinguish rumors from confirmed information and obtain
        permissions needed for footage, images, music and other materials. You retain rights you
        hold in supplied material and permit processing necessary for requested features. The
        service grants no rights to third-party content. AI output may be inaccurate or non-unique
        and does not guarantee copyright protection.
      </p>
      <p>
        HeistSignal branding and application materials remain with their rights holders. GTA,
        Rockstar Games, Take-Two, YouTube and Google names and marks belong to their owners.
        HeistSignal is independent and does not imply their sponsorship or endorsement.
      </p>
      <h2>Plans, prices and cancellation</h2>
      <p>
        Pricing and Billing identify available plans and allowances. Features require enabled
        providers. When checkout is available, it displays currency, taxes, billing frequency,
        renewal and discount terms before payment. Paddle acts as merchant of record for its
        checkout and its{' '}
        <a href="https://www.paddle.com/legal/buyer-terms" target="_blank" rel="noreferrer">
          Buyer Terms
        </a>{' '}
        apply to the transaction.
      </p>
      <p>
        Cancel renewal in Billing or the Paddle portal. Cancellation normally stops future renewal
        and preserves access until the paid period ends. Plan changes and charges take effect after
        provider confirmation. Read <Link href="/refunds">Cancellation & refunds</Link> for support
        and withdrawal information. Account deletion is separate from payment cancellation.
      </p>
      <h2>Acceptable use</h2>
      <p>
        Do not bypass limits, steal credentials, access other accounts, disrupt the service,
        distribute unlawful material or infringe others’ rights. Do not overwhelm the application
        with automation or resell raw API datasets. Report vulnerabilities through{' '}
        <Link href="/security">Security & contact</Link>; use of the site does not authorize testing
        other users’ data or provider infrastructure.
      </p>
      <p>
        HeistSignal uses YouTube API Services. By using HeistSignal, you also agree to be bound by{' '}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
          YouTube’s Terms of Service
        </a>
        . Public API access does not mean Google approves every product use or estimate.
      </p>
      <h2>Availability, changes and suspension</h2>
      <p>
        We may maintain, update or restrict features to protect the service, address abuse, meet
        legal requirements or respond to provider changes. Where practicable we give notice of
        material changes. Accounts may be suspended for serious abuse or security risk. Contact us
        to challenge suspension or obtain help exporting data.
      </p>
      <h2>Responsibility and consumer rights</h2>
      <p>
        Use research with your own judgment. To the extent permitted by law, the operator is not
        responsible for speculative earnings or indirect losses from relying on estimates or drafts.
        Nothing excludes liability that cannot lawfully be excluded, including mandatory remedies or
        applicable liability for fraud, intentional wrongdoing or negligence. Statutory withdrawal,
        refund, privacy and court-access rights remain available.
      </p>
      <h2>Complaints and disputes</h2>
      <p>
        Contact the operator with the account email, issue and requested resolution. Never include
        passwords or full payment details. We aim to acknowledge complaints within eight days; any
        shorter mandatory deadline applies. Serbian law governs these terms, subject to applicable
        mandatory law. Disputes remain subject to competent courts. Mandatory protections of your
        residence remain available, and contacting us does not prevent regulatory complaints or
        legal remedies.
      </p>
      <h2>Changes</h2>
      <p>
        The version date appears above. Material changes will be communicated through the service or
        account contact where appropriate and apply prospectively, subject to law. Separate consent
        will be requested where required.
      </p>
    </LegalLayout>
  );
}
