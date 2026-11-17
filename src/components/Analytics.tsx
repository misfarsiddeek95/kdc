'use client';
import { useEffect } from 'react';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? '';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function consented(): boolean {
  try {
    return window.localStorage.getItem('kdc-cookies') === 'accepted';
  } catch {
    return false;
  }
}

function load() {
  if (!GA_ID || !/^G-[A-Z0-9]{4,20}$/.test(GA_ID) || window.gtag) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

/** Google Analytics 4, loaded only after the visitor accepts cookies in the footer bar. */
export function Analytics() {
  useEffect(() => {
    if (!GA_ID) return;
    if (consented()) load();
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === 'accepted') load();
    };
    window.addEventListener('kdc-consent', on);
    return () => window.removeEventListener('kdc-consent', on);
  }, []);
  return null;
}
