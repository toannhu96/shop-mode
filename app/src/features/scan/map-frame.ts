export interface Size {
  readonly width: number
  readonly height: number
}

export interface SourceFrame {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export interface ViewBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/**
 * Place a box found in a photo onto the on-screen preview.
 * The preview fills its view ("cover"), so the photo is scaled up and cropped evenly on the overflowing axis.
 */
export function mapFrameToView(frame: SourceFrame, photo: Size, view: Size): ViewBox | null {
  if (photo.width <= 0 || photo.height <= 0 || view.width <= 0 || view.height <= 0) return null

  const scale = Math.max(view.width / photo.width, view.height / photo.height)
  const cropX = (photo.width * scale - view.width) / 2
  const cropY = (photo.height * scale - view.height) / 2

  return {
    x: frame.left * scale - cropX,
    y: frame.top * scale - cropY,
    width: frame.width * scale,
    height: frame.height * scale,
  }
}
