import Link from 'next/link';
export function Mark() {
  return (
    <svg width="31" height="31" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="currentColor" />
      <path
        d="M8 8v16M24 8v16M8 16h6l3-6v12l3-6h4"
        stroke="var(--bg)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Brand() {
  return (
    <Link href="/" className="brand">
      <Mark />
      <span>
        heist<span className="brand-light">signal</span>
        <span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
export function Disclaimer() {
  return (
    <p className="disclaimer">
      HeistSignal is an independent analytics platform and is not affiliated with, endorsed by, or
      sponsored by Rockstar Games or Take-Two Interactive.
    </p>
  );
}
