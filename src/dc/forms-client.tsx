'use client';
/**
 * Browser side of the enquiry and reservation forms.
 * The server (src/app/api/*) is the security boundary: it re-validates
 * everything, checks the signed form token, the honeypot, the rate limit and
 * (when configured) reCAPTCHA, then forwards to the Laravel API or a webhook.
 */
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';

export type SubmitResult =
  | { ok: true; reference?: string; whatsapp?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? '';
let tokenPromise: Promise<string | null> | null = null;

/** Fetch the signed form token early: the server rejects tokens younger than 3 s. */
export function primeFormToken(): Promise<string | null> {
  if (!tokenPromise) {
    tokenPromise = fetch('/api/form-token/', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { token?: string } | null) => j?.token ?? null)
      .catch(() => null);
  }
  return tokenPromise;
}

declare global {
  interface Window {
    grecaptcha?: { ready: (cb: () => void) => void; execute: (key: string, o: { action: string }) => Promise<string> };
  }
}
function loadRecaptcha(): Promise<void> {
  if (!RECAPTCHA_SITE_KEY || typeof window === 'undefined') return Promise.resolve();
  if (window.grecaptcha) return Promise.resolve();
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
}
async function recaptchaToken(action: string): Promise<string | undefined> {
  if (!RECAPTCHA_SITE_KEY) return undefined;
  await loadRecaptcha();
  const g = window.grecaptcha;
  if (!g) return undefined;
  return new Promise((resolve) => g.ready(() => g.execute(RECAPTCHA_SITE_KEY, { action }).then(resolve, () => resolve(undefined))));
}

export async function submitForm(kind: 'enquiry' | 'reservation', payload: Record<string, unknown>, honeypot = ''): Promise<SubmitResult> {
  try {
    const [formToken, captcha] = await Promise.all([primeFormToken(), recaptchaToken(kind)]);
    tokenPromise = null; // one token per submission
    const res = await fetch(kind === 'reservation' ? '/api/reservations/' : '/api/enquiries/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ ...payload, formToken, recaptchaToken: captcha, company: honeypot }),
    });
    const body = (await res.json().catch(() => ({}))) as Partial<SubmitResult> & { message?: string };
    if (res.ok && body.ok) return body as SubmitResult;
    return { ok: false, message: body.message ?? 'Sorry, that didn’t send. Please try again or message us on WhatsApp.', fieldErrors: (body as { fieldErrors?: Record<string, string[]> }).fieldErrors };
  } catch {
    return { ok: false, message: 'You seem to be offline. Please try again, or message us on WhatsApp.' };
  }
}

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'done'; reference?: string; whatsapp?: string } | { kind: 'error'; message: string };

/** Drop-in replacement for the design's static <form>, wired to /api/enquiries. */
export function DCForm({ children, kind = 'enquiry', className, style, id }: { children?: ReactNode; kind?: 'enquiry'; className?: string; style?: CSSProperties; id?: string }) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    void primeFormToken();
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const data: Record<string, string> = {};
    let honeypot = '';
    for (const el of Array.from(form.elements) as (HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[]) {
      const key = el.name || el.id;
      if (!key || el.type === 'submit' || el.type === 'button') continue;
      if (key === 'company') { honeypot = el.value; continue; }
      data[key.replace(/^c-/, '')] = el.value;
    }
    setStatus({ kind: 'sending' });
    const res = await submitForm(kind, data, honeypot);
    if (res.ok) {
      setStatus({ kind: 'done', reference: res.reference, whatsapp: res.whatsapp });
      if (!res.whatsapp) form.reset();
    } else setStatus({ kind: 'error', message: res.message });
  }

  return (
    <form ref={ref} id={id} className={className} style={style} onSubmit={onSubmit} noValidate={false} aria-busy={status.kind === 'sending'}>
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id ?? 'f'}-company`}>Company (leave empty)</label>
        <input id={`${id ?? 'f'}-company`} name="company" tabIndex={-1} autoComplete="off" />
      </div>
      {children}
      <div role="status" aria-live="polite" className="form-status">
        {status.kind === 'sending' ? <p className="small muted">Sending…</p> : null}
        {status.kind === 'done' && !status.whatsapp ? (
          <p className="form-ok">
            Thank you, your message is with the KDC team. We usually reply within 24 hours{status.reference ? ` (reference ${status.reference})` : ''}.
          </p>
        ) : null}
        {status.kind === 'done' && status.whatsapp ? (
          <p className="form-ok">
            One last step: <a href={status.whatsapp} rel="noopener" target="_blank">send your message on WhatsApp</a> so it reaches the team straight away.
          </p>
        ) : null}
        {status.kind === 'error' ? (
          <p className="form-err" role="alert">
            {status.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
