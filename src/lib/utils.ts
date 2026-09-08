import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export const compact = (n: number) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
export function relativeTime(value: string, now = Date.now()) {
  const h = Math.max(0, (now - Date.parse(value)) / 3600000);
  return h < 1
    ? `${Math.max(1, Math.round(h * 60))}m ago`
    : h < 48
      ? `${Math.round(h)}h ago`
      : `${Math.round(h / 24)}d ago`;
}
