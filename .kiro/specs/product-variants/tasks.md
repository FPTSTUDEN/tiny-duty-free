# Product variants: tasks

**Deferred.** Do not start until the open questions in `requirements.md` are answered and variants are needed.

- [ ] 1. Schema
  - [ ] 1.1 Add `migrations/0003_variants.sql` (variants table, `order_items.variant_id`, `variant_label`)
  - [ ] 1.2 Add `Variant` type; extend `OrderItem`
  - [ ] 1.3 Seed variants for the tin travel mug (colours cream, orange, teal; sizes 250, 350, 500 ml)
- [ ] 2. Cart and checkout
  - [ ] 2.1 Support `"<productId>.<variantId>"` keys in `lib/cart.ts`
  - [ ] 2.2 `cartLines` returns variant and effective price
  - [ ] 2.3 `POST /cart/add` resolves colour and size to a variant; validates stock and active
  - [ ] 2.4 Checkout batch decrements variant stock and stores variant label on order items
  - [ ] 2.5 Cancel restocks variants
- [ ] 3. Product page
  - [ ] 3.1 Swatch and size radio components with disabled states (no JS)
  - [ ] 3.2 Error state when an option is missing
  - [ ] 3.3 Bag and order pages show the variant label
- [ ] 4. Catalog
  - [ ] 4.1 Aggregate stock and min/max price in listing and home queries
  - [ ] 4.2 "from $X" price on cards; badges use total stock
  - [ ] 4.3 Filters (in stock, price range) consider variants
- [ ] 5. Admin
  - [ ] 5.1 Variants editor on the product form, saved in one batch
  - [ ] 5.2 Hide product-level stock when variants exist
- [ ] 6. Verify
  - [ ] 6.1 Typecheck, migrate a database that already has orders, run the smoke flow
  - [ ] 6.2 Check oversell on a variant is rejected atomically
  - [ ] 6.3 Screenshots at desktop and 390 px widths against the mockup
  - [ ] 6.4 Update `docs/data-model.md`, `docs/routes.md`, `docs/admin-guide.md`
