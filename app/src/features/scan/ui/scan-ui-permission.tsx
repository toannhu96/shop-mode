import { Pressable, StyleSheet, Text, View } from 'react-native'

import { MIN_TOUCH_TARGET, color, radius, space, type } from '@/styles/tokens'

interface ScanUiPermissionProps {
  readonly canAskAgain: boolean
  readonly onRequest: () => void
}

/** Shown instead of the camera until the shopper allows it. */
export function ScanUiPermission({ canAskAgain, onRequest }: ScanUiPermissionProps) {
  return (
    <View style={styles.page}>
      <Text style={styles.title}>Point. Price. Pay.</Text>
      <Text style={styles.body}>
        Shop Mode reads price tags with your camera, on this phone. Nothing is recorded or uploaded.
      </Text>
      {canAskAgain ? (
        <Pressable accessibilityRole="button" onPress={onRequest} style={styles.button}>
          <Text style={styles.buttonLabel}>Allow camera</Text>
        </Pressable>
      ) : (
        <Text style={styles.body}>Camera access is off. Turn it on for Shop Mode in Android Settings.</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  body: { color: color.inkMuted, fontSize: type.size.body, lineHeight: 22 },
  button: {
    alignItems: 'center',
    backgroundColor: color.ink,
    borderRadius: radius.pill,
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: space.xl,
  },
  buttonLabel: { color: color.paper, fontSize: type.size.body, fontWeight: '700' },
  page: { backgroundColor: color.paper, flex: 1, gap: space.lg, justifyContent: 'center', padding: space.xl },
  title: { color: color.ink, fontFamily: type.mono, fontSize: type.size.total, fontWeight: '700' },
})
