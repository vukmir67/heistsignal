'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
export function PageMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const items = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-visible', 'true');
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.08 },
    );
    const updateMotion = () => {
      observer.disconnect();
      items.forEach((item) => {
        if (preference.matches) {
          item.removeAttribute('data-motion');
        } else {
          item.setAttribute('data-motion', 'ready');
          observer.observe(item);
        }
      });
    };
    const revealFocusedContent = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      event.target.closest('[data-reveal]')?.setAttribute('data-visible', 'true');
    };
    updateMotion();
    preference.addEventListener('change', updateMotion);
    document.addEventListener('focusin', revealFocusedContent);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', updateMotion);
      document.removeEventListener('focusin', revealFocusedContent);
      items.forEach((item) => item.removeAttribute('data-motion'));
    };
  }, [pathname]);
  return null;
}
