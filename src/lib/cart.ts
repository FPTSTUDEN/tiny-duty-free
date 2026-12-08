import type { Context } from 'hono'
import { getSignedCookie, setSignedCookie } from 'hono/cookie'
import type { AppEnv, Product } from '../types'
import { imageUrl } from './format'

/** productId -> quantity. Stored in a signed cookie; prices always come from D1. */
export type Cart = Record<string, number>
export type CartLine = { product: Product; qty: number }
export type CartPreviewItem = { id: number; name: string; image: string; qty: number }

export function cartPreview(lines: CartLine[]): CartPreviewItem[] {
  return lines.map(({ product, qty }) => ({
    id: product.id,
    name: product.name,
    image: imageUrl(product.image),
    qty,
  }))
}

export function summarizeCart(lines: CartLine[]) {
  return {
    count: lines.reduce((sum, line) => sum + line.qty, 0),
    totalCents: lines.reduce((sum, line) => sum + line.product.price_cents * line.qty, 0),
  }
}

const COOKIE = 'cart'
const MAX_QTY = 99
const MAX_LINES = 50

export async function readCart(c: Context<AppEnv>): Promise<Cart> {
  const raw = await getSignedCookie(c, c.env.SESSION_SECRET, COOKIE)
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return {}
    const cart: Cart = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (Object.keys(cart).length >= MAX_LINES) break
      if (/^\d+$/.test(k) && Number.isInteger(v) && (v as number) > 0) {
        cart[k] = Math.min(v as number, MAX_QTY)
      }
    }
    return cart
  } catch {
    return {}
  }
}

export async function writeCart(c: Context<AppEnv>, cart: Cart): Promise<void> {
  await setSignedCookie(c, COOKIE, JSON.stringify(cart), c.env.SESSION_SECRET, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: 60 * 60 * 24 * 14,
  })
}

export function clampQty(v: unknown): number {
  const n = Math.floor(Number(v))
  return Number.isFinite(n) ? Math.max(0, Math.min(n, MAX_QTY)) : 0
}

/** Resolve cart contents against D1, dropping inactive/out-of-stock items and capping qty at stock. */
export async function cartLines(db: D1Database, cart: Cart): Promise<CartLine[]> {
  const ids = Object.keys(cart).map(Number)
  if (ids.length === 0) return []
  const { results } = await db
    .prepare(
      `SELECT * FROM products WHERE active = 1 AND stock > 0 AND id IN (${ids.map(() => '?').join(',')}) ORDER BY id`,
    )
    .bind(...ids)
    .all<Product>()
  return results.map((product) => ({
    product,
    qty: Math.min(cart[String(product.id)] ?? 1, product.stock),
  }))
}
