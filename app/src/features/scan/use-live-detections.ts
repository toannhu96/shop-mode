import { useRef, useState } from 'react'

import { type Detection, type TextFrame, detectPrices, trackDetections } from './detect-prices'
import { keepTagsStillInView } from './linger'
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

/**
 * A tag still under the camera but misread keeps its chip this long. On a hand-held phone the
 * text reader misses the price in most frames (blur, glare, a slight tilt), so the chip has to
 * outlive several misses in a row or it vanishes before it can be tapped.
 */
const LINGER_MS = 2500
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
    // No price in this frame. Chips whose tag has left the view go now; one whose tag is still
    // there but was misread waits out the linger time.
    const hasExpired = now - lastSeenAtRef.current > LINGER_MS
    setDetections((current) => {
      if (current.length === 0) return current
      return hasExpired ? NO_DETECTIONS : keepTagsStillInView(current, frame, viewSize)
    })
  }

  const clear = () => setDetections((current) => (current.length === 0 ? current : NO_DETECTIONS))

  return { detections, onFrame, clear }
}
