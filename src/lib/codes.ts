const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 chars, no look-alikes

/** 10 chars x 5 bits = 50 bits of entropy, so order pages can't be guessed. */
export function newOrderCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  return Array.from(bytes, (b) => ALPHABET[b % 32]).join('')
}
