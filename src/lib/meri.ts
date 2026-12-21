import { z } from 'zod'
import type { ShopSettings } from './settings'
import { imageUrl, money } from './format'

export const MERI_CHAT_MESSAGE_LIMIT = 20
export const MERI_CHAT_CHAR_LIMIT = 1000
export const MERI_CHAT_LIMIT = 20
export const MERI_CHAT_WINDOW_SECONDS = 10 * 60
export const MERI_TRACK_LIMIT = 5
export const MERI_TRACK_WINDOW_SECONDS = 15 * 60

export type MeriProductCard = {
  slug: string
  name: string
  price: string
  wasPrice?: string
  image: string
  stockLabel: 'In stock' | 'Only a few left' | 'Sold out'
}

export type MeriCompareCard = MeriProductCard & {
  highlight?: string
}

export type MeriBlock =
  | { type: 'message'; text: string }
  | { type: 'choices'; options: string[] }
  | { type: 'products'; items: MeriProductCard[] }
  | { type: 'compare'; items: [MeriCompareCard, MeriCompareCard] }
  | { type: 'steps'; steps: Array<{ label: string; state: 'done' | 'current' | 'todo' }> }
  | { type: 'action'; label: string; tool: 'add_to_cart'; args: { id: number; slug: string; qty: number }; product: MeriProductCard }
  | { type: 'handoff'; email: string | null }

export const searchProductsInput = z.object({
  q: z.string().trim().min(1).max(100),
  maxPriceCents: z.number().int().min(0).max(10000000).optional(),
})

type SearchProductRow = {
  id: number
  slug: string
  name: string
  price_cents: number
  compare_at_cents: number | null
  image: string
  stock: number
}

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

export function stockLabel(stock: number, lowStockThreshold: number): MeriProductCard['stockLabel'] {
  if (stock <= 0) return 'Sold out'
  if (lowStockThreshold > 0 && stock <= lowStockThreshold) return 'Only a few left'
  return 'In stock'
}

export function mapProductCard(
  row: SearchProductRow,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
): MeriProductCard {
  const onSale = row.compare_at_cents !== null && row.compare_at_cents > row.price_cents
  return {
    slug: row.slug,
    name: row.name,
    price: money(row.price_cents, settings.currency),
    ...(onSale ? { wasPrice: money(row.compare_at_cents as number, settings.currency) } : {}),
    image: imageUrl(row.image),
    stockLabel: stockLabel(row.stock, settings.lowStockThreshold),
  }
}

export function limitBlocks(blocks: MeriBlock[]): MeriBlock[] {
  const choices = blocks.filter((block) => block.type === 'choices')
  const withoutChoices = blocks.filter((block) => block.type !== 'choices')
  if (choices.length === 0) return withoutChoices.slice(0, 4)
  return [...withoutChoices.slice(0, 3), choices[0]]
}

export function statusToSteps(status: string): MeriBlock | null {
  switch (status) {
    case 'new':
      return {
        type: 'steps',
        steps: [
          { label: 'Order received', state: 'current' },
          { label: 'Confirmed', state: 'todo' },
          { label: 'Shipped', state: 'todo' },
        ],
      }
    case 'confirmed':
      return {
        type: 'steps',
        steps: [
          { label: 'Order received', state: 'done' },
          { label: 'Confirmed', state: 'current' },
          { label: 'Shipped', state: 'todo' },
        ],
      }
    case 'shipped':
      return {
        type: 'steps',
        steps: [
          { label: 'Order received', state: 'done' },
          { label: 'Confirmed', state: 'done' },
          { label: 'Shipped', state: 'current' },
        ],
      }
    default:
      return null
  }
}

export async function searchProducts(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
  input: z.infer<typeof searchProductsInput>,
): Promise<MeriBlock[]> {
  const parsed = searchProductsInput.parse(input)
  const pattern = `%${escapeLike(parsed.q)}%`
  const maxFilter = parsed.maxPriceCents !== undefined
    ? ' AND p.price_cents <= ?'
    : ''
  const args: Array<string | number | null> = [pattern, pattern, pattern]
  if (parsed.maxPriceCents !== undefined) args.push(parsed.maxPriceCents)

  const { results } = await db.prepare(
    `SELECT p.id, p.slug, p.name, p.price_cents, p.compare_at_cents, p.image, p.stock
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.active = 1
       AND (p.name LIKE ? ESCAPE '\\'
         OR p.description LIKE ? ESCAPE '\\'
         OR c.name LIKE ? ESCAPE '\\')${maxFilter}
     ORDER BY (p.stock > 0) DESC, p.created_at DESC
     LIMIT 4`,
  ).bind(...args).all<SearchProductRow>()

  if (results.length === 0) {
    return [
      { type: 'message', text: 'I could not find a match in the shop.' },
      { type: 'choices', options: ['Browse categories', 'See what is new', 'Talk to a person'] },
    ]
  }

  return [
    { type: 'message', text: 'Here are the closest matches.' },
    { type: 'products', items: results.map((row) => mapProductCard(row, settings)) },
  ]
}
