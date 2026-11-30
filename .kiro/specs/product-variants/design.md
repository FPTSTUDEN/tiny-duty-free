# Product variants: design

## Data (migration `0003_variants.sql`)

```sql
CREATE TABLE variants (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id  INTEGER NOT NULL REFERENCES products(id),
  colour      TEXT NOT NULL DEFAULT '',     -- e.g. 'cream'
  colour_hex  TEXT NOT NULL DEFAULT '',     -- swatch, e.g. '#F3E3B8'
  size        TEXT NOT NULL DEFAULT '',     -- e.g. '350 ml'
  price_cents INTEGER CHECK (price_cents IS NULL OR price_cents >= 0),  -- NULL = use product price
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  active      INTEGER NOT NULL DEFAULT 1,
  sort        INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, colour, size)
);
CREATE INDEX idx_variants_product ON variants(product_id, active);

ALTER TABLE order_items ADD COLUMN variant_id INTEGER;
ALTER TABLE order_items ADD COLUMN variant_label TEXT NOT NULL DEFAULT '';
```

**Stock rule:** a product with at least one variant sells from variant stock. `products.stock` is ignored for it and the admin hides that field. A product with no variants behaves as before. This keeps old data and code paths valid.

## Cart
Cart cookie keys are `"<productId>"` today. They become `"<productId>"` for products without variants and `"<productId>.<variantId>"` for variant lines.
`readCart` validates both shapes and drops anything else. Existing cookies stay valid because the plain form is unchanged.
`cartLines` loads the variants in the cart and returns `{ product, variant | null, qty }` with price `variant.price_cents ?? product.price_cents` and qty capped at the variant's stock.

## Checkout
Same single batch as today. Stock decrement targets `variants` for variant lines and `products` otherwise; both have `CHECK (stock >= 0)` so an oversell still rolls back everything. `order_items` receives `variant_id` and `variant_label` (for example `cream / 350 ml`).

Cancel: restock `variants` by `order_items.variant_id` in the same batch as the status update; keep the existing product restock for lines without a variant.

## Product page
No JavaScript required:
- Colour swatches are radio inputs (`name="colour"`) styled as circles, sizes are radio pills (`name="size"`).
- The form posts `id`, `colour`, `size`, `qty`. The server resolves the variant and returns the bag, or re-renders the page with an error.
- Sold-out options are `disabled`. If every combination of a colour is out, the swatch is disabled.
- Optional enhancement later: a small inline script to update price and stock text on selection.

## Catalog
- Listing queries join a per-product aggregate: `SUM(stock)` and `MIN(price)` over active variants, falling back to the product columns when there are none.
- Card price shows "from $X" when min and max differ.
- `badgeFor` uses effective total stock.

## Admin
Variants editor on the product edit page: a table of rows (colour, hex, size, price, stock, active) with add and remove, saved with the product form in one batch. Validate: hex format, unique combination, stock >= 0.

## Risks
| Risk | Mitigation |
|---|---|
| Cookie size with many variant lines | The existing cap of 50 lines applies. |
| Product edited while a bag holds a variant that was deleted | `cartLines` drops missing or inactive variants. |
| Deleting variants breaks old orders | Variants are deactivated, never deleted. Orders keep their label copy. |
