import { requireNativeView } from 'expo'
import type { StyleProp, ViewStyle } from 'react-native'

import type { TextFrame } from './detect-prices'

interface NativeEvent<T> {
  readonly nativeEvent: T
}

export interface LiveScannerViewProps {
  /** Runs the camera and text reading; turn off when the screen is not visible. */
  readonly isActive: boolean
  readonly enableTorch: boolean
  readonly onTextRecognized: (event: NativeEvent<TextFrame>) => void
  readonly onScannerError: (event: NativeEvent<{ readonly message: string }>) => void
  readonly style?: StyleProp<ViewStyle>
}

/** Live camera preview that reads text from the video stream on the device. No photos are taken. */
export const LiveScannerView = requireNativeView<LiveScannerViewProps>('PriceScanner')
