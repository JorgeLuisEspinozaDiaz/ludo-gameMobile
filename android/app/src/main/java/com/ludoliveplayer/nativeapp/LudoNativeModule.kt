package com.ludoliveplayer.nativeapp

import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.google.firebase.messaging.FirebaseMessaging
import com.ludoliveplayer.push.LiveNotifications
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream

/** Estado del splash nativo: MainActivity lo mantiene visible mientras `ready` sea false. */
object SplashState {
  @Volatile var ready = false
}

/**
 * Puente JS ↔ nativo de la app LudoLive (src/shared/native/nativeApp.ts):
 *  - hideSplash(): el feed ya tiene sus salas, se suelta el splash.
 *  - getPushToken(): token FCM del celular para los avisos del en vivo. Sin Firebase configurado
 *    (falta google-services.json) devuelve null en vez de fallar.
 *  - pickAvatar(size): abre la galería (selector de fotos del sistema, sin pedir permisos) y
 *    devuelve la foto elegida recortada al centro en cuadrado de `size` px, como JPEG en la caché
 *    (file://…). null si el jugador cancela.
 *  - testLiveNotification(): muestra un aviso "en vivo" de prueba con el mismo canal y sonido que
 *    los reales. false si las notificaciones de la app están apagadas.
 */
class LudoNativeModule(context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context), ActivityEventListener {

  private var pickPromise: Promise? = null
  private var pickSize = 512

  init {
    context.addActivityEventListener(this)
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun testLiveNotification(promise: Promise) {
    val context = reactApplicationContext
    if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) {
      promise.resolve(false)
      return
    }
    LiveNotifications.show(
      context = context,
      tenant = "",
      title = "🔴 Prueba de aviso",
      body = "Así te avisaremos (y sonará) cuando una de tus salas empiece su en vivo.",
      kind = "live",
      scheduledAt = null,
    )
    promise.resolve(true)
  }

  /** Regalos que traen video (assets/gifts/<id>.mp4): el resto usa la animación dibujada. */
  @ReactMethod
  fun giftVideos(promise: Promise) {
    val ids = Arguments.createArray()
    try {
      reactApplicationContext.assets.list("gifts")
        ?.filter { it.endsWith(".mp4") }
        ?.forEach { ids.pushString(it.removeSuffix(".mp4")) }
    } catch (_: Exception) {
    }
    promise.resolve(ids)
  }

  @ReactMethod
  fun pickAvatar(size: Double, promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("E_NO_ACTIVITY", "La app no está en primer plano")
      return
    }
    pickPromise?.resolve(null)
    pickPromise = promise
    pickSize = size.toInt().coerceIn(64, 2048)
    val intent =
      if (Build.VERSION.SDK_INT >= 33) {
        Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*")
      } else {
        Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE)
      }
    try {
      activity.startActivityForResult(intent, REQUEST_PICK_AVATAR)
    } catch (e: Exception) {
      pickPromise = null
      promise.reject("E_NO_PICKER", "Este celular no tiene una galería para elegir fotos", e)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST_PICK_AVATAR) return
    val promise = pickPromise ?: return
    pickPromise = null
    val uri = data?.data
    if (resultCode != Activity.RESULT_OK || uri == null) {
      promise.resolve(null)
      return
    }
    val size = pickSize
    Thread {
      try {
        promise.resolve(squareJpeg(uri, size))
      } catch (e: Exception) {
        promise.reject("E_IMAGE", "No se pudo leer esa imagen", e)
      }
    }.start()
  }

  override fun onNewIntent(intent: Intent) = Unit

  /** Decodifica sin cargar la foto entera (inSampleSize), corrige la rotación EXIF y recorta. */
  private fun squareJpeg(uri: Uri, size: Int): String {
    val resolver = reactApplicationContext.contentResolver
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw IllegalArgumentException("No es una imagen")
    var sample = 1
    while (minOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= size) sample *= 2
    val decoded =
      resolver.openInputStream(uri)?.use {
        BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample })
      } ?: throw IllegalArgumentException("No se pudo decodificar")
    val rotation = resolver.openInputStream(uri)?.use { exifRotation(it) } ?: 0

    val side = minOf(decoded.width, decoded.height)
    val matrix = Matrix()
    val scale = size.toFloat() / side
    if (scale < 1f) matrix.postScale(scale, scale)
    if (rotation != 0) matrix.postRotate(rotation.toFloat())
    val square =
      Bitmap.createBitmap(decoded, (decoded.width - side) / 2, (decoded.height - side) / 2, side, side, matrix, true)
    if (square !== decoded) decoded.recycle()

    val dir = reactApplicationContext.cacheDir
    dir.listFiles { f -> f.name.startsWith("avatar-") }?.forEach { it.delete() }
    val file = File(dir, "avatar-${System.currentTimeMillis()}.jpg")
    FileOutputStream(file).use { square.compress(Bitmap.CompressFormat.JPEG, 86, it) }
    square.recycle()
    return Uri.fromFile(file).toString()
  }

  private fun exifRotation(input: InputStream): Int =
    when (ExifInterface(input).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
      ExifInterface.ORIENTATION_ROTATE_90 -> 90
      ExifInterface.ORIENTATION_ROTATE_180 -> 180
      ExifInterface.ORIENTATION_ROTATE_270 -> 270
      else -> 0
    }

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
    private const val REQUEST_PICK_AVATAR = 7413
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
