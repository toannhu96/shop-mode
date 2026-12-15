# Shop Mode

Point your phone at a supermarket price tag, see what it costs in the crypto you hold, build a basket, and pay the shop's Solana Pay QR at the till from your own wallet.

Built for the **Long Tail** hackathon (CoinGecko API × Solana Mobile, Seeker track). Native Android app (Expo), scaffolded from the official Solana Mobile `expo-kit-wallet` template.

**[Download the APK (v1.1.1)](https://github.com/toannhu96/shop-mode/releases/download/v1.1.1/shop-mode-1.1.1.apk)** · v1.1.1 is in review on the Solana dApp Store.

| Scan a shelf | Build a basket | Connect a wallet |
| --- | --- | --- |
| <img src="app/assets/store/screenshots/01-scan-sol.png" width="240" alt="Price tags on a shelf with their price in SOL"> | <img src="app/assets/store/screenshots/03-basket.png" width="240" alt="Basket total in USDC and local currency"> | <img src="app/assets/store/screenshots/04-wallet.png" width="240" alt="Wallet tab connected through Mobile Wallet Adapter"> |

## What it does

1. **Scan.** The camera reads price tags on-device (ML Kit text recognition, nothing uploaded) and puts each price's value in SOL or USDC on top of the tag, live as you move. The shop's currency comes from your location or time zone, so a "$" tag in Sydney converts at the AUD rate; tap **Prices in** to change it by hand.
2. **Basket.** Tap a price to add it. The basket keeps a running total in the shop's currency and in your token.
3. **Pay.** Tap **Pay**, scan the till's Solana Pay QR. If the till left the amount open, Shop Mode fills in your basket total converted to the token the till asks for, at live CoinGecko prices. You review it, your wallet signs over Mobile Wallet Adapter, and you get a confirmed receipt with an explorer link. Bank QRs (VietQR, PromptPay…) are recognised and declined with a clear message rather than mispaid.

It only makes sense on a phone: the camera is the input, and the wallet is the phone's own.

## How CoinGecko API is used

All market data comes from CoinGecko through `server/`, a small Vercel backend that holds the API key. **No key ships in the APK.**

| Server route | CoinGecko endpoint | Used for |
| --- | --- | --- |
| `GET /api/rates` | `/simple/price` (USDC against 20+ fiat currencies) | Turning a shelf price in VND, THB, EUR… into USDC, and a payment back into local money |
| `GET /api/prices` | `/onchain/simple/networks/solana/token_price/{addresses}` | Live USD price, 24h change and pool reserve of each Solana token: SOL and USDC on the shelf, and **any SPL token a till asks for** at checkout |

- Prices refresh every 6 s while scanning; fiat rates every 60 s. Responses are cached at the edge (`s-maxage`, `stale-while-revalidate`).
- Checkout uses the same data in reverse: basket total (fiat) → USDC → the till's token, rounded **up** to the token's decimals so the shop is never underpaid, and the final amount is shown back in local money before you sign.
- "Price data by CoinGecko" is shown on every screen that shows a price.

## How Solana Mobile is used

- **Mobile Wallet Adapter** (`@wallet-ui/react-native-kit`): connect, and sign-and-send of the checkout payment. Tested with Backpack and Phantom on a real phone.
- **Solana Pay transfer requests** (`app/src/features/checkout`): parses `solana:` QR codes (recipient, amount, `spl-token`, `reference`, `label`, `message`, `memo`), builds a SOL `transfer` or SPL `transferChecked` (creating the shop's token account idempotently if needed), adds the references as read-only keys per the spec, and waits for confirmation.
- **dApp Store ready**: release-signed APK, Digital Asset Links at `/.well-known/assetlinks.json` so wallets can verify the app's identity, and v1.1.1 is in review on the Solana dApp Store, with the feedback on v1.1.0 fixed.
- **Seeker**: the wallet card shows the owner's `.skr` domain and a Seeker Genesis Token badge (from the template's SKR and SGT helpers, which read mainnet).

### Try the payment flow (devnet)

1. In the app, open **Wallet**, set the network (top right) to **Devnet**, and connect a wallet holding some devnet SOL (`solana airdrop 1 <address> --url devnet` or faucet.solana.com).
2. Scan a few price tags (a photo of a shelf on a screen works) and tap them into the basket.
3. Tap **Pay** and scan one of the demo till codes below from your screen:

| Open amount (fills in your basket total) | Fixed 0.01 SOL |
| --- | --- |
| <img src="docs/demo-till/open-amount-sol.png" width="200" alt="Demo till QR, open amount"> | <img src="docs/demo-till/fixed-0.01-sol.png" width="200" alt="Demo till QR, 0.01 SOL"> |

The demo till is a throwaway devnet address; nothing on mainnet.

## Built during the hackathon

Everything in this repo was built from 9 December 2026, inside the hackathon window, starting from `npx solana-mobile@latest create` (expo-kit-wallet template).

## Repository layout

| Folder | What it is |
| --- | --- |
| `app/` | Native Android app (Expo development build) |
| `server/` | Vercel backend: CoinGecko proxy and the app's Digital Asset Links |
| `docs/` | Demo till QR codes and README images |

## Setup

Requirements: Node 22+, pnpm, JDK 17, Android SDK. Check with `npx solana-mobile@latest doctor`.

```bash
# server
cd server
pnpm install
cp .env.example .env   # add your CoinGecko key here, never commit it
pnpm test
pnpm dev               # serves http://127.0.0.1:3001

# app
cd ../app
pnpm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL to your server
pnpm test
pnpm android           # development build; Expo Go does not support Mobile Wallet Adapter
```

## Tests

```bash
cd app && pnpm test      # price-tag reader, QR readers, conversion maths, payment amounts and instructions
cd server && pnpm test   # routes with a mocked CoinGecko, asset links
```

The price detector is also tested against text read from real shelf photos (`app/src/features/scan/fixtures`). To run the whole chain against live CoinGecko data, start the server and then:

```bash
cd app && LIVE_E2E=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:3001 pnpm test
```

## Releasing

The server deploys to Vercel from `master`. Building, signing and publishing the Android app to the Solana dApp Store is covered in [app/RELEASING.md](app/RELEASING.md).
