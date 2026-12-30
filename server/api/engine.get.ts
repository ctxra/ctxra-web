// Read-only relay that lets the dashboard poll a local Ctxra engine.
//
// The engine binds 127.0.0.1 and sends no CORS headers, so the browser cannot
// call it directly from the site's origin. This route only performs GETs for
// three fixed paths (/health, /metrics, /metrics?format=prometheus) and only
// against loopback, private-network, or explicitly configured hosts.

const PROBE_PATHS: Record<string, string> = {
  health: '/health',
  metrics: '/metrics',
  prometheus: '/metrics?format=prometheus',
}

function isAllowedHost(hostname: string, configuredHost: string): boolean {
  const h = hostname.toLowerCase()
  if (h === configuredHost) return true
  if (h === 'localhost' || h === '0.0.0.0' || h === '::1' || h === '[::1]') return true
  if (/^127\./.test(h)) return true
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true
  if (h.endsWith('.local')) return true
  return false
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const baseRaw = typeof query.base === 'string' ? query.base : ''
  const probe = typeof query.probe === 'string' ? query.probe : ''
  const path = PROBE_PATHS[probe]
  if (!path) {
    throw createError({ statusCode: 400, statusMessage: 'unknown probe' })
  }

  let base: URL
  try {
    base = new URL(baseRaw)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'invalid engine URL' })
  }
  if (base.protocol !== 'http:' && base.protocol !== 'https:') {
    throw createError({ statusCode: 400, statusMessage: 'engine URL must be http or https' })
  }

  const config = useRuntimeConfig()
  let configuredHost = ''
  try {
    configuredHost = new URL(config.public.ctxraEngineUrl as string).hostname.toLowerCase()
  } catch {
    configuredHost = ''
  }
  if (!isAllowedHost(base.hostname, configuredHost)) {
    throw createError({ statusCode: 403, statusMessage: 'engine URL must be on loopback or a private network' })
  }

  // The Rust proxy binds 127.0.0.1 by default; prefer it over a possible ::1 lookup.
  const target = new URL(path, base)
  if (target.hostname === 'localhost') target.hostname = '127.0.0.1'

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 2500)
  try {
    const upstream = await fetch(target, {
      signal: controller.signal,
      headers: { accept: probe === 'prometheus' ? 'text/plain' : 'application/json' },
    })
    const body = await upstream.text()
    setResponseStatus(event, upstream.status)
    setResponseHeader(
      event,
      'content-type',
      upstream.headers.get('content-type') ||
        (probe === 'prometheus' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8'),
    )
    setResponseHeader(event, 'cache-control', 'no-store')
    return body
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError'
    throw createError({
      statusCode: 504,
      statusMessage: aborted ? 'engine timed out' : 'engine unreachable',
    })
  } finally {
    clearTimeout(timer)
  }
})
