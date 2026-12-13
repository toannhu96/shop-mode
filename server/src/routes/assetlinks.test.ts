import { describe, expect, it } from 'vitest'

import { assetLinksHandler } from './assetlinks.js'

describe('assetLinksHandler', () => {
  it('sends exactly application/json, which the Solana Mobile verifier requires', async () => {
    const response = assetLinksHandler()

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/json')
  })

  it('lets the CDN cache the document so the 1 s wallet fetch is served from the edge', () => {
    expect(assetLinksHandler().headers.get('cache-control')).toMatch(/s-maxage=\d+/)
  })

  it('pins the Android package to the release key in the colon-separated form', async () => {
    const [statement] = await assetLinksHandler().json()

    expect(statement.relation).toEqual(['delegate_permission/common.handle_all_urls'])
    expect(statement.target.namespace).toBe('android_app')
    expect(statement.target.package_name).toBe('app.shopmode.android')
    expect(statement.target.sha256_cert_fingerprints).toEqual([
      'D7:DA:2B:D5:84:7E:3B:E6:D9:78:21:A2:2D:54:AD:E4:99:CE:78:6C:EC:D7:11:1B:21:26:B6:E1:6A:C0:7C:4E',
    ])
  })
})
