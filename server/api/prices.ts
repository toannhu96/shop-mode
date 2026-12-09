import { runtimeDeps } from '../src/lib/runtime.js'
import { createPricesHandler } from '../src/routes/prices.js'

export const GET = createPricesHandler(runtimeDeps)
