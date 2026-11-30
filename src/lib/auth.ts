import type { MiddlewareHandler } from 'hono'
import { getSignedCookie, setSignedCookie, deleteCookie } from 'hono/cookie'
import type { Context } from 'hono'
import type { AppEnv } from '../types'

const COOKIE = 'admin'
const SESSION_SECONDS = 60 * 60 * 24 * 7

/** Compare via SHA-256 digests so length and content don't leak through timing. */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ])
  return crypto.subtle.timingSafeEqual(ha, hb)
}

export async function startAdminSession(c: Context<AppEnv>): Promise<void> {
  await setSignedCookie(c, COOKIE, '1', c.env.SESSION_SECRET, {
    path: '/admin',
    httpOnly: true,
    sameSite: 'Strict',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: SESSION_SECONDS,
  })
}

export function endAdminSession(c: Context<AppEnv>): void {
  deleteCookie(c, COOKIE, { path: '/admin' })
}

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const v = await getSignedCookie(c, c.env.SESSION_SECRET, COOKIE)
  if (v !== '1') return c.redirect('/admin/login')
  await next()
}
