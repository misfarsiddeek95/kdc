'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { __A } from './runtime';

type NavLink = { label: string; href: string; current?: string };

/** Menu button + panel for small screens. Closes on navigation, Escape and outside click. */
export function MobileMenu({ links }: { links?: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const pathname = usePathname();
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Close when the route changes (state adjustment during render, no effect needed).
  if (open && openedAt !== pathname) {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    panel.current?.querySelector<HTMLElement>('a')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        className="menu-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpenedAt(pathname);
          setOpen((o) => !o);
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        <span>{open ? 'Close' : 'Menu'}</span>
      </button>
      <div ref={panel} id={id} className="mobile-nav" hidden={!open}>
        <nav aria-label="Main (mobile)">
          <ul>
            {(links ?? []).map((l) => (
              <li key={l.href}>
                <__A href={l.href} aria-current={l.current as 'page' | undefined}>
                  {l.label}
                </__A>
              </li>
            ))}
          </ul>
          <div className="mobile-nav-acts">
            <__A className="kdc-btn kdc-btn-book" href="Booking.dc.html">
              Book a dive
            </__A>
            <a className="kdc-btn kdc-btn-secondary" href="https://wa.me/94776636590" rel="noopener">
              WhatsApp us
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
