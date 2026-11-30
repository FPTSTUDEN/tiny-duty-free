# Product variants: requirements

> **Status: deferred.** For now each size or colour is sold as its own product (see `docs/admin-guide.md`).
> Revisit when several products need options. A lighter version (one option type, per-option stock) is also possible.

Source: `mockups/retro_70s_mrd_product_detail_page.svg` shows colour swatches and size pills on the product page.

## Assumptions (confirm before building)
1. A product has up to two option types: **colour** and **size**.
2. Each purchasable combination is a **variant** with its **own stock**.
3. Price is the same for all variants unless a variant sets its own override.
4. Products without variants keep working exactly as today.

## Open questions
- Is a per-variant price needed (for example the 500 ml mug costs more), or one price per product?
- Should a single variant of a product ever be hidden, or only sold out?
- Are colours free text with a swatch colour you pick, or a fixed palette?

## User stories and acceptance criteria

### 1. Choose options (shopper)
As a shopper, I want to pick a colour and size, so that I buy the exact item I want.

- WHEN a product has variants THEN the product page SHALL show a swatch for each colour and a pill for each size.
- WHEN an option combination has no stock THEN that option SHALL appear disabled and be marked sold out.
- WHEN the shopper selects options THEN the price, stock message and add-to-bag form SHALL reflect the chosen variant.
- IF the shopper submits without choosing every option THEN the system SHALL show an error and not add to the bag.
- The page SHALL work without JavaScript (options submitted as form fields).

### 2. Bag and checkout
- The bag SHALL show the chosen colour and size on each line, and keep the same product with different variants as separate lines.
- WHEN checkout runs THEN stock SHALL be decremented on the variant, atomically, and checkout SHALL fail cleanly if any variant sold out.
- Order items SHALL store a copy of the variant label and price at purchase time.

### 3. Catalog
- Product cards SHALL show "from $X" when variant prices differ.
- A product SHALL count as in stock when any variant has stock; badges SHALL follow the same rules as today using total stock.
- Filters (in stock, price) SHALL consider variants.

### 4. Admin
- The product form SHALL let the owner add, edit, reorder and disable variants (colour, swatch hex, size, stock, optional price).
- Cancelling an order SHALL return stock to the correct variants.
- Existing products SHALL be unaffected by the migration.

## Out of scope
More than two option types, per-variant images, bulk import.
