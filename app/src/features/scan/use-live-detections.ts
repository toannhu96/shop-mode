import { useRef, useState } from 'react'

import { type Detection, type TextFrame, detectPrices } from './detect-prices'
import { keepTagsStillInView } from './linger'
import type { Size } from './map-frame'
import { type TrackedTag, isSameView, trackTags, visibleChips } from './track-tags'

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
const NO_TAGS: readonly TrackedTag[] = []

/** Turns the stream of camera frames into the chips to draw, without flicker between frames. */
export function useLiveDetections({ defaultCurrency, viewSize }: UseLiveDetectionsOptions): UseLiveDetectionsResult {
  const [detections, setDetections] = useState<readonly Detection[]>(NO_DETECTIONS)
  const lastSeenAtRef = useRef(0)
  // Every tag being followed, including ones not shown yet. Kept out of state: it changes on
  // every frame, while the screen only redraws when a chip visibly changes.
  const tagsRef = useRef<readonly TrackedTag[]>(NO_TAGS)

  const publish = (tags: readonly TrackedTag[]) => {
    tagsRef.current = tags
    const chips = tags.length === 0 ? NO_DETECTIONS : visibleChips(tags)
    setDetections((current) => (isSameView(current, chips) ? current : chips))
  }

  const onFrame = (frame: TextFrame) => {
    const next = detectPrices(frame, { defaultCurrency, viewSize })
    const now = Date.now()
    if (next.length > 0) {
      lastSeenAtRef.current = now
      publish(trackTags(tagsRef.current, next))
      return
    }
    // No price in this frame. Chips whose tag has left the view go now; one whose tag is still
    // there but was misread waits out the linger time.
    const hasExpired = now - lastSeenAtRef.current > LINGER_MS
    if (tagsRef.current.length === 0) return
    publish(hasExpired ? NO_TAGS : keepTagsStillInView(tagsRef.current, frame, viewSize))
  }

  const clear = () => publish(NO_TAGS)

  return { detections, onFrame, clear }
}
