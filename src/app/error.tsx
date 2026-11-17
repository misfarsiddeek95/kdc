'use client';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('page.error', error.digest ?? '');
  }, [error]);
  return (
    <main id="main" className="section" style={{ minHeight: '60vh' }}>
      <div className="wrap" style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
        <span className="eyebrow">Something went wrong</span>
        <h1 className="h2">Sorry, this page didn’t load</h1>
        <p className="lead">Please try again. If it keeps happening, message us on WhatsApp and we’ll help you straight away.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="kdc-btn kdc-btn-primary" onClick={reset}>
            Try again
          </button>
          <a className="kdc-btn kdc-btn-secondary" href="https://wa.me/94776636590" rel="noopener">
            WhatsApp us
          </a>
        </div>
      </div>
    </main>
  );
}
