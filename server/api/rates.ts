import { runtimeDeps } from '../src/lib/runtime.js'
import { createRatesHandler } from '../src/routes/rates.js'

export const GET = createRatesHandler(runtimeDeps)
