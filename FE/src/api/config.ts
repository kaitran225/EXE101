/** Empty = same-origin (web via nginx). Set VITE_API_BASE_URL for Capacitor / mobile builds. */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''

/**
 * OAuth issuer origin. Prefer VITE_AUTH_ISSUER, else API_BASE, else localhost in Vite dev,
 * else same-origin (empty) for production web.
 */
export const AUTH_ISSUER =
  (import.meta.env.VITE_AUTH_ISSUER as string | undefined)?.replace(/\/$/, '') ||
  API_BASE ||
  (import.meta.env.DEV ? 'http://localhost:8880' : '')

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${normalized}`
}

export function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(input), init)
}

/** STOMP/WebSocket URL for `/ws` (or custom path). */
export function wsUrl(path = '/ws'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (API_BASE) {
    const base = new URL(API_BASE)
    const protocol = base.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${protocol}//${base.host}${normalized}`
  }
  const isViteLocal = import.meta.env.DEV && window.location.hostname === 'localhost'
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = isViteLocal ? 'localhost:8881' : window.location.host
  return `${protocol}//${host}${normalized}`
}
