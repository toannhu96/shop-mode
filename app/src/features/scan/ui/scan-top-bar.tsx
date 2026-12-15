import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { flagForCurrency } from '@/features/pricing/currency-flag'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface ScanTopBarProps {
  readonly currency: string
  /** The currency is only a guess from the phone's settings; ask the shopper to check it. */
  readonly isCurrencyUnconfirmed: boolean
  readonly onPressCurrency: () => void
  readonly isTorchOn: boolean
  readonly onToggleTorch: () => void
  /** Problems the shopper should know about, e.g. "Live prices offline". */
  readonly notices: readonly string[]
  readonly topInset: number
}

const ICON_SIZE = 22

/** What the camera is reading in, the torch, and anything that has gone wrong. */
export function ScanTopBar({
  currency,
  isCurrencyUnconfirmed,
  onPressCurrency,
  isTorchOn,
  onToggleTorch,
  notices,
  topInset,
}: ScanTopBarProps) {
  const flag = flagForCurrency(currency)

  return (
    <View pointerEvents="box-none" style={[styles.bar, { paddingTop: topInset + space.sm }]}>
      <View style={styles.row}>
        <Pressable
          accessibilityHint="Changes the currency the price tags are read in"
          accessibilityLabel={`Reading prices in ${currency}${isCurrencyUnconfirmed ? ', not confirmed' : ''}`}
          accessibilityRole="button"
          onPress={onPressCurrency}
          style={({ pressed }) => [
            styles.currency,
            isCurrencyUnconfirmed && styles.currencyUnconfirmed,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.currencyCaption}>{isCurrencyUnconfirmed ? 'Check currency' : 'Prices in'}</Text>
          {flag ? <Text style={styles.flag}>{flag}</Text> : null}
          <Text style={styles.currencyCode}>{currency}</Text>
          <Ionicons color={color.onCameraMuted} name="chevron-down" size={14} />
        </Pressable>
        <Pressable
          accessibilityLabel="Torch"
          accessibilityRole="switch"
          accessibilityState={{ checked: isTorchOn }}
          onPress={onToggleTorch}
          style={({ pressed }) => [styles.torch, isTorchOn && styles.torchOn, pressed && styles.pressed]}
        >
          <Ionicons
            color={isTorchOn ? color.highlightInk : color.onCamera}
            name={isTorchOn ? 'flashlight' : 'flashlight-outline'}
            size={ICON_SIZE}
          />
        </Pressable>
      </View>
      {notices.map((notice) => (
        <View accessibilityLiveRegion="polite" key={notice} style={styles.notice}>
          <Ionicons color={color.highlight} name="alert-circle" size={16} />
          <Text style={styles.noticeLabel}>{notice}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { gap: space.sm, left: 0, paddingHorizontal: space.lg, position: 'absolute', right: 0, top: 0 },
  currency: {
    alignItems: 'center',
    backgroundColor: color.cameraPanel,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  currencyCaption: { color: color.onCameraMuted, fontSize: type.size.caption },
  currencyCode: { color: color.onCamera, fontFamily: type.mono, fontSize: type.size.body, fontWeight: '700' },
  currencyUnconfirmed: { borderColor: color.highlight, borderWidth: 1 },
  flag: { fontSize: type.size.body },
  notice: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: color.cameraPanel,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  noticeLabel: { color: color.onCamera, fontSize: type.size.caption },
  pressed: { opacity: 0.8 },
  row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  torch: {
    alignItems: 'center',
    backgroundColor: color.cameraPanel,
    borderRadius: radius.pill,
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
  torchOn: { backgroundColor: color.highlight },
})
