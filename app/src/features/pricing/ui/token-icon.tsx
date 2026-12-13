import Svg, { Circle, Defs, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg'

import { color } from '@/styles/tokens'

interface TokenIconProps {
  readonly symbol: string
  /** Diameter in dp. */
  readonly size?: number
}

const DEFAULT_SIZE = 20
const VIEW_BOX = '0 0 32 32'

/** A token's own mark, so the shopper recognises it at a glance; unknown tokens get their initial. */
export function TokenIcon({ symbol, size = DEFAULT_SIZE }: TokenIconProps) {
  if (symbol === 'SOL') return <SolIcon size={size} />
  if (symbol === 'USDC') return <UsdcIcon size={size} />
  return <InitialIcon size={size} symbol={symbol} />
}

function SolIcon({ size }: { readonly size: number }) {
  return (
    <Svg accessibilityElementsHidden height={size} importantForAccessibility="no" viewBox={VIEW_BOX} width={size}>
      <Defs>
        {/* userSpaceOnUse: without it the coordinates are read as fractions of each bar and the
            gradient collapses to one colour. Green top right to purple bottom left, as in the
            official Solana mark. */}
        <LinearGradient gradientUnits="userSpaceOnUse" id="sol" x1="23" x2="13.5" y1="7.7" y2="25.7">
          <Stop offset="0" stopColor="#00FFA3" />
          <Stop offset="1" stopColor="#DC1FFF" />
        </LinearGradient>
      </Defs>
      <Circle cx="16" cy="16" fill="#0B0B0A" r="16" />
      <Path d="M10.26 9.35H24.5l-2.76 2.77H7.5z" fill="url(#sol)" />
      <Path d="M7.5 14.63h14.24l2.76 2.77H10.26z" fill="url(#sol)" />
      <Path d="M10.26 19.91H24.5l-2.76 2.77H7.5z" fill="url(#sol)" />
    </Svg>
  )
}

function UsdcIcon({ size }: { readonly size: number }) {
  return (
    <Svg accessibilityElementsHidden height={size} importantForAccessibility="no" viewBox={VIEW_BOX} width={size}>
      <Circle cx="16" cy="16" fill="#2775CA" r="16" />
      <Path d="M12.4 6.6a10 10 0 0 0 0 18.8" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="1.8" />
      <Path d="M19.6 6.6a10 10 0 0 1 0 18.8" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="1.8" />
      <SvgText fill="#FFFFFF" fontSize="14" fontWeight="700" textAnchor="middle" x="16" y="21">
        $
      </SvgText>
    </Svg>
  )
}

function InitialIcon({ size, symbol }: TokenIconProps & { readonly size: number }) {
  return (
    <Svg accessibilityElementsHidden height={size} importantForAccessibility="no" viewBox={VIEW_BOX} width={size}>
      <Circle cx="16" cy="16" fill={color.ink} r="16" />
      <SvgText fill={color.paper} fontSize="15" fontWeight="700" textAnchor="middle" x="16" y="21.5">
        {symbol.slice(0, 1).toUpperCase()}
      </SvgText>
    </Svg>
  )
}
