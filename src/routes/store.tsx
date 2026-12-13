import { Hono } from 'hono'
import type { FC } from 'hono/jsx'
import type { AppEnv, Order, OrderItem } from '../types'
import { Layout } from '../views/layout'
import { imageUrl, money, str } from '../lib/format'
import { cartLines, cartPreview, clampQty, readCart, summarizeCart, writeCart, type CartLine } from '../lib/cart'
import { loadSite, type Site } from '../lib/site'
import { newOrderCode } from '../lib/codes'

/** Cart, checkout and order pages. Catalog pages live in catalog.tsx. */
export const store = new Hono<AppEnv>()

// ---- Cart -----------------------------------------------------------------

store.post('/cart/add', async (c) => {
  const body = await c.req.parseBody()
  const id = Math.floor(Number(body.id))
  const qty = clampQty(body.qty)
  const wantsJson = c.req.header('Accept')?.includes('application/json') ?? false
  if (!Number.isInteger(id) || id <= 0 || qty === 0) {
    return wantsJson ? c.json({ error: 'Choose a valid quantity.' }, 400) : c.redirect('/cart')
  }

  const product = await c.env.DB.prepare('SELECT id, name, price_cents, stock FROM products WHERE id = ? AND active = 1')
    .bind(id)
    .first<{ id: number; name: string; price_cents: number; stock: number }>()
  if (!product || product.stock <= 0) {
    return wantsJson ? c.json({ error: 'This item is no longer available.' }, 409) : c.redirect('/cart?error=stock')
  }

  const cart = await readCart(c)
  const previousQty = cart[String(id)] ?? 0
  const nextQty = Math.min(previousQty + qty, product.stock, 99)
  if (nextQty === previousQty) {
    return wantsJson ? c.json({ error: `Only ${product.stock} available; your bag already has the maximum.` }, 409) : c.redirect('/cart?error=stock')
  }
  cart[String(id)] = nextQty
  await writeCart(c, cart)

  if (wantsJson) {
    const lines = await cartLines(c.env.DB, cart)
    return c.json({ name: product.name, items: cartPreview(lines), ...summarizeCart(lines) })
  }
  return c.redirect('/cart')
})

store.post('/cart/set', async (c) => {
  const body = await c.req.parseBody()
  const id = String(Math.floor(Number(body.id)))
  const qty = clampQty(body.qty)
  const cart = await readCart(c)
  if (qty === 0) {
    delete cart[id]
  } else if (id in cart) {
    const product = await c.env.DB.prepare('SELECT stock FROM products WHERE id = ? AND active = 1')
      .bind(id)
      .first<{ stock: number }>()
    if (!product || product.stock <= 0) return c.redirect('/cart?error=stock')
    cart[id] = Math.min(qty, product.stock)
  }
  await writeCart(c, cart)
  return c.redirect('/cart')
})

const LinesTable: FC<{ lines: CartLine[]; currency: string; editable: boolean }> = ({ lines, currency, editable }) => (
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="num">Price</th>
          <th class="num">Qty</th>
          <th class="num">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        {lines.map(({ product, qty }) => (
          <tr>
            <td>
              <span class="line-item">
                <img src={imageUrl(product.image)} alt="" width="40" height="40" />
                {editable ? <a href={`/products/${product.slug}`}>{product.name}</a> : product.name}
              </span>
            </td>
            <td class="num">{money(product.price_cents, currency)}</td>
            <td class="num">
              {editable ? (
                <form method="post" action="/cart/set" class="inline-form">
                  <input type="hidden" name="id" value={String(product.id)} />
                  <input type="number" name="qty" value={String(qty)} min="0" max={String(Math.min(product.stock, 99))} aria-label="Quantity" />
                  <button class="secondary" type="submit">Update</button>
                </form>
              ) : (
                qty
              )}
            </td>
            <td class="num">{money(product.price_cents * qty, currency)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const total = (lines: CartLine[]) => summarizeCart(lines).totalCents

store.get('/cart', async (c) => {
  const site = await loadSite(c)
  const lines = await cartLines(c.env.DB, await readCart(c))
  const stockError = c.req.query('error') === 'stock'

  return c.html(
    <Layout site={site} title="Your bag">
      <h1 class="page-title">your bag</h1>
      {stockError && (
        <p class="notice">Something in your bag just sold out. Please review quantities and try again.</p>
      )}
      {lines.length === 0 ? (
        <p>
          Your bag is empty. <a href="/shop">Keep shopping</a>
        </p>
      ) : (
        <>
          <LinesTable lines={lines} currency={site.currency} editable />
          <p class="totals">
            Total: <strong>{money(total(lines), site.currency)}</strong>
          </p>
          <a class="btn btn-orange" href="/checkout">Checkout</a>
        </>
      )}
    </Layout>,
  )
})

// ---- Checkout -------------------------------------------------------------

type CheckoutValues = { name: string; email: string; phone: string; address: string; note: string }

const CheckoutPage: FC<{
  site: Site
  lines: CartLine[]
  values: CheckoutValues
  errors: string[]
}> = ({ site, lines, values, errors }) => (
  <Layout site={site} title="Checkout">
    <h1 class="page-title">checkout</h1>
    <LinesTable lines={lines} currency={site.currency} editable={false} />
    <p class="totals">
      Total: <strong>{money(total(lines), site.currency)}</strong>
    </p>
    <p class="muted">
      Online payment isn't enabled yet. Place your order and we'll contact you to arrange payment and delivery.
    </p>
    {errors.length > 0 && (
      <ul class="error">
        {errors.map((e) => (
          <li>{e}</li>
        ))}
      </ul>
    )}
    <form method="post" action="/checkout" class="stack">
      <label>
        Name
        <input name="name" value={values.name} required maxlength={100} autocomplete="name" />
      </label>
      <label>
        Email
        <input type="email" name="email" value={values.email} required maxlength={200} autocomplete="email" />
      </label>
      <label>
        Phone {site.phoneRequired ? '' : '(optional)'}
        <input name="phone" value={values.phone} maxlength={40} autocomplete="tel" required={site.phoneRequired} />
      </label>
      <label>
        Delivery address
        <textarea name="address" rows={3} required maxlength={500}>{values.address}</textarea>
      </label>
      {site.orderNotesEnabled && (
        <label>
          Note (optional)
          <textarea name="note" rows={2} maxlength={500}>{values.note}</textarea>
        </label>
      )}
      {/* Honeypot: real users never see or fill this. */}
      <label class="hp" aria-hidden="true">
        Website
        <input name="website" tabindex={-1} autocomplete="off" />
      </label>
      <button type="submit" class="btn-orange">Place order</button>
    </form>
  </Layout>
)

const EMPTY: CheckoutValues = { name: '', email: '', phone: '', address: '', note: '' }

store.get('/checkout', async (c) => {
  const site = await loadSite(c)
  const lines = await cartLines(c.env.DB, await readCart(c))
  if (lines.length === 0) return c.redirect('/cart')
  return c.html(<CheckoutPage site={site} lines={lines} values={EMPTY} errors={[]} />)
})

store.post('/checkout', async (c) => {
  const body = await c.req.parseBody()
  const site = await loadSite(c)

  if (str(body.website)) return c.redirect('/') // bot

  const values: CheckoutValues = {
    name: str(body.name, 100),
    email: str(body.email, 200),
    phone: str(body.phone, 40),
    address: str(body.address, 500),
    note: site.orderNotesEnabled ? str(body.note, 500) : '',
  }
  const lines = await cartLines(c.env.DB, await readCart(c))
  if (lines.length === 0) return c.redirect('/cart')

  const errors: string[] = []
  if (!values.name) errors.push('Name is required.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.push('A valid email is required.')
  if (!values.address) errors.push('Delivery address is required.')
  if (site.phoneRequired && !values.phone) errors.push('Phone is required.')
  if (errors.length > 0) {
    return c.html(<CheckoutPage site={site} lines={lines} values={values} errors={errors} />, 400)
  }

  const db = c.env.DB
  const code = newOrderCode()
  // One atomic batch. The CHECK (stock >= 0) constraint makes the whole thing
  // roll back if any item sold out since the cart was loaded.
  const statements = [
    db
      .prepare(
        'INSERT INTO orders (code, name, email, phone, address, note, total_cents) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(code, values.name, values.email, values.phone, values.address, values.note, total(lines)),
    ...lines.map((l) =>
      db
        .prepare(
          'INSERT INTO order_items (order_id, product_id, name, price_cents, qty) VALUES ((SELECT id FROM orders WHERE code = ?), ?, ?, ?, ?)',
        )
        .bind(code, l.product.id, l.product.name, l.product.price_cents, l.qty),
    ),
    ...lines.map((l) =>
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').bind(l.qty, l.product.id),
    ),
  ]
  try {
    await db.batch(statements)
  } catch (err) {
    console.error('checkout batch failed', err)
    return c.redirect('/cart?error=stock')
  }

  await writeCart(c, {})
  return c.redirect(`/order/${code}`)
})

// ---- Order confirmation / tracking ----------------------------------------

store.get('/order/:code', async (c) => {
  const site = await loadSite(c)
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE code = ?')
    .bind(c.req.param('code').toUpperCase())
    .first<Order>()
  if (!order) return c.notFound()
  const { results: items } = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?')
    .bind(order.id)
    .all<OrderItem>()

  return c.html(
    <Layout site={site} title={`Order ${order.code}`}>
      <h1 class="page-title">order {order.code}</h1>
      <p>
        Status: <strong class={`status-${order.status}`}>{order.status}</strong>
      </p>
      <p class="muted">Keep this code to check your order later on the Track order page.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th class="num">Qty</th>
              <th class="num">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr>
                <td>{i.name}</td>
                <td class="num">{i.qty}</td>
                <td class="num">{money(i.price_cents * i.qty, site.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="totals">
        Total: <strong>{money(order.total_cents, site.currency)}</strong>
      </p>
      <p style="white-space: pre-line">
        <strong>{order.name}</strong>
        {'\n'}
        {order.address}
      </p>
    </Layout>,
  )
})

store.get('/track', async (c) => {
  const code = str(c.req.query('code'), 20).toUpperCase()
  const email = str(c.req.query('email'), 200)
  let notFound = false

  if (code && email) {
    const order = await c.env.DB.prepare('SELECT code FROM orders WHERE code = ? AND lower(email) = lower(?)')
      .bind(code, email)
      .first<{ code: string }>()
    if (order) return c.redirect(`/order/${order.code}`)
    notFound = true
  }

  const site = await loadSite(c)
  return c.html(
    <Layout site={site} title="Track order">
      <h1 class="page-title">track your order</h1>
      {notFound && <p class="error">No order matches that code and email.</p>}
      <form method="get" action="/track" class="stack">
        <label>
          Order code
          <input name="code" value={code} required maxlength={20} />
        </label>
        <label>
          Email used at checkout
          <input type="email" name="email" value={email} required />
        </label>
        <button type="submit">Find order</button>
      </form>
    </Layout>,
  )
})
