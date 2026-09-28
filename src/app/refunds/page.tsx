import { LegalLayout } from '@/components/legal-layout';
export const metadata = { title: 'Cancellation & refunds' };
export default function Refunds() {
  return (
    <LegalLayout title="Cancellation & refunds">
      <p>
        Free and demo workspaces are not charged. Paid subscriptions require enabled checkout in
        Billing; a disabled preview is not an order.
      </p>
      <h2>Cancel renewal</h2>
      <p>
        Use Billing → Cancel renewal or Manage payment & plan for an active Paddle subscription.
        Cancellation normally takes effect at the end of the paid period. Retain the provider
        confirmation. If a control fails, contact the operator or{' '}
        <a href="https://paddle.net/" target="_blank" rel="noreferrer">
          Paddle buyer support
        </a>{' '}
        before renewal. Deleting an account or clearing cookies alone does not cancel payment.
      </p>
      <h2>Refunds and withdrawal</h2>
      <p>
        Paddle acts as merchant of record and handles payment refunds under its{' '}
        <a href="https://www.paddle.com/legal/buyer-terms" target="_blank" rel="noreferrer">
          Buyer Terms
        </a>{' '}
        and applicable law. Contact Paddle support or the operator with the receipt/order
        identifier, purchase date and requested remedy. Do not send full card details.
      </p>
      <p>
        Mandatory withdrawal rights and remedies for defective or misdescribed services remain
        available. Where a 14-day withdrawal right applies, its starting point and any lawful
        exception depend on the transaction and law. Immediate access does not by itself waive that
        right; any required express consent or acknowledgment must appear at checkout. We do not
        impose a blanket “no refunds” rule.
      </p>
      <p>
        Refund and cancellation are separate requests. Approved refunds are processed through the
        provider; timing depends on the payment method. Contact support for duplicate, unauthorized
        or incorrect charges. Nothing here reduces statutory rights.
      </p>
    </LegalLayout>
  );
}
