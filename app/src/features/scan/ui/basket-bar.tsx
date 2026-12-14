import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface BasketBarProps {
  readonly itemCount: number
  /** The basket total in the chosen token, e.g. "0.0412 SOL"; null while rates are unavailable. */
  readonly tokenTotal: string | null
  /** The basket total as printed on the shelf, e.g. "₫32,600". */
  readonly fiatTotal: string
  readonly onUndo: () => void
  readonly onClear: () => void
  /** Open checkout to pay the till. */
  readonly onPay: () => void
}

const ICON_SIZE = 20

/** Running total of what has been tapped so far, with a way to take the last one back. */
export function BasketBar({ itemCount, tokenTotal, fiatTotal, onUndo, onClear, onPay }: BasketBarProps) {
  const itemsLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`

  return (
    <View style={styles.bar}>
      <View
        accessibilityLabel={`Basket: ${itemsLabel}, ${tokenTotal ?? fiatTotal}`}
        accessibilityLiveRegion="polite"
        accessible
        style={styles.totals}
      >
        <Text numberOfLines={1} style={styles.total}>
          {tokenTotal ?? fiatTotal}
        </Text>
        <Text numberOfLines={1} style={styles.detail}>
          {tokenTotal ? `${itemsLabel} · ${fiatTotal}` : itemsLabel}
        </Text>
      </View>
      <Pressable
        accessibilityLabel="Undo last item"
        accessibilityRole="button"
        onPress={onUndo}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Ionicons color={color.highlightInk} name="arrow-undo" size={ICON_SIZE} />
      </Pressable>
      <Pressable
        accessibilityLabel="Empty basket"
        accessibilityRole="button"
        onPress={onClear}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Ionicons color={color.highlightInk} name="trash-outline" size={ICON_SIZE} />
      </Pressable>
      <Pressable
        accessibilityLabel="Pay at the till"
        accessibilityRole="button"
        onPress={onPay}
        style={({ pressed }) => [styles.pay, pressed && styles.pressed]}
      >
        <Ionicons color={color.highlight} name="qr-code" size={ICON_SIZE} />
        <Text style={styles.payLabel}>Pay</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    borderColor: color.highlightInk,
    borderRadius: radius.pill,
    borderWidth: 1,
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
  bar: {
    alignItems: 'center',
    backgroundColor: color.highlight,
    borderRadius: radius.sheet,
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  detail: { color: color.highlightInk, fontSize: type.size.caption, opacity: 0.72 },
  pay: {
    alignItems: 'center',
    backgroundColor: color.highlightInk,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    height: MIN_TOUCH_TARGET,
    paddingHorizontal: space.lg,
  },
  payLabel: { color: color.highlight, fontSize: type.size.chip, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  total: { color: color.highlightInk, fontFamily: type.mono, fontSize: type.size.title, fontWeight: '700' },
  totals: { flex: 1 },
})
