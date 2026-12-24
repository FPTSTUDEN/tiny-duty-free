import { Hono } from 'hono'
import { csrf } from 'hono/csrf'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'
import type { AppEnv } from './types'
import { catalog } from './routes/catalog'
import { store } from './routes/store'
import { admin } from './routes/admin'
import { Layout } from './views/layout'
import { loadSite } from './lib/site'
import { meriChat } from './routes/chat'

const app = new Hono<AppEnv>()

app.use(secureHeaders())
// Rejects cross-origin form POSTs (checks Origin header).
app.use(csrf())

// Security headers on every response.
app.use('*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (c.req.path.startsWith('/api/chat')) {
    c.header('Cache-Control', 'no-store')
  }
  // Content-Security-Policy for pages that include Meri (storefront Layout).
  // Note: the storefront layout contains one existing inline script (reduced motion
  // handling in the <head>), so 'unsafe-inline' is required for script-src.
  if (c.req.path !== '/admin' && !c.req.path.startsWith('/admin/')) {
    c.header(
      'Content-Security-Policy',
      "script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    )
  }
  await next()
})

app.route('/', catalog)
app.route('/', store)
app.route('/admin', admin)
app.route('/', meriChat)

app.notFound(async (c) => {
  const site = await loadSite(c)
  return c.html(
    <Layout site={site} title="Not found">
      <h1 class="page-title">page not found</h1>
      <p><a href="/">Back to the lounge</a></p>
    </Layout>,
    404,
  )
})

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse()
  console.error(err)
  return c.text('Something went wrong.', 500)
})

export default app
