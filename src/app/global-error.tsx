'use client';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: 32, color: '#06003b' }}>
        <h1>Sorry, the site didn’t load</h1>
        <p>Please try again, or message Kalpitiya Diving Center on WhatsApp: +94 77 663 6590.</p>
        <button type="button" onClick={reset}>
          Try again
        </button>
      </body>
    </html>
  );
}
