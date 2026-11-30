import type { Bindings } from '../types'

export function getConfig(env: Bindings) {
  return { storeName: env.STORE_NAME ?? 'Tiny Store', currency: env.CURRENCY ?? 'USD' }
}

export function money(cents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100)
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
