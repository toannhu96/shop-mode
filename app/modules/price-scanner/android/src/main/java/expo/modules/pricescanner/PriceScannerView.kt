package expo.modules.pricescanner

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.util.Size
import android.view.ViewGroup
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

private val ANALYSIS_SIZE = Size(1280, 960)

/** A live camera preview that reports the text it sees, frame by frame, without taking photos. */
class PriceScannerView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onTextRecognized by EventDispatcher<Map<String, Any>>()
  private val onScannerError by EventDispatcher<Map<String, Any>>()

  private val previewView = PreviewView(context).apply {
    layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    scaleType = PreviewView.ScaleType.FILL_CENTER
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
  }
  private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
  private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor()

  private var cameraProvider: ProcessCameraProvider? = null
  private var camera: Camera? = null
  private var preview: Preview? = null
  private var analysis: ImageAnalysis? = null
  private var isStarting = false
  // Bumped on every start and stop, so frames from an earlier camera session are never reported.
  private var session = 0
  private var isActive = false
  private var isTorchOn = false
  private var isAttached = false
  private var isReleased = false

  init {
    addView(previewView)
  }

  fun setActive(value: Boolean) {
    isActive = value
    sync()
  }

  fun setTorch(value: Boolean) {
    isTorchOn = value
    camera?.cameraControl?.enableTorch(value)
  }

  fun release() {
    if (isReleased) return
    isReleased = true
    stop()
    // Let a frame that is already being read finish before the recogniser goes away.
    analysisExecutor.execute { recognizer.close() }
    analysisExecutor.shutdown()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    isAttached = true
    sync()
  }

  override fun onDetachedFromWindow() {
    isAttached = false
    stop()
    super.onDetachedFromWindow()
  }

  // React Native ignores layout requests from native children, so lay the preview out ourselves.
  override fun requestLayout() {
    super.requestLayout()
    post(measureAndLayout)
  }

  private val measureAndLayout = Runnable {
    measure(
      MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
    )
    layout(left, top, right, bottom)
  }

  private fun shouldRun() = isActive && isAttached && !isReleased

  private fun sync() {
    if (shouldRun()) start() else stop()
  }

  private fun start() {
    if (camera != null || isStarting) return
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      onScannerError(mapOf("message" to "Camera permission is not granted"))
      return
    }
    isStarting = true
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      isStarting = false
      try {
        val provider = future.get()
        cameraProvider = provider
        // The screen may have been left while the camera was still starting.
        if (shouldRun() && camera == null) bind(provider)
      } catch (error: Exception) {
        onScannerError(mapOf("message" to (error.message ?: "Camera could not start")))
      }
    }, ContextCompat.getMainExecutor(context))
  }

  private fun bind(provider: ProcessCameraProvider) {
    val owner = appContext.currentActivity as? LifecycleOwner
    if (owner == null) {
      onScannerError(mapOf("message" to "No screen to attach the camera to"))
      return
    }
    val boundSession = ++session
    val isCurrent = { boundSession == session && !isReleased }

    // Preview and analysis share one aspect ratio, so a box found in a frame maps straight onto the preview.
    val selector = ResolutionSelector.Builder()
      .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
      .setResolutionStrategy(
        ResolutionStrategy(ANALYSIS_SIZE, ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)
      )
      .build()
    val newPreview = Preview.Builder().setResolutionSelector(selector).build()
      .also { it.surfaceProvider = previewView.surfaceProvider }
    val newAnalysis = ImageAnalysis.Builder()
      .setResolutionSelector(selector)
      .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
      .build()
    newAnalysis.setAnalyzer(
      analysisExecutor,
      TextFrameAnalyzer(
        recognizer,
        onFrame = { frame -> post { if (isCurrent()) onTextRecognized(frame) } },
        onError = { message -> post { if (isCurrent()) onScannerError(mapOf("message" to message)) } }
      )
    )

    preview = newPreview
    analysis = newAnalysis
    camera = provider.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, newPreview, newAnalysis)
    camera?.cameraControl?.enableTorch(isTorchOn)
  }

  private fun stop() {
    session++
    analysis?.clearAnalyzer()
    // Unbind only our own use cases; other camera users in the app keep theirs.
    val bound = listOfNotNull(preview, analysis)
    if (bound.isNotEmpty()) cameraProvider?.unbind(*bound.toTypedArray())
    preview = null
    analysis = null
    camera = null
  }
}
