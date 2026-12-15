import Ionicons from '@expo/vector-icons/Ionicons'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { CURRENCIES } from '@/features/pricing/currencies'
import { flagForCurrency } from '@/features/pricing/currency-flag'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface CurrencyPickerProps {
  readonly isVisible: boolean
  /** The shopper's own pick, or null when the app works it out. */
  readonly chosen: string | null
  /** What the app would use without a pick. */
  readonly automaticCurrency: string
  readonly onChoose: (code: string | null) => void
  readonly onClose: () => void
}

const CODES = [...CURRENCIES.map((spec) => spec.code)].sort()

/** Lets the shopper say which currency the shop's tags are in, e.g. when "$" means Australian dollars. */
export function CurrencyPicker({ isVisible, chosen, automaticCurrency, onChoose, onClose }: CurrencyPickerProps) {
  const pick = (code: string | null) => {
    onChoose(code)
    onClose()
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={isVisible}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.scrim} />
      <View style={styles.sheet}>
        <Text style={styles.title}>Prices on the tags are in</Text>
        <ScrollView contentContainerStyle={styles.list}>
          <Row
            caption={`Automatic (${automaticCurrency})`}
            isSelected={chosen === null}
            label="Use my location"
            onPress={() => pick(null)}
          />
          {CODES.map((code) => (
            <Row
              caption={code}
              flag={flagForCurrency(code)}
              isSelected={chosen === code}
              key={code}
              onPress={() => pick(code)}
            />
          ))}
        </ScrollView>
      </View>
    </Modal>
  )
}

interface RowProps {
  readonly caption: string
  readonly flag?: string | null
  readonly label?: string
  readonly isSelected: boolean
  readonly onPress: () => void
}

function Row({ caption, flag, label, isSelected, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, isSelected && styles.rowSelected, pressed && styles.pressed]}
    >
      {flag ? <Text style={styles.flag}>{flag}</Text> : null}
      <View style={styles.rowText}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <Text style={label ? styles.caption : styles.code}>{caption}</Text>
      </View>
      {isSelected ? <Ionicons color={color.ink} name="checkmark" size={20} /> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  caption: { color: color.inkMuted, fontSize: type.size.caption },
  code: { color: color.ink, fontFamily: type.mono, fontSize: type.size.body, fontWeight: '700' },
  flag: { fontSize: type.size.body },
  label: { color: color.ink, fontSize: type.size.body, fontWeight: '600' },
  list: { gap: space.xs, paddingBottom: space.xl },
  pressed: { opacity: 0.8 },
  row: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: space.md,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: space.md,
  },
  rowSelected: { backgroundColor: color.highlight },
  rowText: { flex: 1 },
  scrim: { backgroundColor: color.cameraScrim, flex: 1 },
  sheet: {
    backgroundColor: color.paper,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    maxHeight: '70%',
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
  },
  title: { color: color.ink, fontSize: type.size.title, fontWeight: '700', marginBottom: space.md },
})
