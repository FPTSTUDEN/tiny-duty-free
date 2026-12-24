import { z } from 'zod'
import type { ShopSettings } from './settings'
import { imageUrl, money } from './format'

export const MERI_CHAT_MESSAGE_LIMIT = 20
export const MERI_CHAT_CHAR_LIMIT = 1000
export const MERI_CHAT_LIMIT = 20
export const MERI_CHAT_WINDOW_SECONDS = 10 * 60
export const MERI_TRACK_LIMIT = 5
export const MERI_TRACK_WINDOW_SECONDS = 15 * 60

/** Fixed reply when a message contains a card number. */
export const MERI_CARD_REFUSAL = "Please don't share card numbers here. I can't use them, and checkout takes payment securely."

/** A run of 13-19 digits, optionally separated by spaces or dashes. */
const CARD_LIKE = /\b\d(?:[\s-]*\d){12,18}\b/

function luhnCheck(digits: string): boolean {
  let sum = 0
  let alternate = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (alternate) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alternate = !alternate
  }
  return sum % 10 === 0
}

/** Returns the first card-like number in text that passes the Luhn check, or null. */
export function findCardNumber(text: string): string | null {
  const matches = text.match(CARD_LIKE)
  if (!matches) return null
  for (const match of matches) {
    const digits = match.replace(/[\s-]/g, '')
    if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
      return digits
    }
  }
  return null
}

/** Replace every card-like number that passes Luhn with `[card number]`. */
export function redactCardNumbers(text: string): string {
  return text.replace(CARD_LIKE, (match) => {
    const digits = match.replace(/[\s-]/g, '')
    if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
      return '[card number]'
    }
    return match
  })
}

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

export type MeriChoice =
  | string
  | { label: string; action: { tool: 'browse_category'; args: { slug: string } } }

export type MeriBlock =
  | { type: 'message'; text: string }
  | { type: 'choices'; options: MeriChoice[] }
  | { type: 'products'; items: MeriProductCard[] }
  | { type: 'compare'; items: [MeriCompareCard, MeriCompareCard] }
  | { type: 'steps'; steps: Array<{ label: string; state: 'done' | 'current' | 'todo' }> }
  | { type: 'action'; label: string; tool: 'add_to_cart'; args: { id: number; slug: string; qty: number }; product: MeriProductCard }
  | { type: 'handoff'; email: string | null }
  | { type: 'order'; code: string; items: Array<{ name: string; qty: number; price_cents: number; image: string }>; total_cents: number; currency: string; steps: Array<{ label: string; state: 'done' | 'current' | 'todo' }> }

export const searchProductsInput = z.object({
  q: z.string().trim().min(1).max(100),
  maxPriceCents: z.number().int().min(0).max(10000000).optional(),
})

export const categorySelectionInput = z.object({
  tool: z.literal('browse_category'),
  args: z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  }).strict(),
}).strict()

export const checkStockInput = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
})

export const compareProductsInput = z.object({
  slugA: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  slugB: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
}).refine((input) => input.slugA !== input.slugB, {
  message: 'Compare different products',
})

export const trackOrderInput = z.object({
  code: z.string().trim().min(1).max(32),
  email: z.string().trim().min(1).max(160),
})

export const addToCartInput = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  qty: z.number().int().min(1).max(99).default(1),
})

export const shopInfoInput = z.object({
  topic: z.enum(['storeName', 'supportEmail', 'currency', 'airport', 'est']),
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

export async function newArrivals(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold' | 'newProductDays'>,
): Promise<MeriBlock[]> {
  const { results } = await db.prepare(
    `SELECT id, slug, name, price_cents, compare_at_cents, image, stock
     FROM products
     WHERE active = 1
       AND created_at >= datetime('now', '-' || ?1 || ' days')
     ORDER BY created_at DESC
     LIMIT 4`,
  ).bind(settings.newProductDays).all<SearchProductRow>()

  if (results.length === 0) {
    return [
      { type: 'message', text: 'There are no new arrivals in that window.' },
      { type: 'choices', options: ['Browse categories', 'See what is on sale', 'Talk to a person'] },
    ]
  }
  return [
    { type: 'message', text: 'Here are the newest things in the shop.' },
    { type: 'products', items: results.map((row) => mapProductCard(row, settings)) },
  ]
}

export async function onSale(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
): Promise<MeriBlock[]> {
  const { results } = await db.prepare(
    `SELECT id, slug, name, price_cents, compare_at_cents, image, stock
     FROM products
     WHERE active = 1
       AND compare_at_cents > price_cents
     ORDER BY created_at DESC
     LIMIT 4`,
  ).all<SearchProductRow>()

  if (results.length === 0) {
    return [
      { type: 'message', text: 'There is nothing marked on sale right now.' },
      { type: 'choices', options: ['See what is new', 'Browse categories', 'Talk to a person'] },
    ]
  }
  return [
    { type: 'message', text: 'These products are on sale.' },
    { type: 'products', items: results.map((row) => mapProductCard(row, settings)) },
  ]
}

export async function listCategories(db: D1Database): Promise<MeriBlock[]> {
  const { results } = await db.prepare(
    `SELECT slug, name FROM categories ORDER BY sort, id`,
  ).all<{ slug: string; name: string }>()

  if (results.length === 0) {
    return [
      { type: 'message', text: 'The category list is not available right now.' },
      { type: 'handoff', email: null },
    ]
  }
  return [
    { type: 'message', text: 'Choose a category.' },
    {
      type: 'choices',
      options: results.map((row) => ({
        label: row.name,
        action: { tool: 'browse_category' as const, args: { slug: row.slug } },
      })),
    },
  ]
}

export async function browseCategory(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
  slug: string,
): Promise<MeriBlock[]> {
  const parsed = categorySelectionInput.parse({
    tool: 'browse_category',
    args: { slug },
  })
  const category = await db.prepare(
    'SELECT id, name FROM categories WHERE slug = ?1 LIMIT 1',
  ).bind(parsed.args.slug).first<{ id: number; name: string }>()

  if (!category) {
    return [
      { type: 'message', text: 'I could not find that category.' },
      { type: 'choices', options: ['Browse categories', 'Talk to a person'] },
    ]
  }

  const { results } = await db.prepare(
    `SELECT id, slug, name, price_cents, compare_at_cents, image, stock
     FROM products
     WHERE active = 1 AND category_id = ?1
     ORDER BY (stock > 0) DESC, created_at DESC
     LIMIT 4`,
  ).bind(category.id).all<SearchProductRow>()

  return [
    {
      type: 'message',
      text: results.length ? `Here are products in ${category.name}.` : `There are no active products in ${category.name} right now.`,
    },
    { type: 'products', items: results.map((row) => mapProductCard(row, settings)) },
  ]
}

type CompareProductRow = SearchProductRow & {
  details: string
}

export async function compareProducts(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
  input: z.infer<typeof compareProductsInput>,
  supportEmail: string,
): Promise<MeriBlock[]> {
  const parsed = compareProductsInput.parse(input)
  const { results } = await db.prepare(
    `SELECT slug, name, price_cents, compare_at_cents, image, details, stock
     FROM products
     WHERE active = 1
       AND slug IN (?1, ?2)`,
  ).bind(parsed.slugA, parsed.slugB).all<CompareProductRow>()

  if (results.length !== 2) {
    return [
      { type: 'message', text: 'I could not compare those products.' },
      { type: 'handoff', email: supportEmail || null },
    ]
  }

  const items = results.map((row) => {
    const highlight = row.details
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean)
      ?.slice(0, 40)
    return {
      ...mapProductCard(row, settings),
      ...(highlight ? { highlight } : {}),
    }
  }).slice(0, 2) as [MeriCompareCard, MeriCompareCard]

  return [
    { type: 'message', text: 'Here is the side-by-side comparison.' },
    { type: 'compare', items },
  ]
}

export async function checkStock(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
  input: z.infer<typeof checkStockInput>,
): Promise<MeriBlock[]> {
  const parsed = checkStockInput.parse(input)
  const row = await db.prepare(
    `SELECT slug, name, price_cents, compare_at_cents, image, stock
     FROM products
     WHERE slug = ?1 AND active = 1`,
  ).bind(parsed.slug).first<SearchProductRow>()

  if (!row) {
    return [
      { type: 'message', text: 'I could not find that product.' },
      { type: 'choices', options: ['Browse categories', 'See what is new', 'Talk to a person'] },
    ]
  }

  const soldOut = row.stock <= 0
  return [
    { type: 'message', text: soldOut ? 'This item is sold out.' : 'Here is the current stock status.' },
    { type: 'products', items: [mapProductCard(row, settings)] },
    {
      type: 'choices',
      options: soldOut
        ? ['Show similar items', 'Talk to a person']
        : ['Add to my cart', 'Talk to a person'],
    },
  ]
}

type OrderLookupRow = {
  id: number
  code: string
  status: string
  total_cents: number
}

type OrderItemLookupRow = {
  name: string
  qty: number
  price_cents: number
}

export async function trackOrder(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'supportEmail'>,
  input: z.infer<typeof trackOrderInput>,
): Promise<MeriBlock[]> {
  const parsed = trackOrderInput.parse(input)
  const code = parsed.code.toUpperCase()
  const row = await db.prepare(
    `SELECT id, code, status, total_cents
     FROM orders
     WHERE code = ?1 AND lower(email) = lower(?2)`,
  ).bind(code, parsed.email).first<OrderLookupRow>()

  const steps = row ? statusToSteps(row.status) : null
  if (!row || row.status === 'cancelled' || !steps) {
    return [
      {
        type: 'message',
        text: row?.status === 'cancelled'
          ? `Order ${code} has been cancelled. Please contact support for help.`
          : 'I could not find a matching order for that code and email.',
      },
      { type: 'handoff', email: settings.supportEmail || null },
    ]
  }

  const itemsResult = await db.prepare(
    `SELECT name, qty, price_cents
     FROM order_items
     WHERE order_id = ?1`,
  ).bind(row.id).all<OrderItemLookupRow>()

  // Get product images for order items
  const itemsWithImages = []
  for (const item of itemsResult.results) {
    const productRow = await db.prepare(
      `SELECT image FROM products WHERE name = ?1 AND active = 1 LIMIT 1`
    ).bind(item.name).first<{ image: string }>()
    itemsWithImages.push({
      name: item.name,
      qty: item.qty,
      price_cents: item.price_cents,
      image: productRow?.image || '/images/placeholder.svg'
    })
  }

  return [
    { type: 'message', text: `Here is the latest on order ${row.code}.` },
    {
      type: 'order',
      code: row.code,
      items: itemsWithImages,
      total_cents: row.total_cents,
      currency: settings.currency,
      steps: steps.type === 'steps' ? steps.steps : []
    }
  ]
}

export async function addToCart(
  db: D1Database,
  settings: Pick<ShopSettings, 'currency' | 'lowStockThreshold'>,
  input: z.infer<typeof addToCartInput>,
): Promise<MeriBlock[]> {
  const parsed = addToCartInput.parse(input)
  const qty = Math.min(99, Math.max(1, parsed.qty))
  const row = await db.prepare(
    `SELECT id, slug, name, price_cents, compare_at_cents, image, stock
     FROM products
     WHERE slug = ?1 AND active = 1`,
  ).bind(parsed.slug).first<SearchProductRow>()

  if (!row || row.stock <= 0 || row.stock < qty) {
    return [
      {
        type: 'message',
        text: !row
          ? 'I could not find that product.'
          : row.stock <= 0
            ? 'This item is sold out.'
            : 'There is not enough stock for that quantity.',
      },
      { type: 'choices', options: ['Show similar items', 'Talk to a person'] },
    ]
  }

  return [
    {
      type: 'action',
      label: qty === 1 ? 'Add to bag?' : `Add ${qty} to bag?`,
      tool: 'add_to_cart',
      args: { id: row.id, slug: row.slug, qty },
      product: mapProductCard(row, settings),
    },
  ]
}

const SHOP_INFO_LABELS: Record<z.infer<typeof shopInfoInput>['topic'], string> = {
  storeName: 'Store name',
  supportEmail: 'Support email',
  currency: 'Currency',
  airport: 'Airport',
  est: 'Established',
}

export async function shopInfo(
  db: D1Database,
  settings: Pick<ShopSettings, 'storeName' | 'supportEmail' | 'currency' | 'airport' | 'est'>,
  input: z.infer<typeof shopInfoInput>,
): Promise<MeriBlock[]> {
  const parsed = shopInfoInput.parse(input)
  const rows = await db.prepare(
    `SELECT key, value
     FROM shop_settings
     WHERE key IN ('storeName', 'supportEmail', 'currency', 'airport', 'est')`,
  ).all<{ key: string; value: string }>()

  const merged: Record<z.infer<typeof shopInfoInput>['topic'], string> = {
    storeName: settings.storeName,
    supportEmail: settings.supportEmail,
    currency: settings.currency,
    airport: settings.airport,
    est: settings.est,
  }

  for (const row of rows.results) {
    if (row.key in merged && row.value) {
      merged[row.key as keyof typeof merged] = row.value
    }
  }

  const value = merged[parsed.topic]
  if (!value) {
    return [
      { type: 'message', text: 'I do not have that shop detail available right now.' },
      { type: 'handoff', email: merged.supportEmail || null },
    ]
  }

  if (parsed.topic === 'supportEmail') {
    return [
      { type: 'message', text: `You can reach support at ${value}.` },
      { type: 'handoff', email: value },
    ]
  }

  return [
    { type: 'message', text: `${SHOP_INFO_LABELS[parsed.topic]}: ${value}.` },
  ]
}

export async function returnsAndShipping(
  db: D1Database,
  settings: Pick<ShopSettings, 'supportEmail'>,
): Promise<MeriBlock[]> {
  const rows = await db.prepare(
    `SELECT key, value
     FROM shop_settings
     WHERE key IN ('shippingInfo', 'returnsPolicy')`,
  ).all<{ key: string; value: string }>()

  let shippingInfo = ''
  let returnsPolicy = ''
  for (const row of rows.results) {
    if (row.key === 'shippingInfo') shippingInfo = row.value.trim()
    if (row.key === 'returnsPolicy') returnsPolicy = row.value.trim()
  }

  if (!shippingInfo || !returnsPolicy) {
    return [
      { type: 'message', text: 'I do not have a verified source for our shipping or returns policy right now. Please contact support for details.' },
      { type: 'handoff', email: settings.supportEmail || null },
    ]
  }

  return [
    { type: 'message', text: `Shipping: ${shippingInfo}\n\nReturns: ${returnsPolicy}` },
  ]
}
