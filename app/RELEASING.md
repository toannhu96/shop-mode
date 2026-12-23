# Releasing Shop Mode to the Solana dApp Store

How to build, sign and publish the Android app. Based on the Solana Mobile docs
(https://docs.solanamobile.com/dapp-store/intro), read December 2026; check them again before a
release, since the portal and its requirements change.

The store takes a **signed APK** (never an `.aab`) through the Publisher Portal at
https://publish.solanamobile.com. A first release goes to human review, typically 3–4 business
days; updates typically 1–2.

## Two things that can never be replaced

- **The release keystore.** Every update must be signed with the same key as the first release.
  Lose it and the app can never be updated; leak it and anyone can ship as you. Keep it, and its
  passwords, outside this repository (it is public) and back it up.
- **The publisher wallet.** It holds the App NFT and must approve every future release. Use a
  wallet made only for publishing this app.

If Shop Mode is ever published on Google Play too, use a different key there.

## Where things stand

| Requirement | Status |
| --- | --- |
| Package name `app.shopmode.android` | Set in `app.json`; can never change once listed |
| Version `1.0.0`, versionCode `1` | Set in `app.json` |
| APK supports `arm64-v8a`, at most 2 GB | Release build is arm64-v8a only, about 67 MB |
| Signed with a release key, not the debug key | **To do:** create the keystore (below). Until then release builds are debug-signed and will be rejected |
| Mobile Wallet Adapter survives minification | Keep rules added by `plugins/with-dapp-store-release.js`; **still to test** a wallet connection on a release build |
| 512×512 icon, no transparency | `assets/store/icon-512.png` |
| 1200×600 banner | `assets/store/banner-1200x600.png` |
| 4–8 screenshots, all the same size, 9:16 portrait recommended, ≥1080 px | **To do** |
| Public website about the app or you | **To do** |
| Terms of service and privacy policy, each on its own public HTTPS page | **To do** |
| KYC (individual) or KYB (company) approved | **To do**, in the portal |

Listing text limits: name at most 25 characters, short description at most 50. Suggested short
description: "Shelf prices in the crypto you hold".

### What the privacy policy has to cover

The publisher policy requires disclosing what user data the app touches. For Shop Mode:

- **Camera:** frames are read on the phone to find price text; nothing is recorded or uploaded.
- **Approximate location:** used once to pick the local currency; not sent anywhere by the app.
  The app asks only for coarse location, which matters: precise location counts as "regulated
  data" under the policy.
- **Network requests:** token prices and exchange rates come from the Shop Mode server, which
  calls CoinGecko. Say what that server logs, if anything.
- **Wallet:** the app sees your public address when you connect; it never holds keys or funds.
- There are no accounts, so the policy's account-deletion rule has nothing to apply to; say so.

## One-time setup

1. **Create the release keystore**, outside the repository. You run this, and you choose where the
   file lives (a password manager or secrets store is better than a plain folder):

   ```bash
   keytool -genkey -v -keystore /path/outside/repo/shop-mode.keystore -alias shop-mode \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

   Then tell Gradle where it is, in `~/.gradle/gradle.properties` (your home folder, not
   `android/gradle.properties`, which is in the repo):

   ```properties
   shopModeKeystorePath=/path/outside/repo/shop-mode.keystore
   shopModeKeystorePwd=...
   shopModeKeyPwd=...
   ```

   CI can set `SHOP_MODE_KEYSTORE_PATH`, `SHOP_MODE_KEYSTORE_PWD` and `SHOP_MODE_KEY_PWD` instead.
   `plugins/with-dapp-store-release.js` wires these into every `expo prebuild`, so nothing in
   `android/` needs editing by hand.

2. **Create the publisher wallet.** To publish from the command line later, the wallet has to
   exist as a keypair file first; generate it yourself, without printing the seed phrase:

   ```bash
   solana-keygen new --silent --outfile ~/.config/solana/shop-mode-publisher.json
   ```

   Import that file into a browser wallet (Phantom, Solflare) to use in the portal, back the file
   up, and fund it: the portal quotes around 0.2 SOL for fees and storage, and the CLI wants at
   least 0.016 SOL per release. If you will only ever use the portal, a fresh browser wallet is
   enough.

3. **Put the website, terms and privacy policy online** on public HTTPS pages. Broken or private
   links are the most common rejection reason.

4. **Register in the portal** (https://publish.solanamobile.com): sign up, create the publisher
   profile (individual or organisation, name, website), pass KYC/KYB, connect the publisher
   wallet, then add the dApp with package name `app.shopmode.android`, the links, icon, banner,
   screenshots and descriptions. Press **Save** and approve the transaction: that mints the App
   NFT. "Save and continue later" does not, and the first release cannot be published until it
   exists.

## Serve the app from a domain you own

Wallets show the app's identity origin when they ask you to sign, and their scam checks can flag
shared hosting subdomains such as `*.vercel.app`. The dApp Store rejected 1.1.2 for this. The
identity origin is the price server's origin (`EXPO_PUBLIC_API_URL`, see
`src/features/core/data-access/wallet-identity.ts`), so moving it takes no code change:

1. Pick a subdomain of a domain you own, for example `shopmode.<your domain>`.
2. In Vercel, add it to the `shop-mode-server` project (Settings, Domains). Vercel shows the DNS
   record to create, usually a CNAME to `cname.vercel-dns.com`; add it where the domain's DNS lives.
   Wait until Vercel shows the domain as valid and its certificate is issued.
3. Check that these load on the new domain: `/.well-known/assetlinks.json`, `/icon.png` and
   `/api/rates`.
4. Build with `EXPO_PUBLIC_API_URL=https://<new domain>` (step 2 of each release below).
5. In the publisher portal, update any website, privacy or terms links that still point at
   `vercel.app`.
6. Keep `shop-mode-server.vercel.app` working, because older installs still call it.

## Each release

1. **Bump the version** in `app.json`: `expo.version` (what users see) and
   `expo.android.versionCode` (must be higher than the last release). Not needed for the first
   release.

2. **Build**, from `app/`:

   ```bash
   pnpm test
   CI=1 pnpm expo prebuild -p android --no-install
   ```

   ```bash
   (cd android && NODE_ENV=production EXPO_PUBLIC_API_URL=https://YOUR-SHOP-MODE-DOMAIN \
     ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a)
   ```

   Gradle needs JDK 17 or newer (`JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home`
   on this Mac). The APK is `android/app/build/outputs/apk/release/app-release.apk`.

3. **Check the signature** before uploading:

   ```bash
   "$ANDROID_HOME"/build-tools/37.0.0/apksigner verify --print-certs android/app/build/outputs/apk/release/app-release.apk
   ```

   The certificate must be your release key. `CN=Android Debug` means the keystore settings were
   not picked up; do not upload it. Record the SHA-256 digest from the first release and compare it
   on every update: a different digest means a different key, and the store will refuse it.

   Release key, recorded at 1.0.0 (versionCode 1):

   ```text
   DN:      CN=Toan Nhu, OU=Mermail, O=Mermail, L=Ho Chi Minh, ST=Ho Chi Minh, C=VN
   SHA-256: d7da2bd5847e3be6d97821a22d54ade499ce786cecd7111b2126b6e16ac07c4e
   ```

4. **Test the release APK on a phone**, including connecting a wallet: minification problems only
   show up in a release build.

5. **Publish**, either way:

   - **Portal:** Releases → New Version → upload the APK → fill in What's New → Submit, and approve
     every wallet request (skipping one leaves the submission incomplete).
   - **CLI** (version 1.0.1 or newer; needs an API key from Dashboard → Settings → API keys in
     `DAPP_STORE_API_KEY`):

     ```bash
     npm install -g @solana-mobile/dapp-store-cli@latest
     dapp-store --apk-file android/app/build/outputs/apk/release/app-release.apk \
       --keypair ~/.config/solana/shop-mode-publisher.json \
       --whats-new "Initial release" --verbose
     ```

     The portal finds the app from the APK's package name. When scripting retries, pass the same
     `--idempotency-key` each time or a retry can publish twice. If a run dies mid-way without
     "Failed publication release cleaned up", continue it with
     `dapp-store resume --release-id <id> --keypair <path>`.

6. **Wait for review.** The result arrives by email from
   publishersupport@dappstore.solanamobile.com. After 5 business days with no answer, open an App
   Review Inquiry ticket in `#dev-answers` on the Solana Mobile Discord (get the Developer role in
   `#developer` first).

Changing only the listing (text, images) in **Store Listing** also creates a release with the same
APK and goes through review; to ship listing changes with a new APK, keep them as a draft and
submit a new version.

## Sources

- Build and sign an APK: https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk
- Submit a new app: https://docs.solanamobile.com/dapp-store/submit-new-app
- Submit an update: https://docs.solanamobile.com/dapp-store/submit-an-update
- Listing page guidelines: https://docs.solanamobile.com/dapp-store/listing-page-guidelines
- Publishing CLI: https://docs.solanamobile.com/dapp-store/publishing-cli
- Publisher policy: https://solanamobile.com/publisher-policy-web
- Support: https://docs.solanamobile.com/dapp-store/support
