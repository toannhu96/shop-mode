import { StyleSheet, View } from 'react-native'

import { color } from '@/styles/tokens'

const SIZE = 220
const ARM = 34
const STROKE = 3
const CORNER_RADIUS = 14

/** Corner marks showing where to aim while no price has been found yet. Decorative only. */
export function ScanReticle() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.frame}
    >
      <View style={[styles.corner, styles.topLeft]} />
      <View style={[styles.corner, styles.topRight]} />
      <View style={[styles.corner, styles.bottomLeft]} />
      <View style={[styles.corner, styles.bottomRight]} />
    </View>
  )
}

const styles = StyleSheet.create({
  bottomLeft: {
    borderBottomLeftRadius: CORNER_RADIUS,
    borderBottomWidth: STROKE,
    borderLeftWidth: STROKE,
    bottom: 0,
    left: 0,
  },
  bottomRight: {
    borderBottomRightRadius: CORNER_RADIUS,
    borderBottomWidth: STROKE,
    borderRightWidth: STROKE,
    bottom: 0,
    right: 0,
  },
  corner: { borderColor: color.onCamera, height: ARM, opacity: 0.9, position: 'absolute', width: ARM },
  frame: { alignSelf: 'center', height: SIZE * 0.62, position: 'absolute', top: '32%', width: SIZE },
  topLeft: { borderLeftWidth: STROKE, borderTopLeftRadius: CORNER_RADIUS, borderTopWidth: STROKE, left: 0, top: 0 },
  topRight: { borderRightWidth: STROKE, borderTopRightRadius: CORNER_RADIUS, borderTopWidth: STROKE, right: 0, top: 0 },
})
