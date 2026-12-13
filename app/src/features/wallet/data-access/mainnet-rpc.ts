import { createSolanaRpc } from '@solana/kit'

import { MAINNET_RPC_URL } from '@/features/cluster/data-access/cluster-store'

// .skr domains and Seeker Genesis Tokens live on mainnet no matter which cluster the app targets.
export const mainnetRpc = createSolanaRpc(MAINNET_RPC_URL)
