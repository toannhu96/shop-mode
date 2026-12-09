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
        <LinearGradient id="sol" x1="8" x2="24" y1="23" y2="9">
          <Stop offset="0" stopColor="#9945FF" />
          <Stop offset="1" stopColor="#14F195" />
        </LinearGradient>
      </Defs>
      <Circle cx="16" cy="16" fill="#0B0B0A" r="16" />
      <Path d="M10.4 9H24l-2.4 2.7H8z" fill="url(#sol)" />
      <Path d="M8 14.65h13.6l2.4 2.7H10.4z" fill="url(#sol)" />
      <Path d="M10.4 20.3H24L21.6 23H8z" fill="url(#sol)" />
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
