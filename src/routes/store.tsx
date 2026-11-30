import { Hono } from 'hono'
import type { FC } from 'hono/jsx'
import type { AppEnv, Order, OrderItem, Product } from '../types'
import { Layout } from '../views/layout'
import { getConfig, imageUrl, money, str } from '../lib/format'
import { cartLines, clampQty, readCart, writeCart, type CartLine } from '../lib/cart'
import { newOrderCode } from '../lib/codes'

export const store = new Hono<AppEnv>()

const ProductCard: FC<{ p: Product; currency: string }> = ({ p, currency }) => (
  <a class="card" href={`/products/${p.slug}`}>
    <img src={imageUrl(p.image)} alt={p.name} loading="lazy" />
    <div class="body">
      <div>{p.name}</div>
      <div class="price">{money(p.price_cents, currency)}</div>
      {p.stock <= 0 && <span class="badge">Sold out</span>}
    </div>
  </a>
)

store.get('/', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const q = (c.req.query('q') ?? '').trim().slice(0, 60)
  const like = `%${q}%`
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM products
     WHERE active = 1 AND (?1 = '' OR name LIKE ?2 OR description LIKE ?2)
     ORDER BY (stock > 0) DESC, id DESC`,
  )
    .bind(q, like)
    .all<Product>()

  return c.html(
    <Layout title="Shop" storeName={storeName} description={`Shop ${storeName}`}>
      <h1>Shop</h1>
      <form class="search" method="get" action="/">
        <input type="search" name="q" value={q} placeholder="Search products" aria-label="Search products" />
        <button type="submit">Search</button>
      </form>
      {results.length === 0 ? (
        <p class="muted">No products found.</p>
      ) : (
        <div class="grid">
          {results.map((p) => (
            <ProductCard p={p} currency={currency} />
          ))}
        </div>
      )}
    </Layout>,
  )
})

store.get('/products/:slug', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const p = await c.env.DB.prepare('SELECT * FROM products WHERE slug = ? AND active = 1')
    .bind(c.req.param('slug'))
    .first<Product>()
  if (!p) return c.notFound()

  return c.html(
    <Layout title={p.name} storeName={storeName} description={p.description.slice(0, 150)}>
      <div class="detail">
        <img src={imageUrl(p.image)} alt={p.name} />
        <div>
          <h1>{p.name}</h1>
          <p class="price">{money(p.price_cents, currency)}</p>
          <p style="white-space: pre-line">{p.description}</p>
          {p.stock > 0 ? (
            <form method="post" action="/cart/add" class="inline-form">
              <input type="hidden" name="id" value={String(p.id)} />
              <input type="number" name="qty" value="1" min="1" max={String(Math.min(p.stock, 99))} aria-label="Quantity" />
              <button type="submit">Add to cart</button>
              {p.stock <= 5 && <span class="muted">Only {p.stock} left</span>}
            </form>
          ) : (
            <p class="badge">Sold out</p>
          )}
        </div>
      </div>
    </Layout>,
  )
})

// ---- Cart -------------------------------------------------------------

store.post('/cart/add', async (c) => {
  const body = await c.req.parseBody()
  const id = Math.floor(Number(body.id))
  const qty = clampQty(body.qty)
  if (!Number.isInteger(id) || id <= 0 || qty === 0) return c.redirect('/cart')
  const cart = await readCart(c)
  cart[String(id)] = Math.min((cart[String(id)] ?? 0) + qty, 99)
  await writeCart(c, cart)
  return c.redirect('/cart')
})

store.post('/cart/set', async (c) => {
  const body = await c.req.parseBody()
  const id = String(Math.floor(Number(body.id)))
  const qty = clampQty(body.qty)
  const cart = await readCart(c)
  if (qty === 0) delete cart[id]
  else if (id in cart) cart[id] = qty
  await writeCart(c, cart)
  return c.redirect('/cart')
})

const LinesTable: FC<{ lines: CartLine[]; currency: string; editable: boolean }> = ({ lines, currency, editable }) => (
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
          <td>{product.name}</td>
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
)

const total = (lines: CartLine[]) => lines.reduce((s, l) => s + l.product.price_cents * l.qty, 0)

store.get('/cart', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const lines = await cartLines(c.env.DB, await readCart(c))
  const stockError = c.req.query('error') === 'stock'

  return c.html(
    <Layout title="Cart" storeName={storeName}>
      <h1>Your cart</h1>
      {stockError && (
        <p class="notice">Something in your cart just sold out. Please review quantities and try again.</p>
      )}
      {lines.length === 0 ? (
        <p>
          Your cart is empty. <a href="/">Keep shopping</a>
        </p>
      ) : (
        <>
          <LinesTable lines={lines} currency={currency} editable />
          <p class="totals">
            Total: <strong>{money(total(lines), currency)}</strong>
          </p>
          <a class="btn" href="/checkout">Checkout</a>
        </>
      )}
    </Layout>,
  )
})

// ---- Checkout ---------------------------------------------------------

type CheckoutValues = { name: string; email: string; phone: string; address: string; note: string }

const CheckoutPage: FC<{
  storeName: string
  currency: string
  lines: CartLine[]
  values: CheckoutValues
  errors: string[]
}> = ({ storeName, currency, lines, values, errors }) => (
  <Layout title="Checkout" storeName={storeName}>
    <h1>Checkout</h1>
    <LinesTable lines={lines} currency={currency} editable={false} />
    <p class="totals">
      Total: <strong>{money(total(lines), currency)}</strong>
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
        Phone (optional)
        <input name="phone" value={values.phone} maxlength={40} autocomplete="tel" />
      </label>
      <label>
        Delivery address
        <textarea name="address" rows={3} required maxlength={500}>{values.address}</textarea>
      </label>
      <label>
        Note (optional)
        <textarea name="note" rows={2} maxlength={500}>{values.note}</textarea>
      </label>
      {/* Honeypot: real users never see or fill this. */}
      <label class="hp" aria-hidden="true">
        Website
        <input name="website" tabindex={-1} autocomplete="off" />
      </label>
      <button type="submit">Place order</button>
    </form>
  </Layout>
)

const EMPTY: CheckoutValues = { name: '', email: '', phone: '', address: '', note: '' }

store.get('/checkout', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const lines = await cartLines(c.env.DB, await readCart(c))
  if (lines.length === 0) return c.redirect('/cart')
  return c.html(<CheckoutPage storeName={storeName} currency={currency} lines={lines} values={EMPTY} errors={[]} />)
})

store.post('/checkout', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const body = await c.req.parseBody()

  if (str(body.website)) return c.redirect('/') // bot

  const values: CheckoutValues = {
    name: str(body.name, 100),
    email: str(body.email, 200),
    phone: str(body.phone, 40),
    address: str(body.address, 500),
    note: str(body.note, 500),
  }
  const lines = await cartLines(c.env.DB, await readCart(c))
  if (lines.length === 0) return c.redirect('/cart')

  const errors: string[] = []
  if (!values.name) errors.push('Name is required.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.push('A valid email is required.')
  if (!values.address) errors.push('Delivery address is required.')
  if (errors.length > 0) {
    return c.html(
      <CheckoutPage storeName={storeName} currency={currency} lines={lines} values={values} errors={errors} />,
      400,
    )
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

// ---- Order confirmation / tracking ------------------------------------

store.get('/order/:code', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE code = ?')
    .bind(c.req.param('code').toUpperCase())
    .first<Order>()
  if (!order) return c.notFound()
  const { results: items } = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?')
    .bind(order.id)
    .all<OrderItem>()

  return c.html(
    <Layout title={`Order ${order.code}`} storeName={storeName}>
      <h1>Order {order.code}</h1>
      <p>
        Status: <strong class={`status-${order.status}`}>{order.status}</strong>
      </p>
      <p class="muted">Keep this code to check your order later on the Track order page.</p>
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
              <td class="num">{money(i.price_cents * i.qty, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="totals">
        Total: <strong>{money(order.total_cents, currency)}</strong>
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
  const { storeName } = getConfig(c.env)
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

  return c.html(
    <Layout title="Track order" storeName={storeName}>
      <h1>Track your order</h1>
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

// ---- SEO --------------------------------------------------------------

store.get('/robots.txt', (c) => {
  const origin = new URL(c.req.url).origin
  return c.text(`User-agent: *\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nSitemap: ${origin}/sitemap.xml\n`)
})

store.get('/sitemap.xml', async (c) => {
  const origin = new URL(c.req.url).origin
  const { results } = await c.env.DB.prepare('SELECT slug FROM products WHERE active = 1').all<{ slug: string }>()
  const urls = [`${origin}/`, ...results.map((r) => `${origin}/products/${encodeURIComponent(r.slug)}`)]
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls.map((u) => `<url><loc>${u}</loc></url>`).join('') +
    `</urlset>`
  return c.body(xml, 200, { 'Content-Type': 'application/xml' })
})
