import Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps, ReactNode } from 'react'
import { Text, View } from 'react-native'

import { DEFAULT_TOKENS } from '@/features/pricing/tokens'
import { TokenIcon } from '@/features/pricing/ui/token-icon'
import { useTheme } from '@/features/shell/data-access/use-theme'

type IconName = ComponentProps<typeof Ionicons>['name']

const STEPS: readonly { readonly icon: IconName; readonly text: string }[] = [
  { icon: 'scan-outline', text: 'Scan price tags to see what they cost in your tokens' },
  { icon: 'basket-outline', text: 'Tap prices to build a basket as you shop' },
  { icon: 'qr-code-outline', text: 'Pay the shop’s QR code at the till' },
]

const TOKEN_ICON_SIZE = 36
const TOKEN_OVERLAP = -10

/** What the wallet tab shows before a wallet is connected: why to connect, then the button. */
export function WalletUiEmpty({ action }: { readonly action: ReactNode }) {
  const { mutedColor } = useTheme()

  return (
    <View className="gap-8 py-6">
      <View className="gap-4">
        <View accessibilityElementsHidden className="flex-row" importantForAccessibility="no-hide-descendants">
          {DEFAULT_TOKENS.map((token, index) => (
            <View
              className="rounded-full border-2 border-background"
              key={token.mint}
              style={{ marginLeft: index === 0 ? 0 : TOKEN_OVERLAP }}
            >
              <TokenIcon size={TOKEN_ICON_SIZE} symbol={token.symbol} />
            </View>
          ))}
        </View>
        <Text accessibilityRole="header" className="font-mono text-4xl font-bold leading-tight text-foreground">
          Pay with what you hold.
        </Text>
        <Text className="text-base leading-6 text-muted">
          Connect a Solana wallet to price the shelf in your own tokens. Shop Mode never holds your funds.
        </Text>
      </View>

      <View className="gap-4">
        {STEPS.map((step, index) => (
          <View className="flex-row items-center gap-3" key={step.icon}>
            <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-tertiary">
              <Ionicons color={mutedColor} name={step.icon} size={20} />
            </View>
            <Text className="flex-1 text-base leading-6 text-foreground">{`${index + 1}. ${step.text}`}</Text>
          </View>
        ))}
      </View>

      {action}
    </View>
  )
}
