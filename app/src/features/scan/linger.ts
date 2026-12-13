import type { Detection, TextFrame, TextLine } from './detect-prices'
import { type Size, type ViewBox, mapFrameToView } from './map-frame'

const HAS_DIGIT = /\d/

const overlaps = (a: ViewBox, b: ViewBox): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** Where the frame's number-bearing lines sit on the preview. */
function numberBoxes(frame: TextFrame, viewSize: Size): ViewBox[] {
  const frameSize: Size = { width: frame.width, height: frame.height }
  return frame.lines
    .filter((line: TextLine) => HAS_DIGIT.test(line.text))
    .flatMap((line) => mapFrameToView(line, frameSize, viewSize) ?? [])
}

/**
 * For a frame in which no price was read: the chips whose tags are still under the camera.
 * A tag that is only misread still has numbers where its chip is; once the camera moves away
 * there is nothing there, and the chip goes at once instead of hanging in mid-air.
 * Returns `detections` itself when every chip stays.
 */
export function keepTagsStillInView<T extends Detection>(
  detections: readonly T[],
  frame: TextFrame,
  viewSize: Size,
): readonly T[] {
  const boxes = numberBoxes(frame, viewSize)
  const kept = detections.filter((detection) => boxes.some((box) => overlaps(detection.box, box)))
  return kept.length === detections.length ? detections : kept
}
