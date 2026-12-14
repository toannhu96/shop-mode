import { useStore } from '@nanostores/react'
import { useCameraPermissions } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { useIsFocused, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useLocalCurrency } from '@/features/pricing/use-local-currency'
import { basketTotals } from '@/features/scan/basket'
import { $basket } from '@/features/scan/basket-store'
import { ScanUiPermission } from '@/features/scan/ui/scan-ui-permission'
import { color } from '@/styles/tokens'

import { classifyTillQr } from './classify-till-qr'
import type { PaymentResult } from './execute-payment'
import type { SolanaPayTransfer } from './parse-solana-pay'
import { CheckoutDone } from './ui/checkout-done'
import { CheckoutReview } from './ui/checkout-review'
import { TillScanner } from './ui/till-scanner'

type Stage =
  | { readonly step: 'scan'; readonly notice: string | null }
  | { readonly step: 'review'; readonly request: SolanaPayTransfer }
  | { readonly step: 'done'; readonly result: PaymentResult; readonly summary: string }

const NOTICES = {
  'transaction-request': 'This till uses a Solana Pay transaction request, which Shop Mode cannot pay yet.',
  bank: 'That is a bank transfer QR. Ask the till for its Solana Pay code.',
  unknown: 'That QR is not a payment code.',
} as const

/** Scan the till's QR, review the amount at live prices, and pay from the shopper's own wallet. */
export function CheckoutFeatureEntry() {
  const [permission, requestPermission] = useCameraPermissions()
  if (!permission) return <View style={styles.screen} />
  if (!permission.granted) {
    return <ScanUiPermission canAskAgain={permission.canAskAgain} onRequest={() => void requestPermission()} />
  }
  return <Checkout />
}

function Checkout() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const isFocused = useIsFocused()
  const basket = useStore($basket)
  const { currency } = useLocalCurrency()
  const [stage, setStage] = useState<Stage>({ step: 'scan', notice: null })
  const [basketTotal] = basketTotals(basket)

  const backToShelf = () => {
    setStage({ step: 'scan', notice: null })
    router.navigate('/')
  }

  const onScanned = (text: string) => {
    const qr = classifyTillQr(text)
    if (qr.kind === 'transfer') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setStage({ step: 'review', request: qr.request })
      return
    }
    setStage({ step: 'scan', notice: NOTICES[qr.kind] })
  }

  const onPaid = (result: PaymentResult, summary: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    $basket.set([])
    setStage({ step: 'done', result, summary })
  }

  if (stage.step === 'done') {
    return (
      <View style={[styles.screen, styles.paper, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <CheckoutDone onDone={backToShelf} result={stage.result} summary={stage.summary} />
      </View>
    )
  }

  return (
    <View style={styles.screen}>
      {isFocused ? <StatusBar style="light" /> : null}
      <TillScanner
        isActive={isFocused && stage.step === 'scan'}
        notice={stage.step === 'scan' ? stage.notice : null}
        onClose={backToShelf}
        onScanned={onScanned}
        topInset={insets.top}
      />
      {stage.step === 'review' ? (
        <View style={styles.overlay}>
          <CheckoutReview
            basketTotal={basketTotal ?? null}
            localCurrency={currency}
            onCancel={() => setStage({ step: 'scan', notice: null })}
            onPaid={onPaid}
            request={stage.request}
          />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: color.cameraScrim,
    bottom: 0,
    justifyContent: 'flex-end',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  paper: { backgroundColor: color.paper },
  screen: { backgroundColor: color.cameraChrome, flex: 1 },
})
