/**
 * Release setup for the Solana dApp Store, re-applied on every `expo prebuild`
 * (android/ is generated, so hand edits there do not survive).
 *
 * 1. Signing: when the release keystore is configured, the release build is signed with it.
 *    The path and passwords come from ~/.gradle/gradle.properties or the environment, never
 *    from this repository:
 *      shopModeKeystorePath / SHOP_MODE_KEYSTORE_PATH   absolute path, outside the repo
 *      shopModeKeystorePwd  / SHOP_MODE_KEYSTORE_PWD
 *      shopModeKeyAlias     / SHOP_MODE_KEY_ALIAS       (defaults to "shop-mode")
 *      shopModeKeyPwd       / SHOP_MODE_KEY_PWD
 *    When it is not configured, release builds stay debug-signed so they can still be
 *    installed for testing. Always check the certificate before uploading (see RELEASING.md).
 *
 * 2. Minification: release builds run R8, which renames classes that Mobile Wallet Adapter
 *    reaches by reflection. These keep rules stop wallet connections failing in release only.
 */
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins')
const fs = require('node:fs')
const path = require('node:path')

const MARKER = '// shop-mode: dApp Store release signing'

const SIGNING_CONFIG = `
        ${MARKER}
        dappStore {
            def keystorePath = findProperty('shopModeKeystorePath') ?: System.getenv('SHOP_MODE_KEYSTORE_PATH')
            if (keystorePath) {
                storeFile file(keystorePath)
                storePassword findProperty('shopModeKeystorePwd') ?: System.getenv('SHOP_MODE_KEYSTORE_PWD')
                keyAlias findProperty('shopModeKeyAlias') ?: System.getenv('SHOP_MODE_KEY_ALIAS') ?: 'shop-mode'
                keyPassword findProperty('shopModeKeyPwd') ?: System.getenv('SHOP_MODE_KEY_PWD')
            }
        }`

const RELEASE_SIGNING =
  "signingConfig((findProperty('shopModeKeystorePath') ?: System.getenv('SHOP_MODE_KEYSTORE_PATH')) ? signingConfigs.dappStore : signingConfigs.debug)"

const PROGUARD_MARKER = '# shop-mode: Mobile Wallet Adapter'
const PROGUARD_RULES = `
${PROGUARD_MARKER}
-keep class com.solana.mobilewalletadapter.** { *; }
-keep class com.solanamobile.** { *; }
`

function addSigning(gradle) {
  if (gradle.includes(MARKER)) return gradle
  const withConfig = gradle.replace(/signingConfigs\s*\{/, (match) => `${match}${SIGNING_CONFIG}`)
  // Only the release block's signing line changes; debug keeps the debug keystore.
  const releaseBlock = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/
  if (!releaseBlock.test(withConfig)) {
    throw new Error('with-dapp-store-release: could not find the release signingConfig in app/build.gradle')
  }
  return withConfig.replace(releaseBlock, `$1${RELEASE_SIGNING}`)
}

const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('with-dapp-store-release: expected a Groovy app/build.gradle')
    }
    mod.modResults.contents = addSigning(mod.modResults.contents)
    return mod
  })

const withWalletKeepRules = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      const file = path.join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro')
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
      if (!current.includes(PROGUARD_MARKER)) fs.writeFileSync(file, current + PROGUARD_RULES)
      return mod
    },
  ])

module.exports = (config) => withWalletKeepRules(withReleaseSigning(config))
