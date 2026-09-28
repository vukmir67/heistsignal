import { LegalLayout } from '@/components/legal-layout';
import { operatorDetails } from '@/lib/legal';
export const metadata = { title: 'Security & contact' };
export default function Security() {
  const { email } = operatorDetails();
  return (
    <LegalLayout title="Security & contact">
      <p>
        Report suspected compromise, privacy concerns or vulnerabilities to{' '}
        <a href={`mailto:${email}?subject=HeistSignal%20security%20report`}>{email}</a>. Use the
        subject “HeistSignal security report”.
      </p>
      <h2>What to include</h2>
      <p>
        Describe the affected page, time, expected behavior and safe reproduction steps. Use your
        own account or synthetic data. Send minimal, redacted evidence, without passwords, session
        tokens, other users’ records or full payment details. This contact is not an encrypted
        submission channel.
      </p>
      <h2>Responsible reporting</h2>
      <p>
        Stop if testing exposes another person’s data. Do not extract, change or destroy it. Avoid
        denial-of-service tests, credential attacks, social engineering and testing third-party
        providers. Coordinate with the operator before intrusive testing. There is no paid bounty
        program or promise of legal immunity.
      </p>
      <h2>Account safety</h2>
      <p>
        Use a unique password and a password manager, protect your recovery email and sign out on
        shared devices. For suspected compromise, request a reset and contact support about ending
        other sessions.
      </p>
      <h2>Protection and limits</h2>
      <p>
        HeistSignal uses HTTPS, server authentication/authorization, database row-level policies,
        protected session cookies, script restrictions and request limits. They reduce risk but
        cannot guarantee incidents or data loss never occur. Incidents are assessed and communicated
        as required by law.
      </p>
    </LegalLayout>
  );
}
