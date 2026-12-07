import type { Context } from 'hono'
import type { AppEnv, Category } from '../types'
import { getConfig } from './format'
import { cartLines, readCart } from './cart'

export type Site = ReturnType<typeof getConfig> & {
  categories: Category[]
  cartCount: number
  cartTotalCents: number
}

// Categories change rarely. Cache per isolate to save a D1 read on every page.
let cache: { at: number; rows: Category[] } | null = null
const TTL_MS = 60_000

export async function loadCategories(db: D1Database): Promise<Category[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows
  const { results } = await db.prepare('SELECT * FROM categories ORDER BY sort, id').all<Category>()
  cache = { at: Date.now(), rows: results }
  return results
}

/** Everything the storefront layout needs on every page. */
export async function loadSite(c: Context<AppEnv>): Promise<Site> {
  const [categories, cart] = await Promise.all([loadCategories(c.env.DB), readCart(c)])
  const lines = await cartLines(c.env.DB, cart)
  const cartCount = lines.reduce((sum, line) => sum + line.qty, 0)
  const cartTotalCents = lines.reduce((sum, line) => sum + line.product.price_cents * line.qty, 0)
  return { ...getConfig(c.env), categories, cartCount, cartTotalCents }
}
