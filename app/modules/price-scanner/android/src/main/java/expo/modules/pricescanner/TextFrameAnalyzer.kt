package expo.modules.pricescanner

import androidx.annotation.OptIn
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognizer

/**
 * Reads text from each live camera frame. Frames that arrive while one is still being read are
 * dropped by CameraX (KEEP_ONLY_LATEST), so this never queues work or falls behind the preview.
 */
@OptIn(ExperimentalGetImage::class)
class TextFrameAnalyzer(
  private val recognizer: TextRecognizer,
  private val onFrame: (Map<String, Any>) -> Unit,
  private val onError: (String) -> Unit
) : ImageAnalysis.Analyzer {

  override fun analyze(imageProxy: ImageProxy) {
    val mediaImage = imageProxy.image
    if (mediaImage == null) {
      imageProxy.close()
      return
    }

    val rotation = imageProxy.imageInfo.rotationDegrees
    // ML Kit answers in the upright picture's coordinates, so report the upright size with them.
    val isSideways = rotation == 90 || rotation == 270
    val uprightWidth = if (isSideways) imageProxy.height else imageProxy.width
    val uprightHeight = if (isSideways) imageProxy.width else imageProxy.height

    recognizer.process(InputImage.fromMediaImage(mediaImage, rotation))
      .addOnSuccessListener { text ->
        onFrame(mapOf("width" to uprightWidth, "height" to uprightHeight, "lines" to toLines(text)))
      }
      .addOnFailureListener { error -> onError(error.message ?: "Text recognition failed") }
      .addOnCompleteListener { imageProxy.close() }
  }

  private fun toLines(text: Text): List<Map<String, Any>> =
    text.textBlocks.flatMap { it.lines }.mapNotNull { line ->
      val box = line.boundingBox ?: return@mapNotNull null
      mapOf(
        "text" to line.text,
        "left" to box.left,
        "top" to box.top,
        "width" to box.width(),
        "height" to box.height()
      )
    }
}
