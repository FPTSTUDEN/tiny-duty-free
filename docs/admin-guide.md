# Admin guide

Log in at `/admin` with the `ADMIN_PASSWORD` secret. Sessions last 7 days. There is no login rate limiting, so use a long password.

## Orders
- Each new order appears with status `new`. Customers pay offline for now, so contact them by the email or phone on the order.
- Move an order through `new`, `confirmed`, `shipped`.
- `cancelled` returns the items to stock and locks the order. Use it only when you mean it.

## Products
Open **Products → New product** (or click a product to edit).

| Field | Notes |
|---|---|
| Name, Slug | Slug is the URL part. Leave it empty to generate one from the name. |
| Category | Controls the nav, tiles and filters. |
| Description | Shown under the price. |
| Details | One bullet per line, shown in the Details tab. |
| Price | Current price, like `12` or `12.50`. |
| Original price | Optional. Must be higher than Price. Shows a sale badge and a struck-through price. |
| Stock | Whole number. 0 shows "sold out". 5 or fewer shows "low stock". |
| Image filename | A file already in `public/images/`. |
| Visible in store | Untick to hide without deleting. |

## Adding a product image
1. Put the file in `public/images/` (SVG, PNG or JPG; square works best, about 128 px viewBox for SVG).
2. Commit and deploy.
3. Enter the filename in the product's **Image filename** field.

## Sizes and colours
The store has no variants yet. Sell each option as its own product, with the option in the name:
`tin travel mug 350 ml`, `tin travel mug 500 ml`. Give each its own stock and put them in the same category.
Each one shows up under "pairs well with" on the others when they're the newest items in the category.

## Settings
Open **Settings** at `/admin/settings`. You can set the store profile, catalog page size and badge thresholds, checkout fields, and storefront effects (physical cart, drag-and-drop, animations, hover, arches). Settings are saved in D1 and apply to the storefront after saving.

## Categories
There is no category screen yet. Edit `seed.sql` for a fresh database, or run:
```bash
npx wrangler d1 execute DB --remote --command "INSERT INTO categories (slug, name, icon, tone, blurb, sort) VALUES ('stationery','stationery','cat-souvenirs.svg','teal','pens and paper',6)"
```
Category changes show on the storefront within about a minute (cache).

## Routine tasks
| Task | How |
|---|---|
| Change shipping or tax wording | `src/copy.ts`, then deploy |
| Change store name, currency, airport code, founding year | `vars` in `wrangler.jsonc`, or set once at `/admin/settings` — saved values override the vars |
| Back up orders | `npx wrangler d1 export tiny-store --remote --output backup.sql` |
