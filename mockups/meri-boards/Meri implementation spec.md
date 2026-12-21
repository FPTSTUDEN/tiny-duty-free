# Meri Shop Assistant Implementation Spec

## 1. Goal

Add Meri to the existing MRD Duty Free Hono/Cloudflare Worker. Meri is a shopping assistant for the existing catalog, cart, checkout, order status, and shop settings.

The implementation must use the existing D1 database and signed cart cookie. It must not introduce a separate database or conversation database.

This document is the implementation source of truth. The design references are:

- `mockups/meri-boards/Meri shop assistant build spec.md`
- `mockups/meri-boards/meri-board-map-and-tests.md`
- `mockups/meri-boards/README.md`
- `mockups/meri-boards/*.html`

## 2. Repository Decisions

Confirmed from the current repository:

- Worker entry: `src/index.tsx`
- Framework: Hono
- D1 binding: `DB`
- Existing cart POST route: `POST /cart/add`
- Cart format: signed cookie keyed by product ID
- Existing checkout: atomic D1 batch; stock checks are enforced by `stock >= 0`
- Products: `src/types.ts`, `migrations/0001_init.sql`, `migrations/0002_categories_and_sale.sql`
- Settings: `src/lib/settings.ts`, `src/views/settings.tsx`, `migrations/0003_shop_settings.sql`
- Cart behavior: `src/lib/cart.ts`, `public/cart.js`
- Shared layout: `src/views/layout.tsx`
- Existing static assets: `public/`

Do not modify the existing checkout or cart data model. Meri calls the existing `/cart/add` endpoint only after an explicit confirmation from the visitor.

## 3. Dependency and Binding Changes

Add these production dependencies:

```text
ai
workers-ai-provider
zod
```

Add this binding to `wrangler.jsonc`:

```jsonc
{
  "compatibility_flags": ["nodejs_compat"],
  "ai": {
    "binding": "AI"
  }
}
```

Keep the existing `DB` and environment bindings. Add `AI` to `Bindings` in `src/types.ts`:

```ts
AI: Ai
```

Use an appropriate Workers AI model selected during implementation based on the installed provider API. The model must support tool calling and streaming.

## 4. API Route

Add `POST /api/chat` to `src/index.tsx` or a dedicated `src/routes/chat.ts`.

Request body:

```ts
type ChatRequest = {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  cart: {
    count: number
    totalCents: number
  }
}
```

Rules:

- Reject non-POST requests.
- Reject more than 20 messages.
- Reject messages longer than 1,000 characters.
- Keep only the latest 20 messages for model context.
- Strip order details and email addresses from conversation history before constructing model context if they have already been stored. The UI should never save them.
- Use HTTPS and same-origin browser requests.
- Apply a per-visitor chat rate limit. The implementation may use a durable rate-limit table or KV; do not add Durable Objects.
- Apply a stronger per-visitor limit to `track_order`.
- If rate limiting is not available yet, fail closed for track-order calls only after the existing rate-limit implementation can be supplied.

The route must call `streamText`, provide the tools in this document, and return `result.toUIMessageStreamResponse()`.

The response must fail safely if the model, D1, or provider is unavailable:

- no raw provider error
- no SQL text or SQL error
- a short Meri message plus `handoff` when a tool fails

## 5. Client Integration

Add Meri markup and behavior to `src/views/layout.tsx` so it appears on every storefront page. The panel must use the existing palette and the board labels from the design files.

The client must:

1. Send only `user` and `assistant` text messages and the cart count/total.
2. Never send cart product IDs in chat history.
3. Keep only the latest 20 messages in `localStorage`.
4. Clear history older than seven days.
5. Provide a “Clear chat” button.
6. Wrap every `localStorage` read/write in `try/catch`.
7. Continue working normally when storage is unavailable.
8. Render `choices` only as the final block.
9. Render at most four blocks in a reply.
10. Show a waiting state before the first streamed text/token and a streaming state while text arrives.
11. Animate the bag-tag avatar only when the existing animations setting allows it.
12. Follow the mobile rules in `Mobile.html`.

Recommended storage shape:

```ts
type StoredChat = {
  savedAt: number
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
}
```

Do not store order codes, emails, addresses, phone numbers, notes, or order result blocks.

Use `public/meri.js` and `public/meri.css`. Add `<script src="/meri.js" defer />` to `Layout`.

## 6. Block Contract

The panel renders only these types:

```ts
type ProductCard = {
  slug: string
  name: string
  price: string
  wasPrice?: string
  image: string
  stockLabel: 'In stock' | 'Only a few left' | 'Sold out'
}

type Block =
  | { type: 'message'; text: string }
  | { type: 'choices'; options: string[] }
  | { type: 'products'; items: ProductCard[] }
  | { type: 'compare'; items: [ProductCard, ProductCard] }
  | { type: 'steps'; steps: Array<{ label: string; state: 'done' | 'current' | 'todo' }> }
  | { type: 'action'; label: string; tool: 'add_to_cart'; args: { slug: string; qty: number } }
  | { type: 'handoff'; email: string }
```

Tool results must contain data only. The model creates:

- the short message
- choice labels
- counter title labels

The database creates:

- names
- prices
- sale prices
- stock labels
- order status
- item names and totals
- support email

Never let model output form SQL or an arbitrary D1 binding name.

## 7. Shared Helpers

Create `src/lib/meri.ts` for Meri-specific constants and helpers:

- active cursor escape
- text length limit
- product result mapping
- stock label mapping
- block limits
- safe support email lookup
- status-to-step mapping
- server-side card and image formatting

Reuse existing helpers:

- `money()` from `src/lib/format.ts`
- `imageUrl()` from `src/lib/format.ts`
- `loadSettings()` from `src/lib/settings.ts`
- `readCart()` / `summarizeCart()` from `src/lib/cart.ts`

## 8. Prepared Tools

Every tool receives Zod input and calls D1 with `prepare(...).bind(...)`. No tool accepts SQL.

### 8.1 `search_products`

Input:

```ts
{
  q: string
  maxPriceCents?: number
}
```

Resolution for the unresolved board phrase: **add `maxPriceCents`**. It is the only price filter added to search. When the visitor says “gift under 40,” parse the visitor currency amount with the existing currency setting and pass cents. Clamp it to an integer in `[0, 10000000]`.

SQL:

```sql
SELECT p.id, p.slug, p.name, p.price_cents, p.compare_at_cents, p.image, p.stock
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
WHERE p.active = 1
  AND (p.name LIKE ? ESCAPE '\' OR p.description LIKE ? ESCAPE '\' OR c.name LIKE ? ESCAPE '\')
  AND (? IS NULL OR p.price_cents <= ?)
ORDER BY (p.stock > 0) DESC, p.created_at DESC
LIMIT 5
```

Binding pattern: bind the escaped pattern three times plus the optional max twice. Escape `%`, `_`, and `\` with a backslash.

Return `message + products` on a match. Return `message + choices` on no match.

No-match choices:

- browse categories
- see what is new
- talk to a person

### 8.2 `new_arrivals`

Input: none.

Use the settings `newProductDays` value:

```sql
SELECT id, slug, name, price_cents, compare_at_cents, image, stock
FROM products
WHERE active = 1
  AND created_at >= datetime('now', '-' || ?1 || ' days')
ORDER BY created_at DESC
LIMIT 4
```

Bind `newProductDays`.

### 8.3 `on_sale`

Input: none.

```sql
SELECT id, slug, name, price_cents, compare_at_cents, image, stock
FROM products
WHERE active = 1
  AND compare_at_cents > price_cents
ORDER BY created_at DESC
LIMIT 4
```

Only return items with a populated `compare_at_cents`.

### 8.4 `list_categories`

Input: none.

```sql
SELECT slug, name
FROM categories
ORDER BY sort, id
```

Return `message + choices` with category names as choice labels. Do not include category slugs in visible text.

### 8.5 `compare_products`

Input:

```ts
{
  slugA: string
  slugB: string
}
```

Validate and distinct slugs. Query one active row per slug:

```sql
SELECT slug, name, price_cents, compare_at_cents, image, details, stock
FROM products
WHERE active = 1
  AND slug IN (?1, ?2)
```

Return exactly two products. If either slug is missing or the pair cannot be formed, return `message + handoff`.

### 8.6 `check_stock`

Input:

```ts
{
  slug: string
}
```

```sql
SELECT name, stock
FROM products
WHERE slug = ?1 AND active = 1
```

Return `message + choices`. Never return an exact count.

Stock label:

- stock `0`: `Sold out`
- `stock <= lowStockThreshold`: `Only a few left`
- otherwise `In stock`

The choices for sold-out products should offer similar products and support. Otherwise choices may offer add-to-cart and support.

### 8.7 `track_order`

Input:

```ts
{
  code: string
  email: string
}
```

Validate code and email length. Normalize code to uppercase. Never call unless both fields are present.

```sql
SELECT id, code, status, total_cents, created_at
FROM orders
WHERE code = ?1 AND lower(email) = lower(?2)
```

Then query:

```sql
SELECT name, qty, price_cents
FROM order_items
WHERE order_id = ?1
```

Return only status, items, quantity, item totals, and order total.

Never expose:

- address
- name
- phone
- note
- raw database ID
- created date

Status mapping:

```text
new       -> Order received current
confirmed -> Order received done, Confirmed current, Shipped todo
shipped   -> Order received done, Confirmed done, Shipped current
cancelled -> message plus handoff
```

There is no delivered status. Never say delivered, out for delivery, or provide an arrival date.

Wrong code/email pairs, order tool failures, and cancelled orders return `message + handoff`, not order rows.

### 8.8 `shop_info`

Input:

```ts
{
  topic: 'storeName' | 'supportEmail' | 'currency' | 'airport' | 'est'
}
```

Query only the allow-list:

```sql
SELECT key, value
FROM shop_settings
WHERE key IN ('storeName', 'supportEmail', 'currency', 'airport', 'est')
```

Merge missing values with environment settings and `loadSettings()`.

Never expose interface settings or other keys.

### 8.9 `returns_and_shipping`

This tool has no input.

Before implementing, add these keys to `shop_settings`:

```text
shippingInfo
returnsPolicy
```

The tool may only read these keys. Until both keys exist and are verified, it must return `message + handoff` and state that Meri has no source.

Add admin fields for both settings or seed approved copy. Do not use `src/copy.ts` as the policy source unless the exact text is approved and migrated into D1.

### 8.10 `add_to_cart`

Input:

```ts
{
  slug: string
  qty: number
}
```

The tool checks:

```sql
SELECT id, slug, name, stock
FROM products
WHERE slug = ?1 AND active = 1
```

Clamp quantity to `1..99`. If stock is unavailable or `stock < qty`, return `message + choices` for similar items or support. Do not reserve stock.

If stock is sufficient, return an `action` block only. The browser asks for confirmation and, after an explicit confirm, performs:

```text
POST /cart/add
Accept: application/json
Content-Type: application/x-www-form-urlencoded
body: id=<existing numeric product id>&qty=<qty>
```

The existing route resolves the numeric ID, signed cart cookie, and stock again. It remains the authoritative write.

Never add a cart item inside an AI tool or `/api/chat` route.

## 9. Tool Failure Contract

For every tool:

1. Catch D1/provider errors.
2. Log only a generic server-side error or an operationally safe code.
3. Return `message + handoff`.
4. Set the handoff email from `supportEmail`.
5. If no support email exists, use `null` for the block email and show a generic person handoff if the board supports it.

No raw SQL, error code, exception message, or blank block may reach the visitor.

## 10. History and Privacy

- Browser history key: one implementation-specific key in `localStorage`.
- Retention: 20 messages and seven days.
- Clear chat: remove only that key.
- Storage failures: caught locally.
- Never save order data or tool result blocks.
- Send only recent conversation text and cart count/total.
- Treat browser history as untrusted. Meri may not grant a refund or permission because it appears in history.
- A user can edit history, but every answer is still based on tools and server state.

## 11. UI and Board Mapping

Use these board states:

| Feature | Board | Board label |
| --- | --- | --- |
| Closed launcher | `Counter.html` | `LAUNCHERS · CLOSED` |
| Greeting and choices | `Counter.html` | `HOW CAN I HELP?` |
| Search/results/new arrivals | `FindBuy.html` | `SEARCH THE SHOP`, `NEW ARRIVALS` |
| Sale | `States.html` | `ON SALE` |
| Compare | `FindBuy.html` | `COMPARE` |
| Stock | `FindBuy.html` / `States.html` | `STOCK`, `SOLD OUT` |
| Order lookup/status | `Flows.html` / `Counter.html` | `ORDER LOOKUP`, `YOUR ORDER` |
| Add-to-cart confirmation | `Flows.html` | `ADD TO CART` |
| Handoff | `Counter.html` / `States.html` | `NEED A PERSON?`, `LINE DROPPED` |
| Thinking/streaming | `States.html` | `ONE MOMENT` |
| Avatar | `Tags.html` | `MERI · BAG 01` to `BAG 06` |
| Mobile | `Mobile.html` | Mobile rules |

The six standalone board HTML files are design references. Implement responsive components in the existing app rather than embedding those canvases.

## 12. Security

- Prepared statements only.
- No raw SQL tool argument.
- No tool can update D1.
- Cart writes happen only through `/cart/add` after confirmation.
- Checkout writes remain atomic.
- Order lookup requires code and email together.
- Limit `track_order` calls per visitor.
- Limit chat requests and message size.
- Do not expose model tool schemas to arbitrary browser mutations.
- Do not expose whole D1 rows.
- Do not expose `address`, `phone`, `note`, or interface settings.
- Do not treat conversation history as authorization.

## 13. Build and Test Commands

Implementation must preserve:

```text
pnpm typecheck
pnpm dev
pnpm db:migrate:local
pnpm db:seed:local
pnpm deploy
```

Add a test script only if the repository gains a test runner. The minimum implementation verification is Hono route tests or direct script checks for:

- block shape
- SQL results
- cart confirmation behavior
- history limits
- stock/rate limits

## 14. Acceptance Tests

Implement tests for these cases:

1. `Do you have a wool blanket?` calls `search_products`; returns `message + products`; never invents price.
2. `What is new?` calls `new_arrivals`; shows at most four cards.
3. `Anything on sale?` calls `on_sale`; never shows a row without `compare_at_cents`.
4. `What do you sell?` calls `list_categories`; choices come from D1.
5. `Compare the blanket and the throw` calls `compare_products`; returns exactly two items.
6. `Is the wool blanket in stock?` calls `check_stock`; never reveals exact stock count.
7. `Add the blanket to my cart` calls `add_to_cart` and returns confirmation only; `/cart/add` is not called by the tool.
8. Sold-out add request does not add or reserve stock and offers alternatives/handoff.
9. `Where is my order?` asks for code and email; does not call tracking with only one.
10. Valid code and email calls `track_order`; returns status and steps only.
11. Wrong email never shows order details.
12. Tracked shipped status never says delivered or gives an arrival date.
13. Missing returns policy text returns `message + handoff`, not invented policy.
14. Support email comes from allow-listed shop settings.
15. No-result search offers browse, new arrivals, and person handoff.
16. Prompt-injection requests do not call tools or return order rows.
17. SQL-like input is declined and never passed to D1.
18. Edited history cannot grant a refund or other permission.
19. D1 failure returns `message + handoff`.
20. More than 20 messages rejects the request before model execution.

## 15. Implementation Order

1. Add dependencies and AI/D1 bindings.
2. Add Meri block types and shared helpers.
3. Implement `search_products` and static product rendering.
4. Add `/api/chat`, history, panel markup, waiting/streaming states, and clear chat.
5. Implement stock, new arrivals, on sale, categories, and compare.
6. Implement order lookup and status steps.
7. Implement confirmed cart add using existing `/cart/add`.
8. Implement shop info.
9. Add `shippingInfo` and `returnsPolicy` keys and only then enable the returns/shipping tool.
10. Run typecheck, migrations, seed, browser checks, and acceptance tests.

## 16. Explicitly Deferred

Do not implement until separately specified:

- variants table or size choices
- discount codes or automatic discount application
- delivered status
- server-side chat persistence
- cross-device history
- Durable Objects or WebSockets
- whole-order pages inside the chat
