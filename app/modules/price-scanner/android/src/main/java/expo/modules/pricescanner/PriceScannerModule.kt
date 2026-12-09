package expo.modules.pricescanner

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PriceScannerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PriceScanner")

    View(PriceScannerView::class) {
      Events("onTextRecognized", "onScannerError")

      Prop("isActive") { view: PriceScannerView, isActive: Boolean ->
        view.setActive(isActive)
      }

      Prop("enableTorch") { view: PriceScannerView, isEnabled: Boolean ->
        view.setTorch(isEnabled)
      }

      OnViewDestroys { view: PriceScannerView ->
        view.release()
      }
    }
  }
}
