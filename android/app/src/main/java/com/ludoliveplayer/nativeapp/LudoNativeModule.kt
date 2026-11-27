package com.ludoliveplayer.nativeapp

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.google.firebase.messaging.FirebaseMessaging

/** Estado del splash nativo: MainActivity lo mantiene visible mientras `ready` sea false. */
object SplashState {
  @Volatile var ready = false
}

/**
 * Puente JS ↔ nativo de la app LudoLive (src/shared/native/nativeApp.ts):
 *  - hideSplash(): el feed ya tiene sus salas, se suelta el splash.
 *  - getPushToken(): token FCM del celular para los avisos del en vivo. Sin Firebase configurado
 *    (falta google-services.json) devuelve null en vez de fallar.
 */
class LudoNativeModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName(): String = NAME

  @ReactMethod
  fun hideSplash() {
    SplashState.ready = true
  }

  @ReactMethod
  fun getPushToken(promise: Promise) {
    try {
      FirebaseMessaging.getInstance().token
        .addOnSuccessListener { token -> promise.resolve(token) }
        .addOnFailureListener { promise.resolve(null) }
    } catch (e: Exception) {
      // FirebaseApp sin inicializar: la app funciona igual, solo sin avisos push.
      promise.resolve(null)
    }
  }

  companion object {
    const val NAME = "LudoNative"
  }
}

/** Registro del módulo (módulo clásico: lo expone la capa de compatibilidad de la nueva arquitectura). */
class LudoNativePackage : BaseReactPackage() {

  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == LudoNativeModule.NAME) LudoNativeModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      LudoNativeModule.NAME to ReactModuleInfo(
        LudoNativeModule.NAME,
        LudoNativeModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule
      ),
    )
  }
}
