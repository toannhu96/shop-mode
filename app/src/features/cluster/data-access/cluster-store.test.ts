import { describe, expect, it } from 'vitest'

import { createClusterStore } from './cluster-store'
import type { SyncCache } from './sync-cache'

function memoryCache(initial?: unknown): SyncCache<unknown> {
  let value = initial
  return {
    clear: () => {
      value = undefined
    },
    get: () => value,
    set: (next: unknown) => {
      value = next
    },
  }
}

describe('createClusterStore', () => {
  it('starts a fresh install on Mainnet', () => {
    const store = createClusterStore({ cache: memoryCache() })

    expect(store.$clusterId.get()).toBe('solana:mainnet')
    expect(store.$cluster.get().id).toBe('solana:mainnet')
  })

  it('ships Mainnet enabled with the public RPC endpoint', () => {
    const store = createClusterStore({ cache: memoryCache() })
    const mainnet = store.$clusters.get().find((cluster) => cluster.id === 'solana:mainnet')

    expect(mainnet?.isEnabled).toBe(true)
    expect(mainnet?.url).toBe('https://api.mainnet-beta.solana.com')
  })

  it('keeps a cluster the user already picked', () => {
    const store = createClusterStore({ cache: memoryCache({ clusterId: 'solana:devnet' }) })

    expect(store.$clusterId.get()).toBe('solana:devnet')
  })

  it('fills in the Mainnet URL for installs that saved it while it was blank', () => {
    const saved = {
      clusterId: 'solana:devnet',
      clusters: [
        { id: 'solana:devnet', url: 'https://api.devnet.solana.com' },
        { id: 'solana:mainnet', url: '' },
      ],
    }
    const store = createClusterStore({ cache: memoryCache(saved) })

    expect(() => store.setCluster('solana:mainnet' as never)).not.toThrow()
    expect(store.$clusterId.get()).toBe('solana:mainnet')
  })

  it('resets to Mainnet', () => {
    const store = createClusterStore({ cache: memoryCache({ clusterId: 'solana:devnet' }) })

    store.resetClusters()

    expect(store.$clusterId.get()).toBe('solana:mainnet')
  })
})
