import type { FC, PropsWithChildren } from 'hono/jsx'
import { raw } from 'hono/html'
import type { Site } from '../lib/site'
import { COPY } from '../copy'
import { money } from '../lib/format'

const Head: FC<{ title: string; description?: string; noindex?: boolean }> = ({ title, description, noindex }) => (
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    {description && <meta name="description" content={description} />}
    {noindex && <meta name="robots" content="noindex" />}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preload" href="/fonts/caprasimo-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    <link rel="stylesheet" href="/styles.css" />
    <link rel="stylesheet" href="/meri.css" />
  </head>
)

const CartIcon: FC<{ count: number }> = ({ count }) => (
  <a class="cart" href="/cart" aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`}>
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#E8A33D" stroke="#F3E3B8" stroke-width="2" />
      <path d="M8 14 H24 L22 26 H10 Z" fill="#F3E3B8" stroke="#5B3A29" stroke-width="1.5" stroke-linejoin="round" />
    </svg>
    {count > 0 && <span class="cart-count">{count}</span>}
  </a>
)

const PhysicalCart: FC<{ site: Site }> = ({ site }) => {
  const visibleItems = site.cartItems.slice(0, 5)
  const overflow = site.cartItems.length - visibleItems.length

  return (
    <aside
      id="physical-cart"
      class="physical-cart"
      data-count={String(site.cartCount)}
      data-total-cents={String(site.cartTotalCents)}
      data-currency={site.currency}
      aria-label="Physical shopping cart"
    >
      <button
        class="physical-cart-toggle"
        type="button"
        aria-expanded="false"
        aria-controls="physical-cart-details"
        aria-label="Open shopping cart"
      >
        <span class="physical-cart-peek-label">your cart</span>
        <span class="physical-cart-count" data-cart-count>{site.cartCount}</span>
        <span class="physical-cart-products" data-cart-products aria-hidden="true">
          {visibleItems.map((item, index) => (
            <span class={`physical-cart-product slot-${index + 1}`} data-product-id={String(item.id)}>
              <img src={item.image} alt="" width="96" height="96" draggable="false" />
              {item.qty > 1 && <span class="physical-cart-product-qty">×{item.qty}</span>}
            </span>
          ))}
        </span>
        <img class="physical-cart-art" src="/ui/shopping_cart.svg" alt="" width="440" height="313" draggable="false" />
        <img class="physical-cart-art physical-cart-art-front" src="/ui/shopping_cart_front.svg" alt="" width="440" height="313" draggable="false" aria-hidden="true" />
        <span class="physical-cart-overflow" data-cart-overflow hidden={overflow === 0}>+{overflow}</span>
        <span class="physical-cart-hint" data-cart-hint>hover or drag to open <span aria-hidden="true">←</span></span>
      </button>
      <div id="physical-cart-details" class="physical-cart-details">
        <p class="physical-cart-eyebrow">physical drop zone</p>
        <p class="physical-cart-message" data-cart-message aria-live="polite" aria-atomic="true">
          {site.cartCount === 0 ? 'drag something good this way' : 'ready for another find?'}
        </p>
        <div class="physical-cart-summary">
          <span><span data-cart-count>{site.cartCount}</span> <span data-cart-items>items</span></span>
          <strong data-cart-total>{money(site.cartTotalCents, site.currency)}</strong>
        </div>
        <a class="physical-cart-view" href="/cart">view bag & checkout <span aria-hidden="true">→</span></a>
      </div>
    </aside>
  )
}

type LayoutProps = PropsWithChildren<{
  site: Site
  title?: string
  description?: string
  /** Category slug to highlight in the nav. */
  active?: string
}>

/** Storefront layout. */
export const Layout: FC<LayoutProps> = ({ site, title, description, active, children }) => (
  <>
    {raw('<!doctype html>')}
    <html lang="en">
      <Head title={title ? `${title} · ${site.storeName}` : site.storeName} description={description} />
      <body
        data-animations={site.animations}
        data-hover-motion={site.hoverMotion}
        data-decorative-arches={site.decorativeArches}
        data-physical-cart={site.physicalCart ? 'on' : 'off'}
        data-drag-and-drop={site.dragAndDrop ? 'on' : 'off'}
      >
        <script>{raw(`
          (() => {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
            const apply = (attr) => {
              const value = document.body.dataset[attr]
              if (value === 'client') document.body.dataset[attr] = reduced.matches ? 'off' : 'on'
            }
            apply('animations')
            apply('hoverMotion')
            apply('decorativeArches')
          })()
        `)}</script>
        <div class="page">
          <header class="topbar">
            <a class="brand" href="/">
              <img src="/ui/logo-mark.svg" width="30" height="30" alt="" />
              <span>{site.storeName}</span>
            </a>
            <nav aria-label="Categories">
              {site.categories.map((c) => (
                <a href={`/shop/${c.slug}`} class={active === c.slug ? 'on' : ''}>
                  {c.name}
                </a>
              ))}
            </nav>
            <CartIcon count={site.cartCount} />
          </header>

          <main>{children}</main>

          <footer class="footer">
            <div class="footer-in">
              <div class="footer-brand">{site.storeName}</div>
              <div class="footer-links">
                <div>
                  <h2>shop</h2>
                  {site.categories.map((c) => (
                    <a href={`/shop/${c.slug}`}>{c.name}</a>
                  ))}
                </div>
                <div>
                  <h2>help</h2>
                  <a href="/track">track an order</a>
                  <a href="/cart">your bag</a>
                  <a href="/privacy">privacy</a>
                  {site.supportEmail && <a href={`mailto:${site.supportEmail}`}>contact us</a>}
                </div>
              </div>
              <p class="footer-note">
                {[site.airport, site.storeName, site.est ? `EST. ${site.est}` : '', COPY.footerNote]
                  .filter(Boolean)
                  .join(' · ')
                  .toUpperCase()}
              </p>
            </div>
          </footer>
        </div>
        {site.physicalCart && <PhysicalCart site={site} />}
        {site.meriEnabled && (
          <>
            <aside class="meri-launcher-wrap" data-meri>
          <button class="meri-launcher" type="button" aria-label="Open Meri shop assistant" aria-controls="meri-panel" aria-expanded="false">
            <span class="meri-launcher-tag">pull for Meri</span>
          </button>
          <section id="meri-panel" class="meri-panel" role="dialog" aria-modal="true" aria-label="Meri" hidden>
            <div class="meri-panel-visual" aria-hidden="true"></div>
            <span class="meri-hole" aria-hidden="true"></span>
            <div class="meri-panel-inner">
              <header class="meri-header">
                <h2 class="meri-title">bag tag</h2>
                <div class="meri-header-actions">
                  <button class="meri-clear" type="button">Clear chat</button>
                  <button class="meri-close" type="button" aria-label="Close Meri">x</button>
                </div>
              </header>
              <p class="meri-disclosure">Meri is an AI assistant. Please don't share card numbers or passwords.</p>
              <div class="meri-window" data-portrait="hello" aria-hidden="true">
                <div class="meri-avatar" data-state="hello">
                  Meri
                  <img class="meri-face" src="/images/meri/hello.png" alt="" />
                </div>
                <span class="meri-window-arch"></span>
                <div class="meri-status-label">HOW CAN I HELP?</div>
              </div>
              <div class="meri-status" role="status" aria-live="polite"></div>
              <div class="meri-transcript" aria-label="Conversation">
                <div class="meri-reply" data-meri-greeting>
                  <p>Hi. How can I help?</p>
                </div>
              </div>
              <div class="meri-choices" aria-label="Quick questions">
                <button type="button" data-question="Find me a gift">Find a gift</button>
                <button type="button" data-question="Where is my order?">Track my order</button>
                <button type="button" data-question="Returns and shipping">Returns and shipping</button>
                <button type="button" data-question="What is new?">What is new</button>
                <button type="button" data-question="Talk to a person">Talk to a person</button>
              </div>
              <form class="meri-form">
                <label class="sr" for="meri-message">Message Meri</label>
                <input id="meri-message" name="message" maxlength={1000} autocomplete="off" placeholder="write on the tag" />
                <button type="submit" class="meri-send" aria-label="Send">→</button>
              </form>
            </div>
          </section>
        </aside>
          </>
        )}
        <script src="/cart.js" defer />
        {site.meriEnabled && <script src="/meri.js" defer />}
      </body>
    </html>
  </>
)

/** Back-office layout. Plain on purpose. */
export const AdminLayout: FC<PropsWithChildren<{ title: string; storeName: string; active?: string }>> = ({
  title,
  storeName,
  active,
  children,
}) => (
  <>
    {raw('<!doctype html>')}
    <html lang="en">
      <Head title={`${title} · Admin`} noindex />
      <body class="admin">
        <div class="page">
          <header class="topbar">
            <a class="brand" href="/admin">
              <img src="/ui/logo-mark.svg" width="30" height="30" alt="" />
              <span>{storeName} admin</span>
            </a>
            <nav aria-label="Admin">
              <a href="/admin" class={active === 'orders' ? 'on' : ''}>Orders</a>
              <a href="/admin/products" class={active === 'products' ? 'on' : ''}>Products</a>
              <a href="/admin/settings" class={active === 'settings' ? 'on' : ''}>Settings</a>
              <a href="/">View store</a>
            </nav>
            <form method="post" action="/admin/logout" class="inline-form">
              <button class="secondary" type="submit">Log out</button>
            </form>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  </>
)
