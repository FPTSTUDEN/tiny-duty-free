# duty free (tiny store)

A small online store in a 1970s airport-lounge style, running entirely on free Cloudflare services.
The design lives in [`mockups/`](mockups).

- **Worker + Static Assets:** Hono with server-rendered JSX. Files in `public/` are served without invoking the Worker.
- **D1:** categories, products, orders, order items.
- **No payments yet:** checkout creates an order with status `new`, and you follow up with the customer.
- **No R2:** product art is plain files in `public/images/`.

## Screenshots

| Home | Shop | Product |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Shop](docs/screenshots/shop.png) | ![Product](docs/screenshots/product.png) |

| Home (mobile) | Shop (mobile) | Product (mobile) |
|---|---|---|
| ![Home on mobile](docs/screenshots/home-mobile.png) | ![Shop on mobile](docs/screenshots/shop-mobile.png) | ![Product on mobile](docs/screenshots/product-mobile.png) |

## Docs

- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Routes](docs/routes.md)
- [Admin guide](docs/admin-guide.md)
- Specs: [offline payments, VietQR and cash on delivery](.kiro/specs/offline-payments-vietqr/requirements.md) (planned)
- Specs: [product variants](.kiro/specs/product-variants/requirements.md) (deferred; sell sizes and colours as separate products for now)

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars   # then edit both values
npm run db:migrate:local
npm run db:seed:local            # sample categories and products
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

## Customising

| What | Where |
|---|---|
| Store name, currency, airport code, founding year | `vars` in `wrangler.jsonc`, or set once at `/admin/settings` — saved values override the vars |
| Marketing copy (hero, perks, tax and shipping claims) | `src/copy.ts`. These are claims about shipping, returns and tax from the mockups, so change them to match what you offer. |
| Colours | CSS variables at the top of `public/styles.css` |
| Categories (name, tile colour, icon, blurb) | `categories` table. Edit `seed.sql` or use `wrangler d1 execute`. There's no category admin yet. |
| Products | `/admin/products`: category, price, original price (shows a sale badge), stock, details bullets, image |

## Art and assets

| Folder | Contents |
|---|---|
| `public/images/` | Product illustrations (128×128 viewBox, transparent). The product's **Image filename** field points here. |
| `public/ui/` | Logo mark, hero illustration, category icons |
| `public/fonts/` | Caprasimo (OFL), a free stand-in for the Cooper Black used in the mockups |
| `public/favicon.svg` | Favicon |

The product art is extracted from the symbols in the mockup files. To add a product image, drop an SVG, PNG or JPG
into `public/images/`, deploy, then set the filename on the product. Cards draw a rainbow arch behind the art;
the arch colours cycle by product id (see `.arch-0` to `.arch-4` in the CSS).

## How it works

| Piece | Where |
|---|---|
| Shop | `/shop` and `/shop/:category`: search, price range, in-stock and on-sale filters, sort and pagination (set per page at `/admin/settings`, 12 by default), all as plain GET forms |
| Badges | `sold out`, `sale` (original price above price), `low stock` (threshold set at `/admin/settings`, 5 by default), `new` (window set at `/admin/settings`, 30 days by default). One per product, in that order. |
| Cart | Signed cookie holding `{productId: qty}`. Prices are always read from D1. The physical cart rests half-hidden at the right edge and opens on hover, focus, tap or drag. Product cards support drag/drop and an add button; `public/cart.js` updates the count and total without a page reload. The cart and drag-and-drop can be turned off at `/admin/settings`. |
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
- Static asset requests (CSS, fonts, SVGs) don't count toward Worker request limits.
- Categories are cached in memory for 60 seconds per isolate to save D1 reads.
- There's no login rate limiting. Use a long admin password.

## In the mockups but not built yet

Colour and size variants, reviews and ratings, wishlist hearts, newsletter sign-up, and the flash-sale countdown.
Each needs its own data model.
