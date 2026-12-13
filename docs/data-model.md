# Data model

D1 (SQLite). Money is stored as integer cents. Timestamps are UTC `YYYY-MM-DD HH:MM:SS`.

## categories
| Column | Notes |
|---|---|
| `id`, `slug` (unique), `name` | `slug` is used in `/shop/:slug` |
| `icon` | filename in `public/ui/` |
| `tone` | tile colour: `teal`, `orange`, `olive`, `mustard`, `brown` |
| `blurb`, `sort` | banner subtitle and display order |

## products
| Column | Notes |
|---|---|
| `id`, `slug` (unique), `name`, `description` | |
| `price_cents` | current price. The cart and orders always use this. |
| `compare_at_cents` | optional original price. When higher than `price_cents` the product shows a sale badge. |
| `stock` | `CHECK (stock >= 0)` is what stops overselling |
| `image` | filename in `public/images/`; empty falls back to `placeholder.svg` |
| `category_id` | nullable FK to `categories` |
| `details` | one bullet per line |
| `active` | 0 hides the product from the store |
| `created_at` | products under 30 days old get a `new` badge |

## orders
`code` (unique, 10 chars, used in URLs), customer `name`, `email`, `phone`, `address`, `note`,
`total_cents`, `status` (`new`, `confirmed`, `shipped`, `cancelled`), `created_at`.

## order_items
`order_id`, `product_id`, plus a **copy** of `name` and `price_cents` at purchase time, and `qty` (> 0).
Copies keep old orders correct when a product is renamed, repriced or hidden.

## shop_settings
A key/value table for settings edited at `/admin/settings`: store identity, currency, support email,
catalog page size and badge thresholds, checkout fields, and storefront effects. Values are validated
before saving. Environment variables provide defaults until a setting is saved.

## Rules
- Placing an order inserts the order and items and decrements stock in one batch.
- Cancelling returns each item's stock once. A cancelled order cannot change status again.
- Badge priority (one shown): `sold out`, `sale`, `low stock` (5 or fewer), `new`.

## Migrations
| File | Adds |
|---|---|
| `0001_init.sql` | products, orders, order_items |
| `0002_categories_and_sale.sql` | categories, `category_id`, `compare_at_cents`, `details` |
| `0003_shop_settings.sql` | persistent admin-managed shop settings |

Never edit an applied migration. Add a new numbered file.
