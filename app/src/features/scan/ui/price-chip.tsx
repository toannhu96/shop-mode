import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated'

import { TokenIcon } from '@/features/pricing/ui/token-icon'
import { MIN_TOUCH_TARGET, color, motion, radius, space, type } from '@/styles/tokens'

import type { ChipSpot } from '../chip-layout'
import type { ViewBox } from '../map-frame'

interface PriceChipProps {
  readonly box: ViewBox
  /** Where the chip goes, from `layoutChips`, so chips of nearby prices never overlap. */
  readonly spot: ChipSpot
  readonly fiatLabel: string
  /** Converted amount without its symbol, or null while rates are unavailable. */
  readonly tokenAmount: string | null
  readonly tokenSymbol: string
  readonly onPress: () => void
}

export const CHIP_MAX_WIDTH = 220
export const CHIP_HEIGHT = MIN_TOUCH_TARGET
export const CHIP_GAP = space.xs
export const EDGE_MARGIN = space.sm
const POINTER_SIZE = 10
const TOKEN_ICON_SIZE = 22
const ADD_ICON_SIZE = 18

/** A yellow tag pinned under a price the camera found. Tap to add it to the basket. */
export function PriceChip({ box, spot, fiatLabel, tokenAmount, tokenSymbol, onPress }: PriceChipProps) {
  const { left, top } = spot
  // The pointer stays on the price even when the chip itself was nudged in from the edge.
  const pointerLeft = Math.min(Math.max(box.x - left + space.md, space.md), CHIP_MAX_WIDTH - space.xl)
  const spoken = tokenAmount ? `${fiatLabel}, about ${tokenAmount} ${tokenSymbol}` : fiatLabel

  return (
    <Animated.View
      entering={ZoomIn.duration(motion.fast)}
      exiting={FadeOut.duration(motion.fast)}
      style={[styles.anchor, { left, top }]}
    >
      <View style={[styles.pointer, { left: pointerLeft }]} />
      <Pressable
        accessibilityHint="Adds this price to your basket"
        accessibilityLabel={`Price ${spoken}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
      >
        {tokenAmount ? <TokenIcon size={TOKEN_ICON_SIZE} symbol={tokenSymbol} /> : null}
        <View style={styles.labels}>
          <Text numberOfLines={1} style={styles.primary}>
            {tokenAmount ? `${tokenAmount} ${tokenSymbol}` : fiatLabel}
          </Text>
          {tokenAmount ? (
            <Text numberOfLines={1} style={styles.secondary}>
              {fiatLabel}
            </Text>
          ) : null}
        </View>
        <View style={styles.add}>
          <Ionicons color={color.highlight} name="add" size={ADD_ICON_SIZE} />
        </View>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  add: {
    alignItems: 'center',
    backgroundColor: color.highlightInk,
    borderRadius: radius.pill,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  anchor: { maxWidth: CHIP_MAX_WIDTH, position: 'absolute' },
  chip: {
    alignItems: 'center',
    backgroundColor: color.highlight,
    borderRadius: radius.chip,
    elevation: 6,
    flexDirection: 'row',
    gap: space.sm,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  labels: { flexShrink: 1 },
  pointer: {
    backgroundColor: color.highlight,
    height: POINTER_SIZE,
    position: 'absolute',
    top: -POINTER_SIZE / 2,
    transform: [{ rotate: '45deg' }],
    width: POINTER_SIZE,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  primary: { color: color.highlightInk, fontFamily: type.mono, fontSize: type.size.chip, fontWeight: '700' },
  secondary: { color: color.highlightInk, fontFamily: type.mono, fontSize: type.size.caption, opacity: 0.72 },
})
