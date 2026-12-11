// Rate limiter de ventana deslizante en cliente (complementa el rate limit de servidor en Supabase).
// Por defecto: máximo 20 peticiones por minuto por usuario/acción.

const DEFAULT_LIMIT = 20
const DEFAULT_WINDOW_MS = 60 * 1000
const buckets = new Map()

export function assertRateLimit(bucketKey, limit = DEFAULT_LIMIT, windowMs = DEFAULT_WINDOW_MS, now = Date.now()) {
  const hits = (buckets.get(bucketKey) || []).filter((ts) => now - ts < windowMs)
  if (hits.length >= limit) {
    buckets.set(bucketKey, hits)
    const err = new Error('Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.')
    err.code = 'RATE_LIMIT'
    throw err
  }
  hits.push(now)
  buckets.set(bucketKey, hits)
}

export function resetRateLimits() {
  buckets.clear()
}
