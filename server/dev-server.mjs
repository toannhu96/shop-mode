// Local development only: serves the same handlers Vercel runs, from the compiled output in ./dist.
import { createServer } from 'node:http'

import { GET as prices } from './dist/api/prices.js'
import { GET as rates } from './dist/api/rates.js'

const PORT = Number(process.env.PORT ?? 3001)
const ROUTES = { '/api/prices': prices, '/api/rates': rates }

function send(outgoing, status, error) {
  outgoing.writeHead(status, { 'content-type': 'application/json' })
  outgoing.end(JSON.stringify({ success: false, data: null, error }))
}

createServer(async (incoming, outgoing) => {
  try {
    // The Host header is ignored on purpose: this server only ever answers on localhost.
    const url = new URL(incoming.url ?? '/', `http://127.0.0.1:${PORT}`)
    const handler = ROUTES[url.pathname]
    if (incoming.method !== 'GET' || !handler) return send(outgoing, 404, 'Not found')

    const headers = { 'x-forwarded-for': incoming.socket.remoteAddress ?? '' }
    const response = await handler(new Request(url, { headers }))
    outgoing.writeHead(response.status, Object.fromEntries(response.headers))
    outgoing.end(await response.text())
  } catch (error) {
    process.stderr.write(`dev-server: ${error instanceof Error ? error.stack : String(error)}\n`)
    send(outgoing, 500, 'Server error')
  }
}).listen(PORT, '127.0.0.1', () => process.stdout.write(`shop-mode server on http://127.0.0.1:${PORT}\n`))
