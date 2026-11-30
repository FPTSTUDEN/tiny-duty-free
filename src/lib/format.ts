import type { Bindings } from '../types'

export function getConfig(env: Bindings) {
  return {
    storeName: env.STORE_NAME ?? 'duty free',
    currency: env.CURRENCY ?? 'USD',
    airport: env.AIRPORT_CODE ?? '',
    est: env.EST_YEAR ?? '',
  }
}

export function money(cents: number, currency: string): string {
  // Whole-dollar prices read cleaner in the retro layout ($18, not $18.00).
  const whole = cents % 100 === 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

/** Form values arrive as string | File; keep only trimmed strings. */
export function str(v: unknown, max = 500): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** "12.50" -> 1250. Returns null when the input isn't a valid price. */
export function parsePriceToCents(s: string): number | null {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null
  return Math.round(parseFloat(s) * 100)
}

export function imageUrl(image: string): string {
  return image ? `/images/${image}` : '/images/placeholder.svg'
}

/** Image filenames live in /public/images, so only allow plain filenames. */
export function isSafeImageName(s: string): boolean {
  return s === '' || /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(s)
}

/** "NO. 03" style catalogue number. */
export function catalogNo(id: number): string {
  return `NO. ${String(id).padStart(2, '0')}`
}

export function isOnSale(p: { price_cents: number; compare_at_cents: number | null }): boolean {
  return p.compare_at_cents !== null && p.compare_at_cents > p.price_cents
}

const NEW_DAYS = 30
export function isNew(createdAt: string, now = Date.now()): boolean {
  // D1 timestamps look like "2026-11-30 10:14:00" (UTC).
  const t = Date.parse(createdAt.replace(' ', 'T') + 'Z')
  return Number.isFinite(t) && now - t < NEW_DAYS * 86_400_000
}

export const LOW_STOCK_AT = 5
