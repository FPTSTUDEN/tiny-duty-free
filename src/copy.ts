/**
 * Marketing copy lives here so it's easy to edit without touching components.
 * Several of these are claims about shipping, returns and tax. Change them to
 * match what you actually offer before going live.
 */
export const COPY = {
  heroTagline: '& departure lounge',
  heroBlurb: 'souvenirs, travel goods and small luxuries',
  heroCta: 'shop the lounge',
  heroBand: ['FREE SHIPPING OVER $40', 'TAX-FREE*', 'WINGS INCLUDED'],
  perks: [
    { text: 'free shipping over $40', tone: 'teal' },
    { text: 'ships in 1 day', tone: 'mustard' },
    { text: '30-day returns', tone: 'olive' },
  ],
  taxFreeBadge: 'tax-free*',
  footerNote: '*TAX-FREE APPLIES AIRSIDE ONLY',
  shippingTab: [
    'Orders ship within one business day.',
    'Free shipping on orders over $40.',
    'Unused items can be returned within 30 days.',
  ],
} as const
