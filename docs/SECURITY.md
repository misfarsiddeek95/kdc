# Security

This document lists what is in place and what is **not** covered. It does not
claim the site is free of vulnerabilities; review it before launch and after
each change.

## In place

| Area | Control |
|---|---|
| Surface | 95 pages pre-rendered as static HTML. Five small API routes: `form-token`, `enquiries`, `reservations`, `revalidate`, `health`. No database, no login, no admin area. |
| Headers | Content-Security-Policy (no third-party scripts except reCAPTCHA and GA when configured; `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`), HSTS on https, `nosniff`, `X-Frame-Options: DENY`, strict Referrer-Policy, Permissions-Policy, COOP. `X-Powered-By` removed. |
| XSS | All content renders through React (escaped). No `dangerouslySetInnerHTML` except the design's own CSS and JSON-LD, which is escaped (`<`, `>`, `&`, U+2028/9). Links pass `resolveHref`, which only allows http(s), mailto, tel, paths and fragments. Inline style strings filter `expression()` and `javascript:` URLs. |
| CSRF | Form endpoints accept only JSON from the same origin (checked against `Origin`/`Sec-Fetch-Site`); no cookies are used for auth. |
| Bots and spam | Signed form token (HMAC, minimum 3 s, maximum 6 h), honeypot field (silently accepted, never delivered), per-IP rate limit, link-spam heuristic, optional reCAPTCHA v3 (fails closed). |
| Input | zod validation on the server for every field (types, lengths, enums, email, phone, future date, group size); control and bidi characters stripped. Browser validation is a convenience only. |
| Secrets | Server-only env module (`server-only`), validated with zod; error messages name variables, never values. Only `NEXT_PUBLIC_*` reach the browser: site URL, GA ID, reCAPTCHA site key. |
| Outbound | Laravel and webhook calls have timeouts, idempotency keys and HMAC signatures; responses are validated before use. CMS content can't override event handlers. |
| Logging | Structured JSON logs; names, emails, phones and messages are redacted. |
| Privacy | Google Analytics loads only after the visitor accepts cookies. Maps load from Google only where the design embeds them. |
| Dependencies | `npm run audit:deps` in CI; Dependabot recommended. |

## Remaining risks and required protections

1. **Rate limiting is per instance.** Vercel runs many function instances, so
   the in-memory limit can be exceeded. Configure the Vercel Firewall rule in
   `docs/VERCEL.md`, or Laravel's own throttle when it receives the forms.
2. **CSP allows `'unsafe-inline'` scripts and styles.** Next.js's bootstrap
   scripts and the design's inline styles need it. A nonce-based CSP would
   remove script-src `'unsafe-inline'` but makes every page dynamic
   (no CDN caching); not worth it for a site with no user accounts.
3. **WhatsApp fallback.** With no webhook or Laravel configured, the visitor
   must press "send" in WhatsApp; requests can be abandoned. Configure
   `FORM_WEBHOOK_URL` before launch.
4. **Form token fallback secret.** Without `FORM_SIGNING_SECRET` the token is
   signed with a per-deployment value. Set a real secret in production.
5. **Third parties.** Google Maps iframes, reCAPTCHA and GA are outside our
   control; they are limited by the CSP.
6. **Legal text** is a draft and has not been reviewed (see README).
7. **The Laravel backend** (when built) must re-validate, rate-limit and
   authorise everything itself; this frontend is not a security boundary for it.
8. Run an external scan (e.g. Mozilla Observatory, securityheaders.com) and a
   dependency audit after every release.
