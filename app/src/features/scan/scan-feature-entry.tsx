import { useCameraPermissions } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { useIsFocused } from 'expo-router'
import { useState } from 'react'
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { fiatToToken, formatTokenAmount } from '@/features/pricing/convert'
import { formatFiat } from '@/features/pricing/format-fiat'
import type { ParsedPrice } from '@/features/pricing/parse-price'
import { DEFAULT_TOKENS, type DisplayToken } from '@/features/pricing/tokens'
import { useLocalCurrency } from '@/features/pricing/use-local-currency'
import { useMarket } from '@/features/pricing/use-market'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

import { LiveScannerView } from './live-scanner-view'
import type { Size } from './map-frame'
import { PriceChip } from './ui/price-chip'
import { ScanUiPermission } from './ui/scan-ui-permission'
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
  const [basket, setBasket] = useState<readonly ParsedPrice[]>([])

  const { currency } = useLocalCurrency()
  const { fiatPerUsdc, usdByMint, isUnavailable } = useMarket(MINTS)
  const [hasScannerError, setHasScannerError] = useState(false)
  const live = useLiveDetections({ defaultCurrency: currency, viewSize })
  // Chips belong to what the camera sees right now; none are shown while the camera is off.
  const detections = isFocused ? live.detections : []

  const onLayout = ({ nativeEvent }: LayoutChangeEvent) =>
    setViewSize({ height: nativeEvent.layout.height, width: nativeEvent.layout.width })

  const toTokenLabel = (price: ParsedPrice): string | null => {
    const tokenUsd = usdByMint.get(token.mint)
    if (!fiatPerUsdc || tokenUsd === undefined) return null
    const amount = fiatToToken({ amount: price.amount, currency: price.currency, fiatPerUsdc, tokenUsd })
    return amount === null ? null : `${formatTokenAmount(amount)} ${token.symbol}`
  }

  const addToBasket = (price: ParsedPrice) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setBasket((current) => [...current, price])
  }

  return (
    <View onLayout={onLayout} style={styles.camera}>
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

      {detections.map(({ id, price, box }) => (
        <PriceChip
          box={box}
          fiatLabel={formatFiat(price.amount, price.currency)}
          key={id}
          onPress={() => addToBasket(price)}
          tokenLabel={toTokenLabel(price)}
        />
      ))}

      <View style={[styles.topBar, { paddingTop: insets.top + space.sm }]}>
        <Text style={styles.pill}>{currency}</Text>
        {isUnavailable ? <Text style={styles.pill}>Live prices offline</Text> : null}
        {hasScannerError ? <Text style={styles.pill}>Camera is not available</Text> : null}
      </View>

      <View style={styles.bottomBar}>
        <Text style={styles.hint}>
          {detections.length === 0 ? 'Point at a price tag' : 'Tap a price to add it'}
          {basket.length > 0 ? `  ·  ${basket.length} in basket` : ''}
        </Text>
        <View style={styles.rail}>
          {DEFAULT_TOKENS.map((option) => (
            <RailButton
              isSelected={option.mint === token.mint}
              key={option.mint}
              label={option.symbol}
              onPress={() => setToken(option)}
            />
          ))}
          <RailButton isSelected={isTorchOn} label="Torch" onPress={() => setIsTorchOn((current) => !current)} />
        </View>
        <Text style={styles.attribution}>Price data by CoinGecko</Text>
      </View>
    </View>
  )
}

interface RailButtonProps {
  readonly isSelected: boolean
  readonly label: string
  readonly onPress: () => void
}

function RailButton({ isSelected, label, onPress }: RailButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={[styles.railButton, isSelected && styles.railButtonSelected]}
    >
      <Text style={[styles.railLabel, isSelected && styles.railLabelSelected]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  attribution: { color: color.onCamera, fontSize: type.size.caption, opacity: 0.7, textAlign: 'center' },
  bottomBar: {
    backgroundColor: color.cameraScrim,
    bottom: 0,
    gap: space.md,
    left: 0,
    padding: space.lg,
    position: 'absolute',
    right: 0,
  },
  camera: { backgroundColor: color.cameraChrome, flex: 1 },
  hint: { color: color.onCamera, fontSize: type.size.body, textAlign: 'center' },
  pill: {
    backgroundColor: color.cameraScrim,
    borderRadius: radius.pill,
    color: color.onCamera,
    fontFamily: type.mono,
    fontSize: type.size.caption,
    overflow: 'hidden',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  rail: { flexDirection: 'row', gap: space.sm, justifyContent: 'center' },
  railButton: {
    alignItems: 'center',
    borderColor: color.onCamera,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 80,
    paddingHorizontal: space.lg,
  },
  railButtonSelected: { backgroundColor: color.highlight, borderColor: color.highlight },
  railLabel: { color: color.onCamera, fontFamily: type.mono, fontSize: type.size.body, fontWeight: '700' },
  railLabelSelected: { color: color.highlightInk },
  topBar: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, left: 0, padding: space.lg, position: 'absolute', right: 0 },
})
