# Architecture

One Cloudflare Worker serves everything. There is no separate frontend build.

```
Browser ──► Cloudflare edge
              ├─ /styles.css, /images/*, /ui/*, /fonts/*   → Static Assets (Worker not invoked)
              └─ everything else                            → Worker (Hono, server-rendered JSX) ──► D1
```

## Layout

```
src/
  index.tsx          app setup: security headers, CSRF, route mounting, 404 and error pages
  routes/
    catalog.tsx      home, /shop, product page, robots.txt, sitemap.xml
    store.tsx        cart, checkout, order page, order tracking
    admin.tsx        login, orders, products, settings
  views/
    layout.tsx       storefront Layout and AdminLayout
    settings.tsx     admin settings form
    ui.tsx           Arch, ProductCard, Perks, badge rules
  lib/
    cart.ts          signed-cookie cart, resolves lines against D1
    auth.ts          admin password check and session cookie
    settings.ts      D1-backed shop settings, defaults, and validation
    site.ts          per-request layout data (categories, cart count, settings)
    format.ts        money, slugs, price parsing, badge helpers
    codes.ts         order code generator
  copy.ts            marketing copy and claims
  types.ts           shared types
migrations/          D1 schema (apply in order)
public/              static assets
```

## Key decisions

| Decision | Reason |
|---|---|
| Server-rendered JSX, no SPA | One deploy, no client bundle, good SEO, forms work without JavaScript. |
| Cart in a signed cookie | No storage cost or write limits. Prices are never trusted from the cookie. |
| Checkout is one D1 batch with `CHECK (stock >= 0)` | Batches are atomic, so an oversell rolls back the whole order. |
| Product art as static files | Avoids R2, which needs a payment method on file. Static requests don't use Worker quota. |
| Categories cached 60 s per isolate | Saves a D1 read on every page. |
| No payments yet | Orders are created as `new`; the owner contacts the customer. |

## Security

- Admin: constant-time password check, signed HttpOnly `SameSite=Strict` cookie scoped to `/admin`, 7 days.
- All form posts pass Hono's `csrf()` origin check.
- All SQL uses bound parameters. Sort order comes from a fixed allow-list.
- Checkout has a honeypot field. There is no login rate limiting (paid feature).
- Secrets (`ADMIN_PASSWORD`, `SESSION_SECRET`) are Wrangler secrets, or `.dev.vars` locally. `.dev.vars` is git-ignored.
