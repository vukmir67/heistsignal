import Link from 'next/link';
import { Brand, Disclaimer } from './brand';
import { legalVersion, operatorDetails } from '@/lib/legal';

export function OperatorContact() {
  const operator = operatorDetails();
  return (
    <p>
      {operator.name}, operator of HeistSignal. Contact:{' '}
      <a href={`mailto:${operator.email}`}>{operator.email}</a>.
      {operator.address && <> Address: {operator.address}.</>}
      <> Operator status: {operator.status}.</>
      {operator.registration && <> Registration: {operator.registration}.</>}
    </p>
  );
}

export function LegalLayout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main-content" className="legal-page">
      <Brand />
      <h1>{title}</h1>
      <p>Last updated: {legalVersion}</p>
      <nav aria-label="Legal information" className="legal-navigation">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/cookies">Cookies</Link>
        <Link href="/refunds">Cancellation & refunds</Link>
        <Link href="/security">Security & contact</Link>
      </nav>
      {children}
      <h2>Operator contact</h2>
      <OperatorContact />
      <Disclaimer />
      <p>
        <Link href="/">Back to HeistSignal</Link>
      </p>
    </main>
  );
}
