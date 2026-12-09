import { Pressable, StyleSheet, Text, View } from 'react-native'

import type { DisplayToken } from '@/features/pricing/tokens'
import { TokenIcon } from '@/features/pricing/ui/token-icon'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface TokenSwitchProps {
  readonly tokens: readonly DisplayToken[]
  readonly selectedMint: string
  readonly onSelect: (token: DisplayToken) => void
}

/** Picks which token the prices are shown in. One is always selected. */
export function TokenSwitch({ tokens, selectedMint, onSelect }: TokenSwitchProps) {
  return (
    <View accessibilityLabel="Show prices in" accessibilityRole="radiogroup" style={styles.track}>
      {tokens.map((token) => {
        const isSelected = token.mint === selectedMint
        return (
          <Pressable
            accessibilityLabel={token.symbol}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            key={token.mint}
            onPress={() => onSelect(token)}
            style={({ pressed }) => [styles.option, isSelected && styles.optionSelected, pressed && styles.pressed]}
          >
            <TokenIcon symbol={token.symbol} />
            <Text style={[styles.label, isSelected && styles.labelSelected]}>{token.symbol}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { color: color.onCamera, fontFamily: type.mono, fontSize: type.size.body, fontWeight: '700' },
  labelSelected: { color: color.highlightInk },
  option: {
    alignItems: 'center',
    borderRadius: radius.pill,
    flex: 1,
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
  },
  optionSelected: { backgroundColor: color.highlight },
  pressed: { opacity: 0.8 },
  track: {
    borderColor: color.cameraHairline,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
  },
})
