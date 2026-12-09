import { Pressable, StyleSheet, Text } from 'react-native'

import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

import type { ViewBox } from '../map-frame'

interface PriceChipProps {
  readonly box: ViewBox
  readonly fiatLabel: string
  /** Converted amount, or null while rates are unavailable. */
  readonly tokenLabel: string | null
  readonly onPress: () => void
}

/** A yellow tag pinned to a price the camera found. Tap to add it to the basket. */
export function PriceChip({ box, fiatLabel, tokenLabel, onPress }: PriceChipProps) {
  const hitSlop = Math.max(0, (MIN_TOUCH_TARGET - box.height) / 2)

  return (
    <Pressable
      accessibilityHint="Adds this price to your basket"
      accessibilityLabel={tokenLabel ? `Price ${fiatLabel}, ${tokenLabel}` : `Price ${fiatLabel}`}
      accessibilityRole="button"
      hitSlop={hitSlop}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, { left: box.x, top: box.y + box.height }, pressed && styles.pressed]}
    >
      <Text style={styles.token}>{tokenLabel ?? fiatLabel}</Text>
      {tokenLabel ? <Text style={styles.fiat}>{fiatLabel}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  chip: {
    backgroundColor: color.highlight,
    borderRadius: radius.chip,
    elevation: 4,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    position: 'absolute',
  },
  fiat: { color: color.highlightInk, fontFamily: type.mono, fontSize: type.size.caption, opacity: 0.7 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  token: { color: color.highlightInk, fontFamily: type.mono, fontSize: type.size.chip, fontWeight: '700' },
})
