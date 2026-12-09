# Shop Mode

Point your phone at a supermarket price tag, see what it costs in the crypto you hold, build a basket, and pay the shop's QR at the till.

Built for the **Long Tail** hackathon (CoinGecko API × Solana Mobile, Seeker track).

> Status: in development. Sections below are filled in as features land.

## Repository layout

| Folder | What it is |
| --- | --- |
| `app/` | Native Android app (Expo development build), scaffolded from the official Solana Mobile `expo-kit-wallet` template |
| `server/` | Small Vercel backend. The only place the CoinGecko API key lives; the app never ships a key |

## How CoinGecko API is used

All market data comes from CoinGecko through `server/`:

| Server route | CoinGecko endpoint | Purpose in the app |
| --- | --- | --- |
| `GET /api/rates` | `/simple/price` | Local-currency price tag → USDC value, for 20+ fiat currencies |
| `GET /api/prices` | `/onchain/simple/networks/solana/token_price/{addresses}` | Live price, 24h change and pool depth of each Solana token the shopper can spend |

_More routes (wallet holdings and PnL, liquidity, history) are added as the matching features ship._

CoinGecko data is attributed on every screen that shows it.

## How Solana Mobile is used

- Wallet connect, sign-in and transaction signing through **Mobile Wallet Adapter** (`@wallet-ui/react-native-kit`, `@solana/kit`).
- Checkout pays a **Solana Pay** request scanned at the till.

## Setup

Requirements: Node 22+, pnpm, JDK 17, Android SDK. Check with `npx solana-mobile@latest doctor`.

```bash
# server
cd server
pnpm install
cp .env.example .env   # add your CoinGecko key here, never commit it
pnpm test

# app
cd ../app
pnpm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL to your deployed server
pnpm test
pnpm android           # development build; Expo Go does not support Mobile Wallet Adapter
```

## Tests

```bash
cd app && pnpm test      # price-tag reader, QR readers, conversion maths
cd server && pnpm test   # routes with a mocked CoinGecko
```

The price detector is also tested against text read from real shelf photos (`app/src/features/scan/fixtures`).

To run the whole chain against live CoinGecko data, start the server (`cd server && pnpm dev`, which reads `server/.env`) and then:

```bash
cd app && LIVE_E2E=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:3001 pnpm test
```

## Releasing

The server deploys to Vercel from `master`. Building, signing and publishing the Android app to the Solana dApp Store is covered in [app/RELEASING.md](app/RELEASING.md).
