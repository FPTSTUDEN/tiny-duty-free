# Routes

## Storefront
| Route | Purpose |
|---|---|
| `GET /` | Home: hero, categories, 3 newest products |
| `GET /shop`, `GET /shop/:category` | Listing. Query: `q`, `min`, `max` (dollars), `instock=1`, `sale=1`, `sort` (`new`, `price_asc`, `price_desc`, `name`), `page`. 12 per page. Unknown category returns 404. |
| `GET /products/:slug` | Product page with details, shipping tab and 3 suggestions |
| `GET /cart` | Bag |
| `POST /cart/add` | Fields `id`, `qty`. Adds to the signed cart cookie, capped at available stock. With `Accept: application/json`, returns `{name, count, totalCents}` for the physical cart. |
| `POST /cart/set` | Fields `id`, `qty`. Quantity 0 removes the line. |
| `GET /checkout`, `POST /checkout` | Customer details form. Success redirects to `/order/:code`; a sold-out item redirects to `/cart?error=stock`. |
| `GET /order/:code` | Order confirmation and status |
| `GET /track?code=&email=` | Looks up an order and redirects to its page |
| `GET /robots.txt`, `GET /sitemap.xml` | SEO |

## Admin (cookie login required except `/admin/login`)
| Route | Purpose |
|---|---|
| `GET/POST /admin/login`, `POST /admin/logout` | Session |
| `GET /admin` | Orders, optional `?status=` filter (latest 200) |
| `GET /admin/orders/:id`, `POST /admin/orders/:id/status` | Order detail and status change |
| `GET /admin/products` | Product list |
| `GET /admin/products/new`, `POST /admin/products` | Create |
| `GET /admin/products/:id`, `POST /admin/products/:id` | Edit |
| `GET /admin/settings`, `POST /admin/settings` | Store profile, catalog, checkout, and storefront-effect settings. Saved in D1. |

## Static (not handled by the Worker)
`/styles.css`, `/cart.js`, `/favicon.svg`, `/images/*` (product art), `/ui/*` (logo, hero, category icons), `/fonts/*`.
