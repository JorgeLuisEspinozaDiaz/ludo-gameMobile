package com.ludoliveplayer.giftvideo

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.Event

/**
 * Vista nativa `LudoAlphaVideo` para React Native (src/gifts/components/AlphaVideo.tsx):
 *  - prop `asset`: id del regalo → assets/gifts/<id>.mp4
 *  - evento `onVideoEnd({ ok })`: terminó (o no se pudo reproducir → la app usa la animación dibujada).
 */
class AlphaVideoManager : SimpleViewManager<AlphaVideoView>() {

  override fun getName(): String = NAME

  override fun createViewInstance(context: ThemedReactContext): AlphaVideoView {
    lateinit var view: AlphaVideoView
    view = AlphaVideoView(context) { ok ->
      val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(context, view.id)
      dispatcher?.dispatchEvent(VideoEndEvent(UIManagerHelper.getSurfaceId(view), view.id, ok))
    }
    return view
  }

  @ReactProp(name = "asset")
  fun setAsset(view: AlphaVideoView, asset: String?) {
    view.setAsset(asset)
  }

  override fun onDropViewInstance(view: AlphaVideoView) {
    view.release()
    super.onDropViewInstance(view)
  }

  override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
    mapOf(VideoEndEvent.NAME to mapOf("registrationName" to "onVideoEnd"))

  companion object {
    const val NAME = "LudoAlphaVideo"
  }
}

private class VideoEndEvent(surfaceId: Int, viewId: Int, private val ok: Boolean) :
  Event<VideoEndEvent>(surfaceId, viewId) {
  override fun getEventName(): String = NAME
  override fun canCoalesce(): Boolean = false
  override fun getEventData(): WritableMap = Arguments.createMap().apply { putBoolean("ok", ok) }

  companion object {
    const val NAME = "topVideoEnd"
  }
}

/** Registra la vista de video de regalos (MainApplication). */
class GiftVideoPackage : ReactPackage {
  @Deprecated("Sin módulos: solo la vista")
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> = emptyList()

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<in Nothing, in Nothing>> =
    listOf(AlphaVideoManager())
}
