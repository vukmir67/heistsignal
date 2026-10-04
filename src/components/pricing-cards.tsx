import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { PLANS } from '@/config/plans';
import { Button } from './ui/button';
import { hasBillingProvider, isDemo } from '@/lib/env';
const descriptions = {
  free: 'A first look at what’s moving.',
  creator: 'A clear direction for your next video.',
  pro: 'Go deeper. See the bigger picture.',
  studio: 'One home for every creator profile.',
};
export function PricingCards() {
  const paidAvailable =
    !isDemo() && hasBillingProvider() && process.env.PADDLE_ENVIRONMENT === 'production';
  return (
    <div className="pricing-grid public-pricing">
      {Object.entries(PLANS).map(([key, plan]) => (
        <article
          data-reveal
          className={`price-card ${key === 'creator' ? 'featured' : ''}`}
          key={key}
        >
          <div className="price-plan-name">
            <h3>{plan.name}</h3>
            {key === 'creator' && <span className="plan-note">The sweet spot</span>}
          </div>
          <p className="plan-description">{descriptions[key as keyof typeof descriptions]}</p>
          <div className="price">
            ${plan.price}
            <span>{plan.price ? '/ month' : '/ forever'}</span>
          </div>
          {key !== 'free' && !paidAvailable ? (
            <Button variant="outline" disabled>
              Coming soon
            </Button>
          ) : (
            <Button variant={key === 'creator' ? 'default' : 'outline'} asChild>
              <Link href={key === 'free' ? '/signup' : `/billing?plan=${key}`}>
                {key === 'free' ? 'Start free' : `Choose ${plan.name}`}
                <ArrowUpRight size={16} />
              </Link>
            </Button>
          )}
          <ul>
            {plan.features.map((feature) => (
              <li key={feature}>
                <Check size={15} />
                {feature}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
