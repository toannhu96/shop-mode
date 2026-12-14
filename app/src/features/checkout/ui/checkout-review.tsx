import { useMutation, useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { formatTokenAmount, tokenToFiat } from '@/features/pricing/convert'
import { formatFiat } from '@/features/pricing/format-fiat'
import { useMarket } from '@/features/pricing/use-market'
import type { BasketTotal } from '@/features/scan/basket'
import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

import { type PaymentResult, executePayment, loadPaymentToken } from '../execute-payment'
import { resolvePaymentAmount } from '../payment-amount'
import { describePaymentToken } from '../payment-token'
import type { SolanaPayTransfer } from '../parse-solana-pay'

interface CheckoutReviewProps {
  readonly request: SolanaPayTransfer
  /** What the shopper scanned, in the shop's currency; null if the basket is empty. */
  readonly basketTotal: BasketTotal | null
  readonly localCurrency: string
  readonly onPaid: (result: PaymentResult, summary: string) => void
  readonly onCancel: () => void
}

const SOL_DECIMALS = 9
const shortAddress = (value: string) => `${value.slice(0, 4)}…${value.slice(-4)}`

/** The till's request, priced with CoinGecko, ready to sign in the wallet. */
export function CheckoutReview({ request, basketTotal, localCurrency, onPaid, onCancel }: CheckoutReviewProps) {
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const tokenInfo = describePaymentToken(request.splToken)
  const { fiatPerUsdc, usdByMint, isUnavailable } = useMarket([tokenInfo.priceMint])
  const token = useQuery({
    queryKey: ['payment-token', cluster.id, request.splToken],
    queryFn: () => loadPaymentToken(client, request.splToken),
  })

  const decimals = token.data?.kind === 'spl' ? token.data.decimals : SOL_DECIMALS
  const tokenUsd = usdByMint.get(tokenInfo.priceMint) ?? null
  const payment = resolvePaymentAmount({
    requested: request.amount,
    basket: basketTotal,
    decimals,
    fiatPerUsdc,
    tokenUsd,
  })
  const fiatCurrency = basketTotal?.currency ?? localCurrency
  const fiatValue =
    payment && fiatPerUsdc && tokenUsd !== null
      ? tokenToFiat({ tokenAmount: Number(payment.amount), tokenUsd, currency: fiatCurrency, fiatPerUsdc })
      : null
  const amountLabel = payment ? `${formatTokenAmount(Number(payment.amount))} ${tokenInfo.symbol}` : null

  const pay = useMutation({
    mutationFn: async () => {
      if (!wallet.account || !token.data || !payment) throw new Error('Not ready to pay yet.')
      return executePayment({
        payer: wallet.account.address,
        client,
        getTransactionSigner: wallet.getTransactionSigner,
        request,
        token: token.data,
        amount: payment.amount,
      })
    },
    onSuccess: (result) => onPaid(result, `${payment?.amount} ${tokenInfo.symbol}`),
  })

  const problem =
    (token.error as Error | null)?.message ??
    (!payment
      ? request.amount === null && !basketTotal
        ? 'This code has no amount. Add items to your basket first.'
        : 'Live prices are unavailable, so the amount cannot be worked out.'
      : null)

  return (
    <View style={styles.sheet}>
      <Text style={styles.caption}>Pay {request.label ?? shortAddress(request.recipient)}</Text>
      <Text accessibilityRole="header" style={styles.amount}>
        {amountLabel ?? '—'}
      </Text>
      {fiatValue !== null ? (
        <Text style={styles.detail}>≈ {formatFiat(fiatValue, fiatCurrency)} at live prices</Text>
      ) : null}
      {payment?.source === 'basket' ? (
        <Text style={styles.detail}>Your basket total, converted to {tokenInfo.symbol}</Text>
      ) : basketTotal ? (
        <Text style={styles.detail}>Your basket: {formatFiat(basketTotal.amount, basketTotal.currency)}</Text>
      ) : null}
      {request.message ? <Text style={styles.detail}>“{request.message}”</Text> : null}
      <Text style={styles.detail}>
        To {shortAddress(request.recipient)} · on {cluster.label}
      </Text>
      {problem || isUnavailable ? <Text style={styles.problem}>{problem ?? 'Live prices offline'}</Text> : null}
      {pay.error ? <Text style={styles.problem}>{pay.error.message}</Text> : null}

      {wallet.account ? (
        <Pressable
          accessibilityRole="button"
          disabled={!payment || !token.data || pay.isPending}
          onPress={() => pay.mutate()}
          style={({ pressed }) => [
            styles.primary,
            (!payment || !token.data) && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          {pay.isPending ? (
            <ActivityIndicator color={color.highlightInk} />
          ) : (
            <Text style={styles.primaryLabel}>{amountLabel ? `Pay ${amountLabel}` : 'Pay'}</Text>
          )}
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => void wallet.connect()}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryLabel}>Connect wallet to pay</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={onCancel} style={styles.secondary}>
        <Text style={styles.secondaryLabel}>Scan a different code</Text>
      </Pressable>
      <Text style={styles.attribution}>Price data by CoinGecko</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  amount: { color: color.ink, fontFamily: type.mono, fontSize: type.size.total, fontWeight: '700' },
  attribution: { color: color.inkMuted, fontSize: type.size.caption, textAlign: 'center' },
  caption: { color: color.inkMuted, fontSize: type.size.body },
  detail: { color: color.ink, fontSize: type.size.body },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.75 },
  primary: {
    alignItems: 'center',
    backgroundColor: color.highlight,
    borderRadius: radius.pill,
    justifyContent: 'center',
    marginTop: space.md,
    minHeight: MIN_TOUCH_TARGET + space.sm,
  },
  primaryLabel: { color: color.highlightInk, fontSize: type.size.chip, fontWeight: '700' },
  problem: { color: color.down, fontSize: type.size.body },
  secondary: { alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH_TARGET },
  secondaryLabel: { color: color.ink, fontSize: type.size.body, textDecorationLine: 'underline' },
  sheet: {
    backgroundColor: color.paper,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    gap: space.sm,
    padding: space.xl,
  },
})
