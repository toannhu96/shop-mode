/** Used only when a build has no server address; release builds always set one. */
const FALLBACK_ORIGIN = 'https://shop-mode-server.vercel.app'

/**
 * The https origin wallets see as Shop Mode. It is the price server's origin, because that server
 * also serves /.well-known/assetlinks.json and icon.png, which wallets check against this app.
 * Moving the server to a domain the project owns (wallets can flag shared hosting subdomains such
 * as *.vercel.app as a scam site) then needs only a new EXPO_PUBLIC_API_URL at build time.
 */
export function walletIdentityUri(apiUrl: string | undefined): string {
  if (!apiUrl) return FALLBACK_ORIGIN
  try {
    const url = new URL(apiUrl)
    return url.protocol === 'https:' ? url.origin : FALLBACK_ORIGIN
  } catch {
    return FALLBACK_ORIGIN
  }
}

/** Shared hosting suffixes that wallet security checks are known to flag. */
const PLATFORM_SUFFIXES = ['.vercel.app', '.netlify.app', '.pages.dev', '.onrender.com', '.herokuapp.com']

/** True when the origin is a platform-provided subdomain rather than a domain the project owns. */
export function isPlatformSubdomain(origin: string): boolean {
  const host = new URL(origin).hostname
  return PLATFORM_SUFFIXES.some((suffix) => host.endsWith(suffix))
}
