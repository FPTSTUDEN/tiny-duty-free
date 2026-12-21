import type { Bindings } from '../types'
import { getConfig, str } from './format'

export const CURRENCIES = ['USD', 'VND', 'EUR', 'GBP', 'JPY', 'AUD', 'SGD'] as const
export const PAGE_SIZES = [6, 9, 12, 18, 24] as const
export const MOTION_SETTINGS = ['off', 'client', 'on'] as const
export type MotionSetting = (typeof MOTION_SETTINGS)[number]

export type ShopSettings = {
  storeName: string
  airport: string
  est: string
  currency: string
  supportEmail: string
  shippingInfo: string
  returnsPolicy: string
  productsPerPage: number
  lowStockThreshold: number
  newProductDays: number
  phoneRequired: boolean
  orderNotesEnabled: boolean
  physicalCart: boolean
  dragAndDrop: boolean
  animations: MotionSetting
  hoverMotion: MotionSetting
  decorativeArches: MotionSetting
}

export type SettingsFormValues = Omit<ShopSettings, 'productsPerPage' | 'lowStockThreshold' | 'newProductDays'> & {
  productsPerPage: string
  lowStockThreshold: string
  newProductDays: string
}

export function defaultSettings(env: Bindings): ShopSettings {
  return {
    ...getConfig(env),
    supportEmail: '',
    shippingInfo: '',
    returnsPolicy: '',
    productsPerPage: 12,
    lowStockThreshold: 5,
    newProductDays: 30,
    phoneRequired: false,
    orderNotesEnabled: true,
    physicalCart: true,
    dragAndDrop: true,
    animations: 'on',
    hoverMotion: 'on',
    decorativeArches: 'on',
  }
}

export function settingsToFormValues(settings: ShopSettings): SettingsFormValues {
  return {
    ...settings,
    productsPerPage: String(settings.productsPerPage),
    lowStockThreshold: String(settings.lowStockThreshold),
    newProductDays: String(settings.newProductDays),
  }
}

let cache: { at: number; settings: ShopSettings } | null = null
const TTL_MS = 60_000

function integerInRange(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value)) return null
  const number = Number(value)
  return number >= min && number <= max ? number : null
}

/** Read the small key/value table and ignore invalid or unknown stored values. */
export async function loadSettings(db: D1Database, env: Bindings): Promise<ShopSettings> {
  const defaults = defaultSettings(env)
  if (cache && Date.now() - cache.at < TTL_MS) return cache.settings

  let rows: { key: string; value: string }[]
  try {
    const result = await db.prepare('SELECT key, value FROM shop_settings').all<{ key: string; value: string }>()
    rows = result.results
  } catch (error) {
    // A not-yet-migrated existing shop keeps its environment-based behavior.
    if (error instanceof Error && /no such table/i.test(error.message)) return defaults
    throw error
  }

  const settings = { ...defaults }
  for (const { key, value } of rows) {
    switch (key) {
      case 'storeName': if (value) settings.storeName = value.slice(0, 80); break
      case 'airport': settings.airport = value.slice(0, 12); break
      case 'est': settings.est = value.slice(0, 4); break
      case 'currency': if ((CURRENCIES as readonly string[]).includes(value)) settings.currency = value; break
      case 'supportEmail': settings.supportEmail = value.slice(0, 200); break
      case 'shippingInfo': settings.shippingInfo = value.slice(0, 500); break
      case 'returnsPolicy': settings.returnsPolicy = value.slice(0, 500); break
      case 'productsPerPage': {
        const parsed = Number(value)
        if ((PAGE_SIZES as readonly number[]).includes(parsed)) settings.productsPerPage = parsed
        break
      }
      case 'lowStockThreshold': {
        const parsed = integerInRange(value, 0, 100)
        if (parsed !== null) settings.lowStockThreshold = parsed
        break
      }
      case 'newProductDays': {
        const parsed = integerInRange(value, 0, 365)
        if (parsed !== null) settings.newProductDays = parsed
        break
      }
      case 'phoneRequired': settings.phoneRequired = value === '1'; break
      case 'orderNotesEnabled': settings.orderNotesEnabled = value === '1'; break
      case 'physicalCart': settings.physicalCart = value === '1'; break
      case 'dragAndDrop': settings.dragAndDrop = value === '1'; break
      case 'animations': settings.animations = parseMotionSetting(value); break
      case 'hoverMotion': settings.hoverMotion = parseMotionSetting(value); break
      case 'decorativeArches': settings.decorativeArches = parseMotionSetting(value); break
    }
  }
  if (!settings.physicalCart) settings.dragAndDrop = false

  cache = { at: Date.now(), settings }
  return settings
}

export function parseMotionSetting(value: unknown): MotionSetting {
  if (
    value === 'off' ||
    value === 'client' ||
    value === 'on'
  ) return value
  return 'on'
}

export function parseSettingsForm(body: Record<string, unknown>) {
  const values: SettingsFormValues = {
    storeName: str(body.storeName, 80),
    airport: str(body.airport, 12).toUpperCase(),
    est: str(body.est, 4),
    currency: str(body.currency, 3).toUpperCase(),
    supportEmail: str(body.supportEmail, 200),
    shippingInfo: str(body.shippingInfo, 500),
    returnsPolicy: str(body.returnsPolicy, 500),
    productsPerPage: str(body.productsPerPage, 2),
    lowStockThreshold: str(body.lowStockThreshold, 3),
    newProductDays: str(body.newProductDays, 3),
    phoneRequired: body.phoneRequired === '1',
    orderNotesEnabled: body.orderNotesEnabled === '1',
    physicalCart: body.physicalCart === '1',
    dragAndDrop: body.dragAndDrop === '1',
    animations: parseMotionSetting(body.animations),
    hoverMotion: parseMotionSetting(body.hoverMotion),
    decorativeArches: parseMotionSetting(body.decorativeArches),
  }
  const errors: string[] = []
  const pageSize = Number(values.productsPerPage)
  const lowStock = integerInRange(values.lowStockThreshold, 0, 100)
  const newDays = integerInRange(values.newProductDays, 0, 365)

  if (!values.storeName) errors.push('Store name is required.')
  if (values.airport && !/^[A-Z0-9]{2,12}$/.test(values.airport)) errors.push('Airport code must use 2–12 letters or numbers.')
  if (values.est && !/^(18|19|20)\d{2}$/.test(values.est)) errors.push('Founding year must be a four-digit year.')
  if (!(CURRENCIES as readonly string[]).includes(values.currency)) errors.push('Choose a supported currency.')
  if (values.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.supportEmail)) errors.push('Enter a valid support email or leave it empty.')
  if (!(PAGE_SIZES as readonly number[]).includes(pageSize)) errors.push('Choose a valid number of products per page.')
  if (lowStock === null) errors.push('Low-stock threshold must be a whole number from 0 to 100.')
  if (newDays === null) errors.push('New-product window must be a whole number from 0 to 365.')
  const settings: ShopSettings = {
    ...values,
    dragAndDrop: values.physicalCart && values.dragAndDrop,
    productsPerPage: pageSize,
    lowStockThreshold: lowStock ?? 5,
    newProductDays: newDays ?? 30,
  }
  return { values, settings, errors }
}

export async function saveSettings(db: D1Database, settings: ShopSettings): Promise<void> {
  const statements = Object.entries(settings).map(([key, value]) =>
    db.prepare(
      `INSERT INTO shop_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    ).bind(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value)),
  )
  await db.batch(statements)
  cache = null
}
