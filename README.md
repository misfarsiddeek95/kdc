# Kalpitiya Diving Center: website (Next.js, Vercel-ready)

The approved KDC design, built as a production Next.js 16 site that deploys to
Vercel with **no backend required**. Every page of the design (95 URLs) is
pre-rendered as static HTML, with the design's own CSS, fonts, SEO titles,
descriptions and JSON-LD.

```
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

Deploying: see **[docs/VERCEL.md](docs/VERCEL.md)** (about 10 minutes).

## How it works

```
design/*.dc.html ──(scripts/compile-design.mjs)──▶ src/dc/gen/*.tsx      page markup (JSX)
                                                 ▶ src/dc/gen/logic/*.js page content + behaviour
                                                 ▶ src/dc/gen/routes.json URLs, titles, descriptions, JSON-LD
src/app/[[...slug]]/page.tsx  renders any route: header + template + footer
```

- **The design is the source of truth.** To change copy, layout or a page, edit
  the matching file in `design/` and run `npm run design:compile` (it runs
  automatically before `dev` and `build`). Don't edit `src/dc/gen/` by hand.
- Production-only adjustments are explicit patches in
  `scripts/compile-design.mjs` (`PATCHES`): real dates and no invented
  availability in the booking calendar, real form submission, the mobile menu,
  and removal of internal review notes (`[DATE]`, `[TIME]`, `[DRAFT FOR KDC…]`).
- 10 pages are interactive (booking, course explorer, dive-site filters, FAQ,
  gallery, quote tabs, reviews, tours, home, footer cookie bar) and hydrate as
  client components; the rest ship almost no JavaScript.

## Forms (contact enquiry and booking request)

Submissions go to `/api/enquiries` and `/api/reservations`, which check
same-origin, a signed form token (bots that post in under 3 s fail), a
honeypot, a rate limit, optional reCAPTCHA v3, then validate with zod.
Delivery, in order of preference:

1. **Laravel API** if `LARAVEL_API_URL` + `LARAVEL_API_TOKEN` are set ([docs/LARAVEL.md](docs/LARAVEL.md)).
2. **Any webhook** if `FORM_WEBHOOK_URL` is set (Make, Zapier, n8n, Google Apps Script → email/Sheet), HMAC-signed.
3. Otherwise **WhatsApp**: the visitor gets a "Send on WhatsApp" button with
   their request pre-written to +94 77 663 6590. Nothing is lost, but the
   visitor must press send. Set up option 2 before launch if you want requests
   to arrive by email.

## Scripts

| Script | What it does |
|---|---|
| `npm run design:compile` | Regenerate `src/dc/gen` from `design/` |
| `npm run check` | compile + typecheck + lint + unit tests |
| `npm run test:e2e` | Playwright: every page, headers, forms, booking flow, mobile menu (run `npm run build` first) |
| `npm run audit:deps` | Production dependency audit |

## Before launch: content still to supply

The build is complete; these are content gaps carried over from the design:

- **Photos.** 129 photo/video placeholders (`[PHOTO: …]` boxes) across 21
  pages. Replace them in `design/` with real images (put files in
  `public/images/`).
- **Club badge** on the About page: `public/images/vernier-badge.svg` is a
  placeholder; drop in the real photo with the same name (or update the path).
- **Legal pages** (terms, booking and cancellation policy, privacy) are drafts:
  have them reviewed by a Sri Lankan lawyer. The internal "draft" notes are
  hidden on the live site but the wording has not been approved.
- **Business registration number**: shows "Available on request" until added.
- **Blog**: the single article at `/blog/four-generations-under-the-indian-ocean/`
  is still template text (kept `noindex`).
- **reCAPTCHA wording**: the contact form mentions reCAPTCHA. Set the two
  reCAPTCHA keys, or delete that sentence in `design/Contact.dc.html`.
- **Season banner** ("Now diving: Trincomalee…") is fixed text in
  `design/Nav.dc.html`; update it when the season changes.

## Docs

- [docs/VERCEL.md](docs/VERCEL.md): deployment, environment variables, domain, firewall
- [docs/SECURITY.md](docs/SECURITY.md): controls in place and remaining risks
- [docs/LARAVEL.md](docs/LARAVEL.md): the API the Laravel backend should expose (optional)
