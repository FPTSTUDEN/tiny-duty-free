export type Bindings = {
  DB: D1Database
  AI: Ai
  ADMIN_PASSWORD: string
  SESSION_SECRET: string
  STORE_NAME?: string
  CURRENCY?: string
  AIRPORT_CODE?: string
  EST_YEAR?: string
  MERI_ENABLED?: string
}

export type AppEnv = { Bindings: Bindings }

export type Category = {
  id: number
  slug: string
  name: string
  icon: string
  tone: string
  blurb: string
  sort: number
}

export type Product = {
  id: number
  slug: string
  name: string
  description: string
  price_cents: number
  compare_at_cents: number | null
  image: string
  stock: number
  active: number
  category_id: number | null
  details: string
  created_at: string
}

/** Product row joined with its category, as used by catalog pages. */
export type CatalogProduct = Product & {
  category_name: string | null
  category_slug: string | null
}

export type Order = {
  id: number
  code: string
  name: string
  email: string
  phone: string
  address: string
  note: string
  total_cents: number
  status: string
  created_at: string
}

export type OrderItem = {
  id: number
  order_id: number
  product_id: number
  name: string
  price_cents: number
  qty: number
}

export const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'cancelled'] as const
