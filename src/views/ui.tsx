import type { FC } from 'hono/jsx'
import type { CatalogProduct } from '../types'
import type { MotionSetting } from '../lib/settings'
import { catalogNo, imageUrl, isNew, isOnSale, money } from '../lib/format'

const ARCH_PALETTES = 5

/** Concentric half-circle "sunrise" behind product art. Colours come from .arch-N in CSS. */
export const Arch: FC<{ n: number }> = ({ n }) => (
  <svg class={`arch arch-${n % ARCH_PALETTES}`} viewBox="0 0 128 64" aria-hidden="true">
    <path class="l1" d="M0 64 A64 64 0 0 1 128 64 Z" />
    <path class="l2" d="M16 64 A48 48 0 0 1 112 64 Z" />
    <path class="l3" d="M32 64 A32 32 0 0 1 96 64 Z" />
  </svg>
)

/** One badge per product, most important first. */
export function badgeFor(p: CatalogProduct, lowStockAt = 5, newDays = 30): { label: string; tone: string } | null {
  if (p.stock <= 0) return { label: 'sold out', tone: 'dark' }
  if (isOnSale(p)) return { label: 'sale', tone: 'dark' }
  if (lowStockAt > 0 && p.stock <= lowStockAt) return { label: 'low stock', tone: 'teal' }
  if (isNew(p.created_at, newDays)) return { label: 'new', tone: 'orange' }
  return null
}

export const ProductCard: FC<{
  p: CatalogProduct
  currency: string
  lowStockAt?: number
  newDays?: number
  dragAndDrop?: boolean
  decorativeArches?: MotionSetting
}> = ({ p, currency, lowStockAt, newDays, dragAndDrop = true, decorativeArches = 'on' }) => {
  const badge = badgeFor(p, lowStockAt, newDays)
  // Arches are static decoration, so "client" means show them.
  const showArches = decorativeArches !== 'off'
  return (
    <article
      class="pcard"
      data-product-id={String(p.id)}
      data-product-name={p.name}
      data-product-image={imageUrl(p.image)}
      draggable={p.stock > 0 && dragAndDrop === true ? 'true' : undefined}
    >
      <a class="pcard-link" href={`/products/${p.slug}`} aria-label={`View ${p.name}`} draggable="false">
        <span class="no">{catalogNo(p.id)}</span>
        {badge && <span class={`tag tag-${badge.tone}`}>{badge.label}</span>}
        {dragAndDrop === true && <span class="drag-handle" aria-hidden="true">⠿</span>}
        <div class="thumb">
          {showArches && <Arch n={p.id} />}
          <img src={imageUrl(p.image)} alt="" loading="lazy" width="128" height="128" draggable="false" />
        </div>
        <div class="pname">{p.name}</div>
        <div class="prices">
          <span class="price-pill">{money(p.price_cents, currency)}</span>
          {isOnSale(p) && <s class="was">{money(p.compare_at_cents as number, currency)}</s>}
        </div>
      </a>
      {p.stock > 0 && (
        <form method="post" action="/cart/add" class="card-add" data-add-form>
          <input type="hidden" name="id" value={String(p.id)} />
          <input type="hidden" name="qty" value="1" />
          <button type="submit" aria-label={`Add ${p.name} to bag`}>add to bag</button>
        </form>
      )}
    </article>
  )
}

export const Perks: FC<{ perks: readonly { text: string; tone: string }[] }> = ({ perks }) => (
  <ul class="perks">
    {perks.map((p) => (
      <li class={`perk perk-${p.tone}`}>{p.text}</li>
    ))}
  </ul>
)
