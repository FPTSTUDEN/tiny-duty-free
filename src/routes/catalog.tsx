import { Hono } from 'hono'
import type { FC } from 'hono/jsx'
import type { AppEnv, CatalogProduct, Category } from '../types'
import { Layout } from '../views/layout'
import { Arch, Perks, ProductCard, badgeFor } from '../views/ui'
import { catalogNo, imageUrl, isOnSale, money, parsePriceToCents, str } from '../lib/format'
import { loadSite } from '../lib/site'
import { type MotionSetting } from '../lib/settings'
import { COPY } from '../copy'

export const catalog = new Hono<AppEnv>()

const PRODUCT_SELECT = `SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`

// ---- Home -----------------------------------------------------------------

catalog.get('/', async (c) => {
  const site = await loadSite(c)
  const { results: arrivals } = await c.env.DB.prepare(
    `${PRODUCT_SELECT} WHERE p.active = 1 ORDER BY p.id DESC LIMIT 3`,
  ).all<CatalogProduct>()

  const eyebrow = [site.airport, site.est ? `EST. ${site.est}` : ''].filter(Boolean).join(' · ')

  return c.html(
    <Layout site={site} description={`${COPY.heroBlurb} from ${site.storeName}`}>
      <section class="hero">
        <div class="hero-text">
          {eyebrow && <p class="eyebrow">{eyebrow}</p>}
          <h1>{site.storeName}</h1>
          <p class="hero-tag">{COPY.heroTagline}</p>
          <p class="hero-blurb">{COPY.heroBlurb}</p>
          <a class="btn btn-mustard" href="/shop">
            {COPY.heroCta} <span aria-hidden="true">›</span>
          </a>
        </div>
        <img class="hero-art" src="/ui/hero.png" alt="" width="350" height="172" />
        <p class="hero-band">{COPY.heroBand.join(' • ')}</p>
      </section>

      <Perks perks={COPY.perks} />

      <div class="section-head">
        <h2>shop by category</h2>
        <a href="/shop">see everything →</a>
      </div>
      <ul class="tiles">
        {site.categories.map((cat) => (
          <li>
            <a class={`tile tile-${cat.tone}`} href={`/shop/${cat.slug}`}>
              {cat.icon && <img src={`/ui/${cat.icon}`} alt="" width="56" height="56" />}
              <span>{cat.name}</span>
            </a>
          </li>
        ))}
      </ul>

      <div class="section-head">
        <h2>new arrivals</h2>
        <a href="/shop">view all →</a>
      </div>
      {arrivals.length === 0 ? (
        <p class="muted">Nothing here yet. Check back soon.</p>
      ) : (
        <div class="pgrid pgrid-3">
          {arrivals.map((p) => (
            <ProductCard
              p={p}
              currency={site.currency}
              lowStockAt={site.lowStockThreshold}
              newDays={site.newProductDays}
              dragAndDrop={site.dragAndDrop}
              decorativeArches={site.decorativeArches as MotionSetting}
            />
          ))}
        </div>
      )}
    </Layout>,
  )
})

// ---- Shop listing ---------------------------------------------------------

const SORTS = {
  new: { label: 'new arrivals', sql: 'p.id DESC' },
  price_asc: { label: 'price: low to high', sql: 'p.price_cents ASC, p.id DESC' },
  price_desc: { label: 'price: high to low', sql: 'p.price_cents DESC, p.id DESC' },
  name: { label: 'name: a to z', sql: 'p.name COLLATE NOCASE ASC' },
} as const
type SortKey = keyof typeof SORTS

type Filters = {
  q: string
  min: string
  max: string
  minCents: number | null
  maxCents: number | null
  inStock: boolean
  sale: boolean
  sort: SortKey
  page: number
}

function parseFilters(query: Record<string, string>): Filters {
  const min = str(query.min, 10)
  const max = str(query.max, 10)
  const sort = (query.sort ?? '') in SORTS ? (query.sort as SortKey) : 'new'
  const page = Math.max(1, Math.min(1000, Math.floor(Number(query.page)) || 1))
  return {
    q: str(query.q, 60),
    min,
    max,
    minCents: min ? parsePriceToCents(min) : null,
    maxCents: max ? parsePriceToCents(max) : null,
    inStock: query.instock === '1',
    sale: query.sale === '1',
    sort,
    page,
  }
}

/** Builds a query string from the active filters with some values overridden. */
function qs(f: Filters, over: Partial<Record<'q' | 'min' | 'max' | 'instock' | 'sale' | 'sort' | 'page', string>> = {}) {
  const base: Record<string, string> = {
    q: f.q,
    min: f.min,
    max: f.max,
    instock: f.inStock ? '1' : '',
    sale: f.sale ? '1' : '',
    sort: f.sort === 'new' ? '' : f.sort,
    page: f.page > 1 ? String(f.page) : '',
    ...over,
  }
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(base)) if (v) params.set(k, v)
  const s = params.toString()
  return s ? `?${s}` : ''
}

const Pagination: FC<{ base: string; f: Filters; pages: number }> = ({ base, f, pages }) => {
  if (pages <= 1) return null
  // 1 … current-1, current, current+1 … last
  const wanted = new Set([1, pages, f.page - 1, f.page, f.page + 1].filter((n) => n >= 1 && n <= pages))
  const nums = [...wanted].sort((a, b) => a - b)
  const link = (n: number) => `${base}${qs(f, { page: n > 1 ? String(n) : '' })}`
  return (
    <nav class="pager" aria-label="Pages">
      {f.page > 1 && (
        <a class="pg" href={link(f.page - 1)} aria-label="Previous page">‹</a>
      )}
      {nums.map((n, i) => (
        <>
          {i > 0 && n - (nums[i - 1] as number) > 1 && <span class="pg-gap">…</span>}
          <a class={`pg ${n === f.page ? 'on' : ''}`} href={link(n)} aria-current={n === f.page ? 'page' : undefined}>
            {n}
          </a>
        </>
      ))}
      {f.page < pages && (
        <a class="pg pg-next" href={link(f.page + 1)} aria-label="Next page">›</a>
      )}
    </nav>
  )
}

async function renderShop(c: import('hono').Context<AppEnv>, slug: string | null) {
  const site = await loadSite(c)
  const db = c.env.DB
  const category: Category | null = slug ? (site.categories.find((x) => x.slug === slug) ?? null) : null
  if (slug && !category) return c.notFound()

  const f = parseFilters(c.req.query())

  const where: string[] = ['p.active = 1']
  const args: (string | number)[] = []
  if (category) {
    where.push('p.category_id = ?')
    args.push(category.id)
  }
  if (f.q) {
    where.push(`(p.name LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\')`)
    const like = `%${f.q.replace(/[\\%_]/g, '\\$&')}%`
    args.push(like, like)
  }
  if (f.minCents !== null) {
    where.push('p.price_cents >= ?')
    args.push(f.minCents)
  }
  if (f.maxCents !== null) {
    where.push('p.price_cents <= ?')
    args.push(f.maxCents)
  }
  if (f.inStock) where.push('p.stock > 0')
  if (f.sale) where.push('p.compare_at_cents > p.price_cents')
  const whereSql = where.join(' AND ')

  const [countRes, listRes, catCounts] = await db.batch([
    db.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${whereSql}`).bind(...args),
    db
      .prepare(`${PRODUCT_SELECT} WHERE ${whereSql} ORDER BY ${SORTS[f.sort].sql} LIMIT ? OFFSET ?`)
      .bind(...args, site.productsPerPage, (f.page - 1) * site.productsPerPage),
    db.prepare('SELECT category_id AS id, COUNT(*) AS n FROM products WHERE active = 1 GROUP BY category_id'),
  ])
  const total = (countRes?.results?.[0] as { n: number } | undefined)?.n ?? 0
  const products = (listRes?.results ?? []) as CatalogProduct[]
  const counts = new Map(((catCounts?.results ?? []) as { id: number; n: number }[]).map((r) => [r.id, r.n]))
  const allCount = [...counts.values()].reduce((s, n) => s + n, 0)
  const pages = Math.max(1, Math.ceil(total / site.productsPerPage))

  const base = category ? `/shop/${category.slug}` : '/shop'
  const heading = category ? category.name : 'all products'
  const blurb = category?.blurb || 'everything in the lounge'
  const filtersActive = Boolean(f.q || f.min || f.max || f.inStock || f.sale)

  return c.html(
    <Layout
      site={site}
      title={heading}
      active={category?.slug}
      description={`${heading}: ${blurb}`}
    >
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/">home</a> › {category ? <><a href="/shop">shop</a> › <span>{category.name}</span></> : <span>shop</span>}
      </nav>

      <section class="banner">
              {(site.decorativeArches ?? 'on') !== 'off' && <Arch n={1} />}
              <img class="banner-art" src="/ui/banner.png" alt="" width="350" height="149" />
              <div class="banner-text">
          <h1>{heading}</h1>
          <p>{allCount === 0 ? 'no items yet' : `${category ? (counts.get(category.id) ?? 0) : allCount} items`} · {blurb}</p>
        </div>
      </section>

      <div class="toolbar">
        <div class="toolbar-left">
          <span class="count">{total} {total === 1 ? 'item' : 'items'}</span>
          <a class={`pill ${f.inStock ? 'on' : ''}`} href={`${base}${qs(f, { instock: f.inStock ? '' : '1', page: '' })}`}>in stock</a>
          <a class={`pill ${f.sale ? 'on' : ''}`} href={`${base}${qs(f, { sale: f.sale ? '' : '1', page: '' })}`}>on sale</a>
        </div>
        <form method="get" action={base} class="sort">
          {f.q && <input type="hidden" name="q" value={f.q} />}
          {f.min && <input type="hidden" name="min" value={f.min} />}
          {f.max && <input type="hidden" name="max" value={f.max} />}
          {f.inStock && <input type="hidden" name="instock" value="1" />}
          {f.sale && <input type="hidden" name="sale" value="1" />}
          <label class="sort-label">
            <span class="sr">Sort by</span>
            <select name="sort" onchange="this.form.submit()">
              {(Object.keys(SORTS) as SortKey[]).map((k) => (
                <option value={k} selected={k === f.sort}>sort: {SORTS[k].label}</option>
              ))}
            </select>
          </label>
          <noscript><button type="submit" class="secondary">Sort</button></noscript>
        </form>
      </div>

      <div class="shop">
        <aside class="filters">
          <div class="filters-head">
            <h2>filters</h2>
            {filtersActive && <a href={base}>clear all</a>}
          </div>

          <h3>category</h3>
          <ul class="cat-list">
            <li class={!category ? 'on' : ''}>
              <a href="/shop">all <span>{allCount}</span></a>
            </li>
            {site.categories.map((cat) => (
              <li class={category?.id === cat.id ? 'on' : ''}>
                <a href={`/shop/${cat.slug}`}>
                  {cat.name} <span>{String(counts.get(cat.id) ?? 0).padStart(2, '0')}</span>
                </a>
              </li>
            ))}
          </ul>

          <form method="get" action={base} class="filter-form">
            {f.sort !== 'new' && <input type="hidden" name="sort" value={f.sort} />}
            <h3>search</h3>
            <input type="search" name="q" value={f.q} placeholder="search products" aria-label="Search products" maxlength={60} />
            <h3>price</h3>
            <div class="price-range">
              <input name="min" value={f.min} inputmode="decimal" placeholder="min" aria-label="Minimum price" size={4} />
              <span aria-hidden="true">–</span>
              <input name="max" value={f.max} inputmode="decimal" placeholder="max" aria-label="Maximum price" size={4} />
            </div>
            <label class="check"><input type="checkbox" name="instock" value="1" checked={f.inStock} /> in stock only</label>
            <label class="check"><input type="checkbox" name="sale" value="1" checked={f.sale} /> on sale</label>
            <button type="submit">apply</button>
          </form>
        </aside>

        <div>
          {products.length === 0 ? (
            <p class="empty">
              {filtersActive ? 'Nothing matches those filters.' : 'No products here yet.'}{' '}
              {filtersActive && <a href={base}>Clear filters</a>}
            </p>
          ) : (
            <div class="pgrid">
              {products.map((p) => (
                <ProductCard
                  p={p}
                  currency={site.currency}
                  lowStockAt={site.lowStockThreshold}
                  newDays={site.newProductDays}
                  dragAndDrop={site.dragAndDrop}
                  decorativeArches={site.decorativeArches as MotionSetting}
                />
              ))}
            </div>
          )}
          <Pagination base={base} f={f} pages={pages} />
        </div>
      </div>
    </Layout>,
  )
}

catalog.get('/shop', (c) => renderShop(c, null))
catalog.get('/shop/:category', (c) => renderShop(c, c.req.param('category')))

// ---- Privacy page ----------------------------------------------------------

catalog.get('/privacy', async (c) => {
  const site = await loadSite(c)
  return c.html(
    <Layout site={site} title="Privacy">
      <h1 class="page-title">privacy</h1>
      <p>
        Meri is an AI assistant. When you chat with Meri, your message text is sent to an AI model
        (provided by Cloudflare Workers AI) so Meri can help you find products, check stock, compare
        items and track your order. Along with your message, the shop's cart count and total are sent.
        If you ask Meri to look up an order, your order code and email are also sent.
      </p>
      <p>
        What is stored on this device: your chat history is kept in your browser for seven days. Hashed IP
        counters are stored for one day to rate-limit chat and order lookups. No chat logs are stored on
        our servers. Order data and tool results are not stored by Meri.
      </p>
      <p>
        To clear your chat history, open Meri and select "Clear chat".
      </p>
      <p>
        Suppliers: Cloudflare (Workers AI and the Cloudflare network) and the model provider whose model
        powers Meri.
      </p>
      <p>
        This page is owner-edited text and is not legal advice. The shop owner reviews the wording against
        local law. If you have questions, contact us at{' '}
        {site.supportEmail ? <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> : 'support'}.
      </p>
    </Layout>,
  )
})

// ---- Product page ---------------------------------------------------------

catalog.get('/products/:slug', async (c) => {
  const site = await loadSite(c)
  const p = await c.env.DB.prepare(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.active = 1`)
    .bind(c.req.param('slug'))
    .first<CatalogProduct>()
  if (!p) return c.notFound()

  // Same category first, then anything else, never the product itself.
  const { results: pairs } = await c.env.DB.prepare(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.id != ?1
     ORDER BY (p.category_id IS ?2) DESC, (p.stock > 0) DESC, p.id DESC LIMIT 3`,
  )
    .bind(p.id, p.category_id)
    .all<CatalogProduct>()

  const sale = isOnSale(p)
  const badge = badgeFor(p, site.lowStockThreshold, site.newProductDays)
  const bullets = p.details.split('\n').map((s) => s.trim()).filter(Boolean)
  const maxQty = Math.min(p.stock, 99)
  const dollars = money(p.price_cents, site.currency)

  return c.html(
    <Layout site={site} title={p.name} active={p.category_slug ?? undefined} description={p.description.slice(0, 150)}>
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/">home</a> ›{' '}
        {p.category_slug && (
          <>
            <a href={`/shop/${p.category_slug}`}>{p.category_name}</a> ›{' '}
          </>
        )}
        <span>{p.name}</span>
      </nav>

      <div class="detail">
        <div class="stage">
          <span class="no">{catalogNo(p.id)}</span>
          {badge && <span class={`tag tag-${badge.tone}`}>{badge.label}</span>}
          {site.decorativeArches && <Arch n={p.id} />}
          <img src={imageUrl(p.image)} alt={p.name} width="256" height="256" />
        </div>

        <div class="buy">
          <p class="eyebrow">
            {catalogNo(p.id)}
            {p.category_name ? ` · ${p.category_name}` : ''}
          </p>
          <h1>{p.name}</h1>
          <div class="price-row">
            <span class="price-big">{dollars}</span>
            {sale && <s class="was">{money(p.compare_at_cents as number, site.currency)}</s>}
            <span class="tag tag-teal">{COPY.taxFreeBadge}</span>
          </div>
          <p class="lede">{p.description}</p>

          {p.stock > 0 ? (
            <form method="post" action="/cart/add" class="add">
              <input type="hidden" name="id" value={String(p.id)} />
              <input type="number" name="qty" value="1" min="1" max={String(maxQty)} aria-label="Quantity" />
              <button type="submit" class="btn-orange">add to bag</button>
              {site.lowStockThreshold > 0 && p.stock <= site.lowStockThreshold && <span class="muted">only {p.stock} left</span>}
            </form>
          ) : (
            <p class="tag tag-dark">sold out</p>
          )}
        </div>
      </div>

      <Perks perks={COPY.perks} />

      <div class="tabs">
        <input type="radio" name="tab" id="tab-details" checked />
        <input type="radio" name="tab" id="tab-shipping" />
        <div class="tab-labels">
          <label for="tab-details">details</label>
          <label for="tab-shipping">shipping</label>
        </div>
        <div class="panel panel-details">
          {bullets.length > 0 ? (
            <ul class="bullets">{bullets.map((b, i) => <li class={`dot-${i % 3}`}>{b}</li>)}</ul>
          ) : (
            <p class="muted">No extra details for this one.</p>
          )}
        </div>
        <div class="panel panel-shipping">
          <ul class="bullets">{COPY.shippingTab.map((b, i) => <li class={`dot-${i % 3}`}>{b}</li>)}</ul>
        </div>
      </div>

      {pairs.length > 0 && (
        <>
          <h2 class="pairs-title">pairs well with</h2>
          <ul class="pairs">
            {pairs.map((q) => (
              <li>
                <a href={`/products/${q.slug}`}>
                  <span class={`pair-disc ${site.decorativeArches ? `arch-${q.id % 5}` : ''}`}>
                    <img src={imageUrl(q.image)} alt="" width="40" height="40" loading="lazy" />
                  </span>
                  <span>
                    <span class="pair-name">{q.name}</span>
                    <span class="pair-price">{money(q.price_cents, site.currency)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </Layout>,
  )
})

// ---- SEO ------------------------------------------------------------------

catalog.get('/robots.txt', (c) => {
  const origin = new URL(c.req.url).origin
  return c.text(
    `User-agent: *\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nSitemap: ${origin}/sitemap.xml\n`,
  )
})

catalog.get('/sitemap.xml', async (c) => {
  const origin = new URL(c.req.url).origin
  const db = c.env.DB
  const [prods, cats] = await db.batch([
    db.prepare('SELECT slug FROM products WHERE active = 1'),
    db.prepare('SELECT slug FROM categories'),
  ])
  const urls = [
    `${origin}/`,
    `${origin}/shop`,
    ...((cats?.results ?? []) as { slug: string }[]).map((r) => `${origin}/shop/${encodeURIComponent(r.slug)}`),
    ...((prods?.results ?? []) as { slug: string }[]).map((r) => `${origin}/products/${encodeURIComponent(r.slug)}`),
  ]
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls.map((u) => `<url><loc>${u}</loc></url>`).join('') +
    `</urlset>`
  return c.body(xml, 200, { 'Content-Type': 'application/xml' })
})
