'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
export function PageMotion() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    const items = document.querySelectorAll('[data-reveal]');
    items.forEach((item) => {
      item.setAttribute('data-motion', 'ready');
      observer.observe(item);
    });
    return () => {
      observer.disconnect();
      items.forEach((item) => item.removeAttribute('data-motion'));
    };
  }, [pathname]);
  return null;
}
