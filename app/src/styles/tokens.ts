/**
 * "Thermal receipt" design tokens. Colour carries meaning only:
 * highlight = a price the camera found, up/down = how a token has moved.
 */
export const color = {
  paper: '#F4F0E6',
  paperEdge: '#E4DDCB',
  ink: '#16140F',
  inkMuted: '#6B6557',
  inkFaint: '#A39C8B',
  highlight: '#FFE14A',
  highlightInk: '#16140F',
  up: '#1F7A4D',
  down: '#B3261E',
  cameraChrome: '#0B0B0A',
  cameraScrim: 'rgba(11, 11, 10, 0.62)',
  onCamera: '#FBF8F0',
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 } as const

export const radius = { chip: 6, sheet: 20, pill: 999 } as const

export const type = {
  /** Numbers: tabular, receipt-like. Swapped for the bundled mono face once fonts load. */
  mono: 'monospace',
  label: 'sans-serif-medium',
  size: { caption: 12, body: 15, chip: 16, title: 22, total: 34 },
} as const

export const motion = { fast: 150, normal: 300 } as const

/** Smallest comfortable touch target on Android, in dp. */
export const MIN_TOUCH_TARGET = 48
