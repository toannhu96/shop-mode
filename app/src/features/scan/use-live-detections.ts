import { useRef, useState } from 'react'

import { type Detection, type TextFrame, detectPrices, trackDetections } from './detect-prices'
import type { Size } from './map-frame'

interface UseLiveDetectionsOptions {
  readonly defaultCurrency: string
  readonly viewSize: Size
}

interface UseLiveDetectionsResult {
  readonly detections: readonly Detection[]
  readonly onFrame: (frame: TextFrame) => void
  readonly clear: () => void
}

/** A tag that drops out for a frame or two (blur, glare) keeps its chip this long. */
const LINGER_MS = 450
const NO_DETECTIONS: readonly Detection[] = []

/** Turns the stream of camera frames into the chips to draw, without flicker between frames. */
export function useLiveDetections({ defaultCurrency, viewSize }: UseLiveDetectionsOptions): UseLiveDetectionsResult {
  const [detections, setDetections] = useState<readonly Detection[]>(NO_DETECTIONS)
  const lastSeenAtRef = useRef(0)

  const onFrame = (frame: TextFrame) => {
    const next = detectPrices(frame, { defaultCurrency, viewSize })
    const now = Date.now()
    console.warn(
      '[dbg] frame',
      frame.lines.length,
      next.map((d) => `${d.price.raw}@${Math.round(d.box.x)},${Math.round(d.box.y)}`).join(' | '),
    )
    if (next.length > 0) {
      lastSeenAtRef.current = now
      // Returns the same list when nothing moved, which lets React skip the redraw.
      setDetections((current) => trackDetections(current, next))
      return
    }
    if (now - lastSeenAtRef.current > LINGER_MS) {
      setDetections((current) => (current.length === 0 ? current : NO_DETECTIONS))
    }
  }

  const clear = () => setDetections((current) => (current.length === 0 ? current : NO_DETECTIONS))

  return { detections, onFrame, clear }
}
