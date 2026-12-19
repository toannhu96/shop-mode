import { useStore } from '@nanostores/react'
import { useCameraPermissions } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { useIsFocused, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { fiatToToken, formatTokenAmount } from '@/features/pricing/convert'
import { formatFiat } from '@/features/pricing/format-fiat'
import type { ParsedPrice } from '@/features/pricing/parse-price'
import { DEFAULT_TOKENS, type DisplayToken } from '@/features/pricing/tokens'
import { useLocalCurrency } from '@/features/pricing/use-local-currency'
import { useMarket } from '@/features/pricing/use-market'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

import { addToBasket, basketTotals, removeLastFromBasket, rereadBasket } from './basket'
import { layoutChips } from './chip-layout'
import { layoutChips } from './chip-layout'
import { $basket } from './basket-store'
import { LiveScannerView } from './live-scanner-view'
import type { Size } from './map-frame'
import { BasketBar } from './ui/basket-bar'
import { CurrencyPicker } from './ui/currency-picker'
import { CHIP_GAP, CHIP_HEIGHT, CHIP_MAX_WIDTH, EDGE_MARGIN, PriceChip } from './ui/price-chip'
import { ScanReticle } from './ui/scan-reticle'
import { ScanTopBar } from './ui/scan-top-bar'
import { ScanUiPermission } from './ui/scan-ui-permission'
import { TokenSwitch } from './ui/token-switch'
import { useLiveDetections } from './use-live-detections'

const MINTS = DEFAULT_TOKENS.map((token) => token.mint)

export function ScanFeatureEntry() {
  const [permission, requestPermission] = useCameraPermissions()

  if (!permission) return <View style={styles.camera} />
  if (!permission.granted) {
    return <ScanUiPermission canAskAgain={permission.canAskAgain} onRequest={() => void requestPermission()} />
  }
  return <ScanCamera />
}

function ScanCamera() {
  const insets = useSafeAreaInsets()
  const isFocused = useIsFocused()
  const [viewSize, setViewSize] = useState<Size>({ width: 0, height: 0 })
  const [isTorchOn, setIsTorchOn] = useState(false)
  const [token, setToken] = useState<DisplayToken>(DEFAULT_TOKENS[0])
  const basket = useStore($basket)
  const router = useRouter()

  const { chosenCurrency, chooseCurrency, currency } = useLocalCurrency()
  const [isPickingCurrency, setIsPickingCurrency] = useState(false)
  const { fiatPerUsdc, usdByMint, isUnavailable } = useMarket(MINTS)
  const [hasScannerError, setHasScannerError] = useState(false)
  const live = useLiveDetections({ defaultCurrency: currency, viewSize })
  // Chips belong to what the camera sees right now; none are shown while the camera is off.
  const detections = isFocused ? live.detections : []
  // Where the bottom panel starts, so no chip is drawn behind it.
  const [panelTop, setPanelTop] = useState<number | null>(null)
  // One tag can print several prices close together; each chip gets its own space between the top
  // bar and the bottom panel.
  const chipSpots = layoutChips(detections, {
    chipHeight: CHIP_HEIGHT,
    chipWidth: CHIP_MAX_WIDTH,
    edgeMargin: EDGE_MARGIN,
    gap: CHIP_GAP,
    maxBottom: (panelTop ?? viewSize.height) - CHIP_GAP,
    minTop: insets.top + space.sm + MIN_TOUCH_TARGET + CHIP_GAP,
    viewWidth: viewSize.width,
  })

  // The currency can be corrected, by hand or by a late location fix, after items were added.
  useEffect(() => {
    $basket.set(rereadBasket($basket.get(), currency))
  }, [currency])

  const onChooseCurrency = (next: string | null) => {
    chooseCurrency(next)
    live.clear()
    setIsPickingCurrency(false)
  }

  const onLayout = ({ nativeEvent }: LayoutChangeEvent) =>
    setViewSize({ height: nativeEvent.layout.height, width: nativeEvent.layout.width })

  /** The amount in the chosen token, without its symbol; null while rates are unavailable. */
  const toTokenAmount = (amount: number, fiatCurrency: string): string | null => {
    const tokenUsd = usdByMint.get(token.mint)
    if (!fiatPerUsdc || tokenUsd === undefined) return null
    const converted = fiatToToken({ amount, currency: fiatCurrency, fiatPerUsdc, tokenUsd })
    return converted === null ? null : formatTokenAmount(converted)
  }

  const onAdd = (price: ParsedPrice) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    $basket.set(addToBasket($basket.get(), price))
  }

  const notices = [
    ...(isUnavailable ? ['Live prices offline'] : []),
    ...(hasScannerError ? ['Camera is not available'] : []),
  ]
  // A shop prices in one currency, so the first total is the basket; others would be stray reads.
  const [total] = basketTotals(basket)
  const tokenTotal = total ? toTokenAmount(total.amount, total.currency) : null

  return (
    <View onLayout={onLayout} style={styles.camera}>
      {/* The camera is dark whatever the app theme, so the clock and battery must be light here. */}
      {isFocused ? <StatusBar style="light" /> : null}
      <LiveScannerView
        enableTorch={isTorchOn}
        isActive={isFocused}
        onScannerError={({ nativeEvent }) => {
          console.warn('[scan] camera error', nativeEvent.message)
          setHasScannerError(true)
        }}
        onTextRecognized={({ nativeEvent }) => {
          setHasScannerError(false)
          live.onFrame(nativeEvent)
        }}
        style={StyleSheet.absoluteFill}
      />

      {detections.length === 0 ? <ScanReticle /> : null}

      {detections.map(({ id, price, box }) => (
        <PriceChip
          box={box}
          fiatLabel={formatFiat(price.amount, price.currency)}
          key={id}
          onPress={() => onAdd(price)}
          spot={chipSpots.get(id) ?? { left: box.x, top: box.y + box.height + CHIP_GAP }}
          tokenAmount={toTokenAmount(price.amount, price.currency)}
          tokenSymbol={token.symbol}
        />
      ))}

      <ScanTopBar
        currency={currency}
        isTorchOn={isTorchOn}
        notices={notices}
        onPickCurrency={() => setIsPickingCurrency(true)}
        onToggleTorch={() => setIsTorchOn((current) => !current)}
        topInset={insets.top}
      />

      <CurrencyPicker
        chosenCurrency={chosenCurrency}
        isOpen={isPickingCurrency}
        onChoose={onChooseCurrency}
        onClose={() => setIsPickingCurrency(false)}
      />

      <View onLayout={({ nativeEvent }) => setPanelTop(nativeEvent.layout.y)} style={styles.panel}>
        {total ? (
          <BasketBar
            fiatTotal={formatFiat(total.amount, total.currency)}
            itemCount={basket.length}
            onClear={() => $basket.set([])}
            onPay={() => router.push('/checkout')}
            onUndo={() => $basket.set(removeLastFromBasket($basket.get()))}
            tokenTotal={tokenTotal ? `${tokenTotal} ${token.symbol}` : null}
          />
        ) : null}
        <Text accessibilityLiveRegion="polite" style={styles.hint}>
          {detections.length === 0 ? 'Point at a price tag' : 'Tap a price to add it to your basket'}
        </Text>
        <TokenSwitch onSelect={setToken} selectedMint={token.mint} tokens={DEFAULT_TOKENS} />
        <Text style={styles.attribution}>Price data by CoinGecko</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  attribution: { color: color.onCameraMuted, fontSize: type.size.caption, textAlign: 'center' },
  camera: { backgroundColor: color.cameraChrome, flex: 1 },
  hint: { color: color.onCamera, fontSize: type.size.body, textAlign: 'center' },
  panel: {
    backgroundColor: color.cameraPanel,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    bottom: 0,
    gap: space.md,
    left: 0,
    paddingBottom: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    position: 'absolute',
    right: 0,
  },
})
