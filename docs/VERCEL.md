# Deploying to Vercel

## 1. Put the code in Git

```
git init && git add . && git commit -m "KDC website"
git remote add origin git@github.com:<you>/kdc-web.git && git push -u origin main
```

## 2. Import the project

1. vercel.com → **Add New… → Project** → import the repository.
2. Framework preset: **Next.js** (auto-detected). Leave build settings as they
   are: `npm run build` already compiles the design first.
3. Node.js version: 22.x (Project Settings → General).
4. Add environment variables (below), then **Deploy**.

Functions run in `bom1` (Mumbai), closest to Sri Lanka (`vercel.json`). Pages
themselves are static and served from Vercel's global CDN.

## 3. Environment variables

None are required for the site to work. Recommended for production:

| Variable | Scope | Why |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Production | `https://kalpitiyadivingcenter.com`: canonical URLs, sitemap, OG images. Without it the `*.vercel.app` domain is used. |
| `FORM_SIGNING_SECRET` | All | `openssl rand -hex 32`. Signs the anti-bot form token. (Falls back to a per-deployment value.) |
| `FORM_WEBHOOK_URL`, `FORM_WEBHOOK_SECRET` | Production | Deliver enquiries/bookings by email or to a sheet via Make/Zapier/n8n. Without them, visitors are handed to WhatsApp. |
| `NEXT_PUBLIC_GA_ID` | Production | Google Analytics 4 (`G-…`). The cookie bar only appears when this is set; GA loads only after "Accept". |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` | Production | reCAPTCHA v3 on both forms (fails closed when set). |
| `LARAVEL_API_URL`, `LARAVEL_API_TOKEN` | Production | When the Laravel backend exists: forms go there instead. |
| `CMS_CONTENT=on`, `REVALIDATE_SECRET` | Production | Let Laravel override page content and refresh pages instantly via `/api/revalidate`. |

Never put a secret in a `NEXT_PUBLIC_` variable: those are visible in the browser.

## 4. Domain

Project → Settings → **Domains** → add `kalpitiyadivingcenter.com` and
`www.kalpitiyadivingcenter.com` (redirect www → apex), then set the DNS records
Vercel shows at your registrar. HTTPS certificates are automatic.

Then redeploy so `NEXT_PUBLIC_SITE_URL` is baked into the build.

## 5. After the first deploy

- Check `/sitemap.xml`, `/robots.txt`, `/llms.txt` and share a page on WhatsApp
  to see the social preview image (`/og/?p=/…`).
- Submit the sitemap in Google Search Console.
- Preview deployments are automatically `Disallow: /` in robots.txt.

## 6. Firewall and bot protection (recommended)

The form rate limit in the code is per serverless instance, so it is only a
first line. In Vercel → **Firewall**:

- Add a **rate-limit rule**: path starts with `/api/enquiries` or
  `/api/reservations`, 10 requests per 10 minutes per IP → deny (429).
- Turn on **Bot Protection** (managed ruleset) and, if the plan allows, enable
  **BotID** for the two form endpoints.
- Turn on **Attack Challenge Mode** temporarily if you see a spam wave.

## Running it elsewhere

`BUILD_STANDALONE=1 npm run build` produces `.next/standalone` for a Node or
Docker host. Set `TRUST_PROXY` (`proxy` or `cloudflare`) to match your proxy.
