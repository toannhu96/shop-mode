import Ionicons from '@expo/vector-icons/Ionicons'
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CURRENCIES } from '@/features/pricing/currencies'
import { flagForCurrency } from '@/features/pricing/currency-flag'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface CurrencyPickerProps {
  readonly isOpen: boolean
  /** The currency picked by hand, or null while it follows the phone's location. */
  readonly chosenCurrency: string | null
  readonly onChoose: (currency: string | null) => void
  readonly onClose: () => void
}

const OPTIONS: readonly (string | null)[] = [null, ...CURRENCIES.map(({ code }) => code).sort()]

/** Lets the shopper correct the shop's currency: a bare "$" on a tag does not say which dollar. */
export function CurrencyPicker({ isOpen, chosenCurrency, onChoose, onClose }: CurrencyPickerProps) {
  const insets = useSafeAreaInsets()

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent transparent visible={isOpen}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <Text accessibilityRole="header" style={styles.title}>
            Shop currency
          </Text>
          <FlatList
            data={OPTIONS}
            keyExtractor={(option) => option ?? 'automatic'}
            renderItem={({ item }) => (
              <CurrencyOption currency={item} isSelected={item === chosenCurrency} onPress={() => onChoose(item)} />
            )}
          />
        </View>
      </View>
    </Modal>
  )
}

interface CurrencyOptionProps {
  readonly currency: string | null
  readonly isSelected: boolean
  readonly onPress: () => void
}

function CurrencyOption({ currency, isSelected, onPress }: CurrencyOptionProps) {
  return (
    <Pressable
      accessibilityLabel={currency ?? 'Automatic, from your location'}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      {currency ? (
        <Text style={styles.flag}>{flagForCurrency(currency)}</Text>
      ) : (
        <Ionicons color={color.onCamera} name="locate" size={22} />
      )}
      <Text style={[styles.label, currency ? styles.code : null]}>{currency ?? 'Automatic'}</Text>
      {isSelected ? <Ionicons color={color.highlight} name="checkmark" size={22} /> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: color.cameraScrim, flex: 1, justifyContent: 'flex-end' },
  code: { fontFamily: type.mono, fontWeight: '700' },
  flag: { fontSize: type.size.title },
  label: { color: color.onCamera, flex: 1, fontSize: type.size.body },
  option: { alignItems: 'center', flexDirection: 'row', gap: space.md, minHeight: MIN_TOUCH_TARGET },
  pressed: { opacity: 0.8 },
  sheet: {
    backgroundColor: color.cameraChrome,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    gap: space.md,
    maxHeight: '70%',
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
  },
  title: { color: color.onCamera, fontSize: type.size.title, fontWeight: '700' },
})
