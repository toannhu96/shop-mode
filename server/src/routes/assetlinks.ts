/**
 * Digital Asset Links for the Android app, served at /.well-known/assetlinks.json (see vercel.json).
 *
 * Wallets check this before authorizing Shop Mode over Mobile Wallet Adapter. Solana Mobile's
 * verifier rejects any Content-Type other than exactly `application/json`, and Vercel's static
 * hosting appends `; charset=utf-8`, so this is a function rather than a file in public/.
 * The verifier also times out after 1 s, so the response is cached at the edge.
 */
const ANDROID_PACKAGE = 'app.shopmode.android'
/** SHA-256 of the dApp Store release key (see app/RELEASING.md). */
const RELEASE_KEY_SHA256 =
  'D7:DA:2B:D5:84:7E:3B:E6:D9:78:21:A2:2D:54:AD:E4:99:CE:78:6C:EC:D7:11:1B:21:26:B6:E1:6A:C0:7C:4E'
const EDGE_CACHE_SECONDS = 86_400

const statements = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: ANDROID_PACKAGE,
      sha256_cert_fingerprints: [RELEASE_KEY_SHA256],
    },
  },
] as const

const body = JSON.stringify(statements)

export function assetLinksHandler(): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'cache-control': `public, max-age=3600, s-maxage=${EDGE_CACHE_SECONDS}`,
      'access-control-allow-origin': '*',
    },
  })
}
