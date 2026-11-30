import { Hono } from 'hono'
import { csrf } from 'hono/csrf'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'
import type { AppEnv } from './types'
import { store } from './routes/store'
import { admin } from './routes/admin'
import { Layout } from './views/layout'
import { getConfig } from './lib/format'

const app = new Hono<AppEnv>()

app.use(secureHeaders())
// Rejects cross-origin form POSTs (checks Origin header).
app.use(csrf())

app.route('/', store)
app.route('/admin', admin)

app.notFound((c) =>
  c.html(
    <Layout title="Not found" storeName={getConfig(c.env).storeName}>
      <h1>Page not found</h1>
      <p><a href="/">Back to the shop</a></p>
    </Layout>,
    404,
  ),
)

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse()
  console.error(err)
  return c.text('Something went wrong.', 500)
})

export default app
