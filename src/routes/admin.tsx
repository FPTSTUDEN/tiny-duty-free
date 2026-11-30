import { Hono } from 'hono'
import type { FC } from 'hono/jsx'
import { ORDER_STATUSES, type AppEnv, type Order, type OrderItem, type Product } from '../types'
import { Layout } from '../views/layout'
import {
  getConfig,
  imageUrl,
  isSafeImageName,
  money,
  parsePriceToCents,
  slugify,
  str,
} from '../lib/format'
import { endAdminSession, requireAdmin, safeEqual, startAdminSession } from '../lib/auth'

export const admin = new Hono<AppEnv>()

// ---- Login (registered before the auth middleware) ----------------------

admin.get('/login', (c) => {
  const { storeName } = getConfig(c.env)
  return c.html(
    <Layout title="Log in" storeName={storeName} admin>
      <h1>Admin login</h1>
      {c.req.query('error') && <p class="error">Wrong password.</p>}
      <form method="post" action="/admin/login" class="stack">
        <label>
          Password
          <input type="password" name="password" required autocomplete="current-password" />
        </label>
        <button type="submit">Log in</button>
      </form>
    </Layout>,
  )
})

admin.post('/login', async (c) => {
  const body = await c.req.parseBody()
  const ok = await safeEqual(str(body.password, 200), c.env.ADMIN_PASSWORD)
  if (!ok) return c.redirect('/admin/login?error=1')
  await startAdminSession(c)
  return c.redirect('/admin')
})

admin.post('/logout', (c) => {
  endAdminSession(c)
  return c.redirect('/admin/login')
})

admin.use('*', requireAdmin)

// ---- Orders -------------------------------------------------------------

admin.get('/', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const status = c.req.query('status') ?? ''
  const filter = (ORDER_STATUSES as readonly string[]).includes(status) ? status : ''
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM orders WHERE (?1 = '' OR status = ?1) ORDER BY id DESC LIMIT 200`,
  )
    .bind(filter)
    .all<Order>()

  return c.html(
    <Layout title="Orders" storeName={storeName} admin>
      <h1>Orders</h1>
      <p>
        <a href="/admin">All</a>
        {ORDER_STATUSES.map((s) => (
          <>
            {' · '}
            <a href={`/admin?status=${s}`}>{s}</a>
          </>
        ))}
      </p>
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Placed (UTC)</th>
            <th>Customer</th>
            <th class="num">Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {results.map((o) => (
            <tr>
              <td><a href={`/admin/orders/${o.id}`}>{o.code}</a></td>
              <td>{o.created_at}</td>
              <td>{o.name}</td>
              <td class="num">{money(o.total_cents, currency)}</td>
              <td class={`status-${o.status}`}>{o.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {results.length === 0 && <p class="muted">No orders yet.</p>}
    </Layout>,
  )
})

admin.get('/orders/:id', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const id = Number(c.req.param('id'))
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>()
  if (!order) return c.notFound()
  const { results: items } = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?')
    .bind(id)
    .all<OrderItem>()
  const locked = order.status === 'cancelled'

  return c.html(
    <Layout title={`Order ${order.code}`} storeName={storeName} admin>
      <h1>Order {order.code}</h1>
      <p>
        <strong>{order.name}</strong> · <a href={`mailto:${order.email}`}>{order.email}</a>
        {order.phone && ` · ${order.phone}`}
      </p>
      <p style="white-space: pre-line">{order.address}</p>
      {order.note && <p class="notice" style="white-space: pre-line">Note: {order.note}</p>}
      <table>
        <thead>
          <tr><th>Item</th><th class="num">Price</th><th class="num">Qty</th><th class="num">Subtotal</th></tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr>
              <td>{i.name}</td>
              <td class="num">{money(i.price_cents, currency)}</td>
              <td class="num">{i.qty}</td>
              <td class="num">{money(i.price_cents * i.qty, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="totals">Total: <strong>{money(order.total_cents, currency)}</strong></p>
      {locked ? (
        <p class="muted">This order is cancelled and its stock was returned. It can't be changed.</p>
      ) : (
        <form method="post" action={`/admin/orders/${order.id}/status`} class="inline-form">
          <select name="status" aria-label="Status">
            {ORDER_STATUSES.map((s) => (
              <option value={s} selected={s === order.status}>{s}</option>
            ))}
          </select>
          <button type="submit">Update status</button>
        </form>
      )}
    </Layout>,
  )
})

admin.post('/orders/:id/status', async (c) => {
  const id = Number(c.req.param('id'))
  const status = str((await c.req.parseBody()).status, 20)
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) return c.text('Invalid status', 400)

  const db = c.env.DB
  const order = await db.prepare('SELECT status FROM orders WHERE id = ?').bind(id).first<{ status: string }>()
  if (!order) return c.notFound()
  if (order.status === 'cancelled') return c.redirect(`/admin/orders/${id}`)

  const statements = [db.prepare('UPDATE orders SET status = ? WHERE id = ?').bind(status, id)]
  if (status === 'cancelled') {
    // Return the reserved stock exactly once.
    statements.push(
      db
        .prepare(
          `UPDATE products
           SET stock = stock + (SELECT SUM(qty) FROM order_items WHERE order_id = ?1 AND product_id = products.id)
           WHERE id IN (SELECT product_id FROM order_items WHERE order_id = ?1)`,
        )
        .bind(id),
    )
  }
  await db.batch(statements)
  return c.redirect(`/admin/orders/${id}`)
})

// ---- Products -----------------------------------------------------------

admin.get('/products', async (c) => {
  const { storeName, currency } = getConfig(c.env)
  const { results } = await c.env.DB.prepare('SELECT * FROM products ORDER BY id DESC').all<Product>()
  return c.html(
    <Layout title="Products" storeName={storeName} admin>
      <h1>Products</h1>
      <p><a class="btn" href="/admin/products/new">New product</a></p>
      <table>
        <thead>
          <tr><th>Name</th><th class="num">Price</th><th class="num">Stock</th><th>Visible</th></tr>
        </thead>
        <tbody>
          {results.map((p) => (
            <tr>
              <td><a href={`/admin/products/${p.id}`}>{p.name}</a></td>
              <td class="num">{money(p.price_cents, currency)}</td>
              <td class="num">{p.stock}</td>
              <td>{p.active ? 'yes' : 'no'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Layout>,
  )
})

type ProductValues = {
  name: string
  slug: string
  description: string
  price: string
  image: string
  stock: string
  active: boolean
}

const BLANK: ProductValues = { name: '', slug: '', description: '', price: '', image: '', stock: '0', active: true }

const toValues = (p: Product): ProductValues => ({
  name: p.name,
  slug: p.slug,
  description: p.description,
  price: (p.price_cents / 100).toFixed(2),
  image: p.image,
  stock: String(p.stock),
  active: p.active === 1,
})

const ProductForm: FC<{ action: string; values: ProductValues; errors: string[] }> = ({ action, values, errors }) => (
  <>
    {errors.length > 0 && (
      <ul class="error">{errors.map((e) => <li>{e}</li>)}</ul>
    )}
    <form method="post" action={action} class="stack">
      <label>Name<input name="name" value={values.name} required maxlength={120} /></label>
      <label>
        Slug (URL part, auto-generated if empty)
        <input name="slug" value={values.slug} maxlength={80} pattern="[a-z0-9\-]*" />
      </label>
      <label>Description<textarea name="description" rows={5} maxlength={2000}>{values.description}</textarea></label>
      <label>Price<input name="price" value={values.price} required inputmode="decimal" placeholder="12.50" /></label>
      <label>Stock<input type="number" name="stock" value={values.stock} min="0" required /></label>
      <label>
        Image filename (file in public/images/)
        <input name="image" value={values.image} placeholder="mug.jpg" maxlength={100} />
      </label>
      {values.image && <img src={imageUrl(values.image)} alt="" width="120" />}
      <label class="inline"><input type="checkbox" name="active" value="1" checked={values.active} /> Visible in store</label>
      <button type="submit">Save</button>
    </form>
  </>
)

/** Validates form input. Returns either errors or the values ready for D1. */
function parseProduct(body: Record<string, unknown>) {
  const values: ProductValues = {
    name: str(body.name, 120),
    slug: slugify(str(body.slug, 80) || str(body.name, 120)),
    description: str(body.description, 2000),
    price: str(body.price, 12),
    image: str(body.image, 100),
    stock: str(body.stock, 9),
    active: str(body.active) === '1',
  }
  const errors: string[] = []
  const cents = parsePriceToCents(values.price)
  const stock = /^\d{1,9}$/.test(values.stock) ? Number(values.stock) : null
  if (!values.name) errors.push('Name is required.')
  if (!values.slug) errors.push('Slug could not be generated; enter one.')
  if (cents === null) errors.push('Price must look like 12 or 12.50.')
  if (stock === null) errors.push('Stock must be a whole number, 0 or more.')
  if (!isSafeImageName(values.image)) errors.push('Image must be a plain filename like mug.jpg.')
  return { values, errors, cents, stock }
}

admin.get('/products/new', (c) => {
  const { storeName } = getConfig(c.env)
  return c.html(
    <Layout title="New product" storeName={storeName} admin>
      <h1>New product</h1>
      <ProductForm action="/admin/products" values={BLANK} errors={[]} />
    </Layout>,
  )
})

admin.post('/products', async (c) => {
  const { storeName } = getConfig(c.env)
  const { values, errors, cents, stock } = parseProduct(await c.req.parseBody())
  const fail = (errs: string[]) =>
    c.html(
      <Layout title="New product" storeName={storeName} admin>
        <h1>New product</h1>
        <ProductForm action="/admin/products" values={values} errors={errs} />
      </Layout>,
      400,
    )
  if (errors.length > 0) return fail(errors)
  try {
    await c.env.DB.prepare(
      'INSERT INTO products (slug, name, description, price_cents, image, stock, active) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(values.slug, values.name, values.description, cents, values.image, stock, values.active ? 1 : 0)
      .run()
  } catch {
    return fail(['That slug is already used by another product.'])
  }
  return c.redirect('/admin/products')
})

admin.get('/products/:id', async (c) => {
  const { storeName } = getConfig(c.env)
  const p = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(Number(c.req.param('id'))).first<Product>()
  if (!p) return c.notFound()
  return c.html(
    <Layout title={`Edit ${p.name}`} storeName={storeName} admin>
      <h1>Edit product</h1>
      <ProductForm action={`/admin/products/${p.id}`} values={toValues(p)} errors={[]} />
    </Layout>,
  )
})

admin.post('/products/:id', async (c) => {
  const { storeName } = getConfig(c.env)
  const id = Number(c.req.param('id'))
  const { values, errors, cents, stock } = parseProduct(await c.req.parseBody())
  const fail = (errs: string[]) =>
    c.html(
      <Layout title="Edit product" storeName={storeName} admin>
        <h1>Edit product</h1>
        <ProductForm action={`/admin/products/${id}`} values={values} errors={errs} />
      </Layout>,
      400,
    )
  if (errors.length > 0) return fail(errors)
  try {
    const res = await c.env.DB.prepare(
      'UPDATE products SET slug = ?, name = ?, description = ?, price_cents = ?, image = ?, stock = ?, active = ? WHERE id = ?',
    )
      .bind(values.slug, values.name, values.description, cents, values.image, stock, values.active ? 1 : 0, id)
      .run()
    if (res.meta.changes === 0) return c.notFound()
  } catch {
    return fail(['That slug is already used by another product.'])
  }
  return c.redirect('/admin/products')
})
