# Offline payments (VietQR + COD): design

## Configuration (`wrangler.jsonc` vars)
Bank details are shown to every customer, so they are vars, not secrets.

| Var | Example | Notes |
|---|---|---|
| `CURRENCY`, `LOCALE` | `VND`, `vi-VN` | Locale only affects number formatting |
| `PAYMENT_METHODS` | `vietqr,cod` | First is the default |
| `BANK_BIN` | `970422` | 6-digit NAPAS bank code |
| `BANK_NAME` | `MB Bank` | Display only |
| `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME` | | Name in capitals without diacritics |
| `CONTENT_PREFIX` | `DF` | Transfer content is prefix + order code |
| `PAY_WITHIN_MINUTES` | `30` | Clamped to 5 to 120 |
| `COD_MAX` | `3000000` | Optional. 0 or unset means no cap. |

Phase 2 secret: `BANK_WEBHOOK_SECRET`.

## Money
Columns hold **minor units**. The exponent comes from the currency (`Intl.NumberFormat(...).resolvedOptions().maximumFractionDigits`): VND 0, USD 2.
Migration `0003_money_minor_units.sql` renames `price_cents`, `compare_at_cents`, `total_cents` to `price_minor`, `compare_at_minor`, `total_minor` (SQLite `RENAME COLUMN`). The change is mechanical and the typechecker finds every use.
Helpers `toMinor(string)` and `formatMoney(minor, cfg)` replace `parsePriceToCents` and `money`. The `×100` assumption is removed.
The QR amount is `total_minor` as an integer. This is only valid because VND has exponent 0, so the QR builder throws for any other currency.

## Schema (migration `0004_payments.sql`)
```sql
ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'cod';
ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid';
  -- unpaid | paid | expired | refunded   (phase 2 adds underpaid | overpaid review flags)
ALTER TABLE orders ADD COLUMN pay_by TEXT;          -- UTC, VietQR only
ALTER TABLE orders ADD COLUMN paid_at TEXT;
ALTER TABLE orders ADD COLUMN paid_minor INTEGER;
ALTER TABLE orders ADD COLUMN qr_svg TEXT NOT NULL DEFAULT '';  -- cached at order time

CREATE TABLE payment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  action TEXT NOT NULL,      -- paid | refunded | expired | reopened | note
  amount_minor INTEGER,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_orders_payment ON orders(payment_status, pay_by);
```
Order `status` (fulfilment) and `payment_status` stay separate.

## VietQR payload
`src/lib/vietqr.ts` builds a NAPAS 247 / EMVCo TLV string and appends a CRC16-CCITT checksum:

```
00 payload format (01)      01 initiation (12 = dynamic, with amount)
38 merchant account info:   00 GUI (A000000727)
                            01 beneficiary org: 00 BANK_BIN, 01 account number
                            02 service code (QRIBFTTA = to account)
53 currency (704)           54 amount (integer VND)
58 country (VN)             62 additional data: 08 purpose of transaction = transfer content
63 CRC16
```
This is from my reading of open-source implementations and must be **checked against the NAPAS specification and scanned in at least three banking apps** before launch. Unit-test the CRC and payload against known-good samples.

## QR rendering and CPU budget
A small zero-dependency QR encoder (pick at implementation; check licence and size) renders an **SVG string**. The Workers free plan has a small CPU limit per request, so:
- generate the SVG **once at checkout** and store it in `orders.qr_svg`; later page views only read it;
- measure CPU time during task 4. If it is too close to the limit, fall back to rendering in the browser from `qr_payload`, and keep a plain-text fallback with the fields for copying.

## Checkout
1. Validate phone, name, address, and that the chosen method is enabled (and COD under `COD_MAX`).
2. Call `expireDueOrders` (below).
3. Same atomic batch as today. VietQR orders also set `payment_method`, `pay_by = now + PAY_WITHIN_MINUTES`, `qr_svg`. The order code is `CONTENT_PREFIX + code` in the QR content.
4. Redirect to `/order/:code`.

## Pages
- `/order/:code` and `/track` show a payment panel by state: VietQR unpaid (QR, fields, pay-by time), paid, expired, COD (amount due).
- Progressive enhancement only: copy buttons and a countdown use a few lines of inline script; the page is fully usable without it.

## Expiry
`expireDueOrders(db)` finds `payment_method='vietqr' AND payment_status='unpaid' AND pay_by < now`. For each, one batch: set `status='cancelled'`, `payment_status='expired'`, restock items (reusing the existing cancel statement), insert a `payment_events` row. The `WHERE payment_status='unpaid'` guard in the update makes it safe to run twice (restock only if the update changed a row).
Triggered by: (a) a Cron Trigger every 5 minutes (check the current free-plan cron limits), (b) checkout, (c) loading an order page, (d) loading the admin order list.

## Admin
- Orders list: filter by payment status, search by code, show payment method and status.
- Order detail: "mark paid" (amount prefilled with total, note), "mark refunded", "reopen" for expired orders (re-reserves stock in one batch; the `CHECK (stock >= 0)` constraint rejects it if stock is gone), event history.
- Shipping an unpaid VietQR order asks for confirmation.
- All actions are POST, behind the admin session and the existing CSRF check.

## Phase 2 (optional): automatic confirmation
- `POST /webhooks/bank` authenticated with `BANK_WEBHOOK_SECRET` (constant-time compare; exact header or signature scheme depends on SePay or Casso, which must be read from their docs when building).
- `bank_transactions(id, provider, provider_txn_id UNIQUE, amount_minor, content, received_at, order_id NULL, outcome, raw)`. The unique key makes retries idempotent.
- Match the order code in `content`. Amount >= total and order not expired: mark paid (same code path as the admin). Anything else becomes a review item in the admin.
- Respond with whatever success body the provider requires, and always after the database write.

## Risks
| Risk | Mitigation |
|---|---|
| QR not accepted by some bank apps | Test several apps. Keep copyable fields as a fallback. |
| Customer edits the transfer content | Admin review list and search by amount. |
| Customer pays after expiry | Admin can reopen if stock remains, otherwise refund. |
| Fake COD orders holding stock | `COD_MAX`, required phone, admin cancel. |
| Worker CPU limit when generating the QR | Generate once and cache; measure. |
| Money refactor touches many files | Mechanical rename, typecheck, smoke tests before and after. |
