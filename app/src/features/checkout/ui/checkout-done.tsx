import Ionicons from '@expo/vector-icons/Ionicons'
import { getExplorerUrl } from '@wallet-ui/react-native-kit'
import * as Linking from 'expo-linking'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

import type { PaymentResult } from '../execute-payment'

interface CheckoutDoneProps {
  readonly result: PaymentResult
  /** What was paid, e.g. "0.0123 SOL". */
  readonly summary: string
  readonly onDone: () => void
}

/** The receipt: what went out, and a link to see it onchain. */
export function CheckoutDone({ result, summary, onDone }: CheckoutDoneProps) {
  const { cluster } = useAppCluster()
  const explorerUrl = getExplorerUrl({
    network: { id: cluster.id, url: cluster.url },
    path: `/tx/${result.signature}`,
    provider: 'solana',
  })

  return (
    <View style={styles.sheet}>
      <Ionicons color={result.isConfirmed ? color.up : color.inkMuted} name="checkmark-circle" size={56} />
      <Text accessibilityRole="header" style={styles.title}>
        {result.isConfirmed ? 'Paid' : 'Sent'}
      </Text>
      <Text style={styles.amount}>{summary}</Text>
      <Text style={styles.detail}>
        {result.isConfirmed
          ? `Confirmed on ${cluster.label}. Show this screen at the till.`
          : `Sent on ${cluster.label}; the network has not confirmed it yet.`}
      </Text>
      <Text selectable style={styles.signature}>
        {result.signature}
      </Text>
      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(explorerUrl)} style={styles.secondary}>
        <Text style={styles.secondaryLabel}>View on Solana Explorer</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onDone}
        style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
      >
        <Text style={styles.primaryLabel}>Done</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  amount: { color: color.ink, fontFamily: type.mono, fontSize: type.size.total, fontWeight: '700' },
  detail: { color: color.ink, fontSize: type.size.body, textAlign: 'center' },
  pressed: { opacity: 0.75 },
  primary: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: color.highlight,
    borderRadius: radius.pill,
    justifyContent: 'center',
    marginTop: space.md,
    minHeight: MIN_TOUCH_TARGET + space.sm,
  },
  primaryLabel: { color: color.highlightInk, fontSize: type.size.chip, fontWeight: '700' },
  secondary: { alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH_TARGET },
  secondaryLabel: { color: color.ink, fontSize: type.size.body, textDecorationLine: 'underline' },
  sheet: {
    alignItems: 'center',
    backgroundColor: color.paper,
    flex: 1,
    gap: space.sm,
    justifyContent: 'center',
    padding: space.xl,
  },
  signature: { color: color.inkMuted, fontFamily: type.mono, fontSize: type.size.caption, textAlign: 'center' },
  title: { color: color.ink, fontSize: type.size.title, fontWeight: '700' },
})
