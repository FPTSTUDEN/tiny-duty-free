import type { FC, PropsWithChildren } from 'hono/jsx'
import { raw } from 'hono/html'

type LayoutProps = PropsWithChildren<{
  title: string
  storeName: string
  description?: string
  admin?: boolean
}>

export const Layout: FC<LayoutProps> = ({ title, storeName, description, admin, children }) => (
  <>
    {raw('<!doctype html>')}
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{admin ? `${title} · Admin` : `${title} · ${storeName}`}</title>
        {description && <meta name="description" content={description} />}
        {admin && <meta name="robots" content="noindex" />}
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <header class="site">
          <div class="wrap">
            <a class="brand" href={admin ? '/admin' : '/'}>
              {admin ? `${storeName} Admin` : storeName}
            </a>
            {admin ? (
              <>
                <a href="/admin">Orders</a>
                <a href="/admin/products">Products</a>
                <a href="/">View store</a>
                <form method="post" action="/admin/logout" class="inline-form">
                  <button class="secondary" type="submit">Log out</button>
                </form>
              </>
            ) : (
              <>
                <a href="/">Shop</a>
                <a href="/track">Track order</a>
                <a href="/cart">Cart</a>
              </>
            )}
          </div>
        </header>
        <main class="wrap">{children}</main>
        <footer>
          <div class="wrap">© {new Date().getFullYear()} {storeName}</div>
        </footer>
      </body>
    </html>
  </>
)
