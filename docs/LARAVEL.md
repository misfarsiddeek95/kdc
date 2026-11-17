# Laravel API contract (optional)

The site runs without a backend. When the Laravel API exists, set
`LARAVEL_API_URL` and `LARAVEL_API_TOKEN` (a Sanctum token with only these
abilities) and the site will use it. Laravel stays the authority: it must
validate, throttle and authorise every request itself.

All requests: `Authorization: Bearer <token>`, `Accept: application/json`,
JSON bodies in snake_case, responses wrapped in `{ "data": … }`.

## Forms

`POST /api/v1/enquiries` (header `Idempotency-Key`)

```json
{ "name": "Ann", "email": "ann@example.com", "phone": "+44…", "topic": "Ask for a price or quote",
  "centre": "Kalpitiya (Nov – 10 Apr)", "message": "Two divers…", "source": "website" }
```

`POST /api/v1/reservations` (header `Idempotency-Key`)

```json
{ "activity": "fun", "centre": "trinco", "divers": 2, "date": "2027-03-20", "slot": "am",
  "med": "no", "pay": "deposit",
  "f": { "first": "Ann", "last": "Lee", "email": "…", "phone": "…", "country": "…", "hotel": "…",
         "pickup": "hotel|cmb|other|none", "flight": "", "arrive": "", "back": "", "level": "…",
         "cert": "", "logged": "", "last_dive": "", "wetsuit": "M", "bcd": "M", "fins": "", "gear": "…",
         "notes": "", "terms": true, "updates": false },
  "others": [{ "name": "Tom", "level": "PADI Open Water Diver" }], "source": "website" }
```

Responses: `201 { "data": { "reference": "KDC-270320-0001" } }`;
`422 { "message": "…", "errors": { "field": ["…"] } }`; `429` when throttled.

## Content overrides (`CMS_CONTENT=on`)

`GET /api/v1/content/{template}[/{variant}]` returns `{ "data": { … } }` with
the same keys the template's logic returns (see `src/dc/gen/logic/<Template>.js`,
`renderVals()`). Any key you return replaces the bundled value; omit keys to
keep the design's content. `404` means "use the bundled content".

Templates are kebab-case (`activity`, `padi-course`, `programme`, `location`,
`terms`, `main`…); variants are the page prop (`kayak`, `deep`, `fun`,
`trincomalee`, `booking`…). Interactive templates (booking, explorers, FAQ,
gallery, reviews, tours, home, quote) are not overridable yet.

## Instant refresh

Pages refresh hourly. To refresh now, Laravel calls:

```
POST https://<site>/api/revalidate/
X-KDC-Timestamp: <unix seconds>
X-KDC-Signature: sha256=<hex HMAC-SHA256(REVALIDATE_SECRET, "<timestamp>.<raw body>")>

{ "template": "activity", "variant": "kayak" }   or   { "tags": ["cms"] }   or   { "all": true }
```

## Form webhook (no Laravel)

With `FORM_WEBHOOK_URL`, each submission is POSTed as
`{ "type": "enquiry|reservation", "reference": "…", "submittedAt": "…", "data": { … } }`,
signed like the revalidation webhook with `FORM_WEBHOOK_SECRET`.
