# Tiny Store

A small online store that runs entirely on free Cloudflare services.

- **Worker + Static Assets:** Hono with server-rendered JSX. Files in `public/` are served without invoking the Worker.
- **D1:** products, orders, order items.
- **No payments yet:** checkout creates an order with status `new`, and you follow up with the customer.
- **No R2:** product images are files in `public/images/`.

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars   # then edit both values
npm run db:migrate:local
npm run db:seed:local            # optional sample products
npm run dev                      # http://localhost:8787
```

- Store: `/`
- Admin: `/admin` (password from `ADMIN_PASSWORD`)

## Deploy

```bash
npx wrangler login
npx wrangler d1 create tiny-store      # copy database_id into wrangler.jsonc
npm run db:migrate:remote
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET # long random string
npm run deploy
```

Change `STORE_NAME` and `CURRENCY` under `vars` in `wrangler.jsonc`.

## Adding product images

Copy the file into `public/images/`, deploy, then set the filename on the product in the admin
(Products → edit → Image filename).

## How it works

| Piece | Where |
|---|---|
| Cart | Signed cookie holding `{productId: qty}`. Prices are always read from D1. |
| Checkout | One atomic D1 batch inserts the order and items and decrements stock. `CHECK (stock >= 0)` rolls the whole batch back if something sold out. |
| Cancel order | Admin sets status to `cancelled`, which returns stock once. Cancelled orders are locked. |
| Order pages | `/order/:code` uses an unguessable 10-character code. `/track` looks it up by code plus email. |
| Admin auth | Password compared in constant time, then a signed, HttpOnly, SameSite=Strict cookie (7 days). |
| CSRF | Hono `csrf()` middleware rejects cross-origin form posts. |
| Spam | Honeypot field on checkout. Turnstile (free) can be added if needed. |

## Free-tier notes

Limits change, so check the current [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/). Known constraints that shaped the design:

- Workers free plan has a small per-request CPU budget, so there's no image processing in the Worker.
- Static asset requests don't count toward Worker request limits.
- There's no login rate limiting. Use a long admin password.

## Ideas for later

Stripe Checkout + webhook, order emails (Resend), discount codes, product categories, Turnstile on checkout.
