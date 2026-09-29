'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Radar,
  FileText,
  Users,
  Bookmark,
  Settings,
  CreditCard,
  ArrowUpRight,
  Menu,
  X,
  Shield,
  CircleHelp,
} from 'lucide-react';
import { Brand, Disclaimer } from './brand';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
const nav = [
  ['/dashboard', 'Overview', LayoutDashboard],
  ['/radar', 'Radar', Radar],
  ['/watchlist', 'Saved ideas', Bookmark],
  ['/competitors', 'Competitors', Users],
  ['/generate', 'Content Studio', FileText],
] as const;
export function Shell({
  children,
  demo,
  admin = false,
  email,
  plan = 'pro',
  reviewUntil,
}: {
  children: React.ReactNode;
  demo: boolean;
  admin?: boolean;
  email?: string;
  plan?: string;
  reviewUntil?: string;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const aside = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const menuButton = menu.current;
    document.body.style.overflow = 'hidden';
    aside.current?.querySelector<HTMLElement>('.mobile-close')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key !== 'Tab') return;
      const nodes = Array.from(
        aside.current?.querySelectorAll<HTMLElement>('a, button') || [],
      ).filter((el) => el.getClientRects().length);
      const first = nodes[0],
        last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.body.style.overflow = previousOverflow;
      menuButton?.focus();
    };
  }, [open]);
  const secondary = [
    ['/settings', 'Settings', Settings],
    ['/billing', 'Your plan', CreditCard],
    ...(admin ? [['/admin', 'Admin', Shield] as const] : []),
    ['/#faq', 'Help', CircleHelp],
  ] as const;
  const current =
    [...nav, ...secondary].find((n) => n[0] === path)?.[1] ||
    (path.startsWith('/topics/') ? 'Topic analysis' : 'Workspace');
  return (
    <div className="workspace">
      <aside
        ref={aside}
        id="workspace-navigation"
        className={cn('sidebar', open && 'sidebar-open')}
      >
        <div className="sidebar-brand">
          <Brand />
          <button
            className="mobile-close icon-button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-label">
          <span className="game-glyph">VI</span>
          <span>
            GTA VI workspace<small>Creator research</small>
          </span>
        </div>
        <div className="nav-label">RESEARCH</div>
        <nav aria-label="Workspace navigation">
          {nav.map(([href, label, Icon]) => (
            <Link
              onClick={() => setOpen(false)}
              className={cn('nav-item', path === href && 'active')}
              aria-current={path === href ? 'page' : undefined}
              href={href}
              key={href}
            >
              <Icon size={18} strokeWidth={1.6} />
              {label}
              {path === href && <span className="active-nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-rule" />
          <nav aria-label="Account navigation">
            {secondary.map(([href, label, Icon]) => (
              <Link
                onClick={() => setOpen(false)}
                className={cn('nav-item', path === href && 'active')}
                aria-current={path === href ? 'page' : undefined}
                href={href}
                key={href}
              >
                <Icon size={17} strokeWidth={1.6} />
                {label}
              </Link>
            ))}
          </nav>
          <Link className="account" href="/settings" onClick={() => setOpen(false)}>
            <div className="avatar">{email?.slice(0, 2).toUpperCase() || 'HC'}</div>
            <div>
              <strong>{email?.split('@')[0] || 'Heist Creator'}</strong>
              <small>{demo ? 'Demo workspace' : `${plan} plan`}</small>
            </div>
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </aside>
      {open && (
        <button
          aria-label="Close navigation"
          className="sidebar-shade"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              ref={menu}
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              aria-expanded={open}
              aria-controls="workspace-navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span className="topbar-breadcrumb">
              Workspace <span>/</span>
            </span>
            <span>{current}</span>
          </div>
          <div className="topbar-right">
            <span className="workspace-mode">{demo ? 'Demo' : 'GTA VI'}</span>
            <Button size="sm" asChild>
              <Link href="/generate">
                Create a draft <ArrowUpRight size={15} />
              </Link>
            </Button>
          </div>
        </header>
        {demo && (
          <div className="demo-banner">
            <strong>DEMO DATA</strong>
            <span>Synthetic sample workspace · Sep 5, 2026. These are not live results.</span>
          </div>
        )}
        <main id="main-content" className="app-content">
          {reviewUntil && (
            <p className="notice">
              Temporary YouTube review access: full radar, topic saving and up to five public
              channels. Expires {new Date(reviewUntil).toUTCString()}. Your billing plan remains{' '}
              {plan}.
            </p>
          )}
          <p className="disclaimer">
            Scores, growth rates and topic labels are HeistSignal estimates calculated from a
            limited sample of public YouTube data. They are not metrics supplied or endorsed by
            YouTube and do not guarantee future views or earnings.
          </p>
          {children}
        </main>
        <footer className="app-footer">
          <Disclaimer />
          <p>
            <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
            {' · '}
            <Link href="/cookies">Cookies</Link>
            {' · '}
            <Link href="/security">Contact</Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
