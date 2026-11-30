package com.ludoliveplayer.yape

import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.service.notification.NotificationListenerService
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/**
 * Puente JS ↔ lector de Yape (src/owner/lib/yapeListener.ts):
 *  - status(): permiso de acceso a notificaciones, encendido, cola y últimos avisos vistos.
 *  - configure(token, origins): sesión del dueño y servidores (lo hace la app al abrir sesión).
 *  - setEnabled(on), clear(), flush().
 *  - openPermissionSettings() / openAppSettings(): pantallas de Android para dar el permiso y
 *    quitar las restricciones de batería (y en Android 13+, "Permitir ajustes restringidos").
 */
class YapeModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName(): String = NAME

  private val component get() = ComponentName(reactApplicationContext, YapeNotificationListener::class.java)

  private fun permission(): Boolean =
    NotificationManagerCompat.getEnabledListenerPackages(reactApplicationContext).contains(reactApplicationContext.packageName)

  /**
   * Repasa los avisos de Yape que siguen en la barra (si el lector está conectado) o pide a
   * Android que lo reconecte. Se llama al abrir la app y mientras el panel está abierto.
   */
  private fun wake() {
    if (!YapeStore.active(reactApplicationContext)) {
      YapeKeepAliveService.stop(reactApplicationContext)
      return
    }
    // La app está abierta: momento permitido para el aviso fijo que mantiene vivo el lector.
    if (permission()) YapeKeepAliveService.start(reactApplicationContext)
    if (!YapeNotificationListener.rescan()) rebind()
  }

  /** Pide a Android que vuelva a conectar el lector (algunas marcas lo detienen sin avisar). */
  private fun rebind() {
    if (permission()) {
      try {
        NotificationListenerService.requestRebind(component)
      } catch (e: Exception) {
        // Sin efecto en algunos equipos: el lector se conecta igual al recibir el siguiente aviso.
      }
    }
  }

  @ReactMethod
  fun status(promise: Promise) {
    val ctx = reactApplicationContext
    wake()
    val recent = Arguments.createArray()
    for (item in YapeStore.recent(ctx)) {
      recent.pushMap(
        Arguments.createMap().apply {
          putString("key", item.optString("key"))
          putString("text", item.optString("text"))
          putString("postedAt", item.optString("postedAt"))
          putString("status", item.optString("status"))
        },
      )
    }
    promise.resolve(
      Arguments.createMap().apply {
        putBoolean("permission", permission())
        putBoolean("enabled", YapeStore.enabled(ctx))
        putBoolean("configured", YapeStore.token(ctx) != null)
        putInt("queued", YapeStore.queued(ctx))
        putString("lastError", YapeStore.lastError(ctx))
        putDouble("lastOkAt", YapeStore.lastOkAt(ctx).toDouble())
        putBoolean("connected", YapeNotificationListener.instance != null)
        putBoolean("keepAlive", YapeKeepAliveService.running)
        putDouble("lastYapeAt", YapeStore.lastYapeAt(ctx).toDouble())
        putDouble("lastConnectedAt", YapeStore.lastConnectedAt(ctx).toDouble())
        putInt("sdk", Build.VERSION.SDK_INT)
        putArray("recent", recent)
      },
    )
  }

  @ReactMethod
  fun configure(token: String, origins: ReadableArray, promise: Promise) {
    val list = (0 until origins.size()).mapNotNull { origins.getString(it) }
    YapeStore.configure(reactApplicationContext, token, list)
    wake()
    YapeUploader.flush(reactApplicationContext)
    promise.resolve(true)
  }

  @ReactMethod
  fun setEnabled(on: Boolean, promise: Promise) {
    YapeStore.setEnabled(reactApplicationContext, on)
    wake()
    promise.resolve(on)
  }

  @ReactMethod
  fun clear(promise: Promise) {
    YapeStore.clear(reactApplicationContext)
    YapeKeepAliveService.stop(reactApplicationContext)
    promise.resolve(true)
  }

  @ReactMethod
  fun flush(promise: Promise) {
    wake()
    YapeUploader.flush(reactApplicationContext) { sent -> promise.resolve(sent) }
  }

  @ReactMethod
  fun openPermissionSettings(promise: Promise) {
    val intent =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
          .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, component.flattenToString())
      } else {
        Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      }
    promise.resolve(start(intent) || start(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)))
  }

  @ReactMethod
  fun openAppSettings(promise: Promise) {
    promise.resolve(
      start(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${reactApplicationContext.packageName}"))),
    )
  }

  private fun start(intent: Intent): Boolean =
    try {
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactApplicationContext.startActivity(intent)
      true
    } catch (e: Exception) {
      false
    }

  companion object {
    const val NAME = "LudoYape"
  }
}

class YapePackage : BaseReactPackage() {

  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == YapeModule.NAME) YapeModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      YapeModule.NAME to ReactModuleInfo(
        YapeModule.NAME,
        YapeModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule
      ),
    )
  }
}
