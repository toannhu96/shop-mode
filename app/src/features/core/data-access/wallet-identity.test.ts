import { describe, expect, test } from 'vitest'

import { isPlatformSubdomain, walletIdentityUri } from './wallet-identity'

describe('walletIdentityUri', () => {
  test('is the origin of the price server the build points at', () => {
    expect(walletIdentityUri('https://shopmode.example.com')).toBe('https://shopmode.example.com')
    expect(walletIdentityUri('https://shopmode.example.com/')).toBe('https://shopmode.example.com')
  })

  test('drops any path, so wallets look for assetlinks.json at the root', () => {
    expect(walletIdentityUri('https://example.com/shop/api')).toBe('https://example.com')
  })

  test.each([
    ['no address', undefined],
    ['an empty address', ''],
    ['a plain http address', 'http://127.0.0.1:3001'],
    ['something that is not an address', 'shop-mode'],
  ])('falls back to the hosted server for %s', (_label, apiUrl) => {
    expect(walletIdentityUri(apiUrl)).toBe('https://shop-mode-server.vercel.app')
  })
})

describe('isPlatformSubdomain', () => {
  test('flags the shared hosting subdomain the dApp Store reviewer named', () => {
    expect(isPlatformSubdomain('https://shop-mode-server.vercel.app')).toBe(true)
    expect(isPlatformSubdomain('https://shop-mode.pages.dev')).toBe(true)
  })

  test('accepts a domain the project owns', () => {
    expect(isPlatformSubdomain('https://shopmode.example.com')).toBe(false)
  })
})
