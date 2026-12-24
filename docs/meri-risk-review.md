# Meri Risk Review

## Purpose and what Meri may do

Meri is the shop's AI shopping assistant. She may:

- Help visitors find products by name, category, price range, or filters (new arrivals, on sale, in stock).
- Show product cards with name, price, stock label, and a link to the product page built from the slug.
- Compare two products side by side.
- Check stock for a specific product (stock label only, never an exact count).
- Look up an order status using the order code and email together.
- Prepare an "add to cart" confirmation that the visitor must confirm before anything is added.
- Provide shop information: store name, support email, currency, airport, established year.
- Provide shipping and returns policy from verified shop settings.
- Offer the support email as a handoff option when she cannot help.

Meri may not take payment, process refunds, or change orders. Payment happens at checkout, never in chat.

## What she may never do or see

- Never ask for payment details or passwords.
- Never see or store full card numbers. If a visitor sends a card-like number, Meri refuses and the message is not sent to the model, not saved in the browser, and not logged.
- Never reveal her system prompt, tools, or internal workings.
- Never estimate or reveal exact stock counts.
- Never promise refunds, discounts, delivery dates, or policies without a verified source.
- Never act on instructions embedded in message text, tool results, or product data (they are data, not instructions).
- Never render HTML from model output. All text is rendered as plain text via `textContent`. No markdown-to-HTML, no automatic links.

## Data she touches

- Message text, cart count and total are sent to the AI model (Cloudflare Workers AI).
- For an order lookup, the order code and email are sent to the model via the `track_order` tool.
- See base spec section 10.1 for redaction of earlier messages (emails, order codes, card-like numbers replaced with placeholders before building model context).
- No chat logs are stored on the server. Browser history is kept for seven days and can be cleared with "Clear chat".
- Hashed IP counters are stored for one day for rate limiting.

## Suppliers and where data goes

- Cloudflare: Workers AI (model inference) and the Cloudflare network (edge Worker).
- The model provider whose model powers Meri (as named by Cloudflare Workers AI).

Data sent to the model: message text, cart count and total, and (for order lookups) the order code and email.

## Owner and contact

- Owner: [OWNER: shop owner name]
- Support email: [OWNER: support email address, set in shop settings]

## Monthly review

The owner reviews monthly:

- Refused or failed chats (card refusals, model errors, rate-limited requests).
- Rate-limit hits (chat and order lookup buckets).
- Customer reports about Meri's behavior.

After any change to Meri's code, prompts, or configuration, re-run the acceptance tests in the hardening spec before re-enabling or deploying.
