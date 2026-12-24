import type { Context } from 'hono'
import type { AppEnv, Category } from '../types'
import { cartLines, cartPreview, readCart, summarizeCart, type CartPreviewItem } from './cart'
import { loadSettings, type ShopSettings } from './settings'

export type Site = ShopSettings & {
  categories: Category[]
  cartCount: number
  cartTotalCents: number
  cartItems: CartPreviewItem[]
  meriEnabled: boolean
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
  const [categories, cart, settings] = await Promise.all([
    loadCategories(c.env.DB),
    readCart(c),
    loadSettings(c.env.DB, c.env),
  ])
  const lines = await cartLines(c.env.DB, cart)
  const { count: cartCount, totalCents: cartTotalCents } = summarizeCart(lines)
  return {
    ...settings,
    categories,
    cartCount,
    cartTotalCents,
    cartItems: cartPreview(lines),
    meriEnabled: c.env.MERI_ENABLED !== 'false',
  }
}
