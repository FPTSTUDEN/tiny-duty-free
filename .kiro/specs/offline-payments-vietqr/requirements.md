# Offline payments (VietQR + cash on delivery): requirements

## Decisions
| # | Decision |
|---|---|
| 1 | Storefront stays **English** for now. Vietnamese is a later task. |
| 2 | Prices are stored in **whole VND**. The currency's minor-unit exponent comes from config (VND = 0, USD = 2). |
| 3 | **Cash on delivery (COD)** is included, kept simple. |
| 4 | VietQR orders must be **paid within 30 minutes** (configurable, 15 to 30). Unpaid orders then expire and release stock. |
| 5 | **Automatic confirmation** via a bank-monitoring service (SePay or Casso) is an **optional phase 2**. Phase 1 confirms by hand in the admin. |

## Out of scope
Vietnamese translation, MoMo, ZaloPay, VNPAY-QR, card payments, e-invoices and tax features.

## User stories and acceptance criteria

### 1. Choose a payment method (shopper)
As a shopper, I want to choose how to pay, so that I can use my banking app or pay on delivery.

- Checkout SHALL offer the methods enabled in config (`vietqr`, `cod`), defaulting to the first.
- Phone number SHALL be required on every order.
- WHEN COD is enabled and the order total exceeds `COD_MAX` (if set) THEN COD SHALL NOT be offered.
- Prices, totals and the QR amount SHALL be whole VND with no decimals.

### 2. Pay by VietQR (shopper)
- WHEN a VietQR order is placed THEN the order page SHALL show a QR code, bank name, account name, account number, exact amount, transfer content and the pay-by time.
- The transfer content SHALL contain the order code, be short, and use ASCII only.
- The QR SHALL scan correctly in major Vietnamese banking apps and pre-fill amount and content.
- Each field SHALL be selectable, with a copy button where JavaScript is available, and the QR SHALL be downloadable.
- WHEN the shopper returns via `/track` and the order is unpaid and not expired THEN the same payment instructions SHALL show again.
- WHEN the order has expired THEN the page SHALL say so and not show a QR.

### 3. Pay on delivery (shopper)
- A COD order SHALL show the amount due and that it is paid on delivery. It has no QR and no expiry.

### 4. Stock and expiry
- Stock SHALL be reserved when the order is placed, as it is today.
- WHEN a VietQR order passes its pay-by time unpaid THEN the order SHALL become `cancelled` with payment status `expired` and its stock SHALL be returned exactly once.
- Expiry SHALL run on a schedule and also when checkout or an order page is loaded, so it does not depend on one mechanism.

### 5. Confirm payment (owner)
- The admin SHALL list orders filterable by payment status and searchable by order code.
- The owner SHALL be able to mark an order **paid** with the amount received and an optional note, mark it **refunded**, and reopen an **expired** order.
- WHEN reopening an expired order THEN the system SHALL try to reserve stock again and, IF stock is gone, SHALL refuse and tell the owner to refund the customer.
- WHEN the owner sets an unpaid VietQR order to `shipped` THEN the admin SHALL warn first.
- Every payment change SHALL be logged with time, action, amount and note.
- Only a logged-in admin SHALL be able to change payment status.

### 6. Currency (owner)
- Admin price fields SHALL accept whole numbers only for VND.
- The storefront SHALL display VND as `250.000 ₫` when the locale is `vi-VN`.
- Marketing copy that mentions amounts SHALL be editable in `src/copy.ts` and use VND.

## Optional phase 2: automatic confirmation
- WHEN the bank-monitoring service posts a transfer THEN the system SHALL verify the request is authentic, store the transaction once, match the order code in the transfer content, and mark the order paid IF the amount is at least the total.
- Underpayments, overpayments, late payments (after expiry) and unmatched transfers SHALL appear in an admin review list and SHALL NOT be marked paid automatically.
- Replayed or duplicate notifications SHALL have no effect.
