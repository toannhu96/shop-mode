import Ionicons from '@expo/vector-icons/Ionicons'
import { CameraView } from 'expo-camera'
import { useRef } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface TillScannerProps {
  readonly isActive: boolean
  readonly topInset: number
  /** Something the shopper should know about the last code, e.g. "That is a bank QR". */
  readonly notice: string | null
  readonly onScanned: (text: string) => void
  readonly onClose: () => void
}

/** Ignore the same code for a moment so one QR does not fire a burst of scans. */
const RESCAN_AFTER_MS = 2_500

/** Camera pointed at the till's QR code. */
export function TillScanner({ isActive, topInset, notice, onScanned, onClose }: TillScannerProps) {
  const last = useRef<{ text: string; at: number } | null>(null)

  return (
    <View style={styles.stage}>
      <CameraView
        active={isActive}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => {
          const now = Date.now()
          if (last.current?.text === data && now - last.current.at < RESCAN_AFTER_MS) return
          last.current = { text: data, at: now }
          onScanned(data)
        }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="box-none" style={[styles.top, { paddingTop: topInset + space.sm }]}>
        <Pressable
          accessibilityLabel="Back to scanning prices"
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Ionicons color={color.onCamera} name="close" size={24} />
        </Pressable>
      </View>
      <View pointerEvents="none" style={styles.frame} />
      <View style={styles.panel}>
        <Text style={styles.title}>Scan the till&apos;s QR code</Text>
        <Text style={styles.hint}>
          Solana Pay codes work. Shop Mode fills in your basket total if the code has no amount.
        </Text>
        {notice ? (
          <View accessibilityLiveRegion="polite" style={styles.notice}>
            <Ionicons color={color.highlight} name="alert-circle" size={16} />
            <Text style={styles.noticeLabel}>{notice}</Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}

const FRAME_SIZE = 240

const styles = StyleSheet.create({
  close: {
    alignItems: 'center',
    backgroundColor: color.cameraScrim,
    borderRadius: radius.pill,
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
  frame: {
    alignSelf: 'center',
    borderColor: color.highlight,
    borderRadius: radius.sheet,
    borderWidth: 3,
    height: FRAME_SIZE,
    marginTop: '35%',
    width: FRAME_SIZE,
  },
  hint: { color: color.onCameraMuted, fontSize: type.size.body },
  notice: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  noticeLabel: { color: color.onCamera, flex: 1, fontSize: type.size.body },
  panel: {
    backgroundColor: color.cameraPanel,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    bottom: 0,
    gap: space.sm,
    left: 0,
    padding: space.lg,
    position: 'absolute',
    right: 0,
  },
  pressed: { opacity: 0.7 },
  stage: { backgroundColor: color.cameraChrome, flex: 1 },
  title: { color: color.onCamera, fontSize: type.size.title, fontWeight: '700' },
  top: { left: 0, paddingHorizontal: space.lg, position: 'absolute', right: 0, top: 0, zIndex: 1 },
})
