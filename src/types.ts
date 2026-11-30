export type Bindings = {
  DB: D1Database
  ADMIN_PASSWORD: string
  SESSION_SECRET: string
  STORE_NAME?: string
  CURRENCY?: string
}

export type AppEnv = { Bindings: Bindings }

export type Product = {
  id: number
  slug: string
  name: string
  description: string
  price_cents: number
  image: string
  stock: number
  active: number
  created_at: string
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
