package com.ludoliveplayer.yape

import android.app.Notification
import android.content.ComponentName
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import org.json.JSONObject

/**
 * Lector de notificaciones (Ajustes → Acceso a notificaciones → LudoLive). Solo mira las de la
 * app de Yape y, de esas, solo los avisos de pago recibido; los manda al servidor, que los cruza
 * con las recargas pendientes y las aprueba solas. Solo trabaja si en este celular hay una cuenta
 * global dueña con sesión y la auto-confirmación está encendida en su panel.
 *
 * Varias capas para no perder un pago (algunas marcas congelan o detienen la app en segundo plano
 * y Android deja de entregar los avisos nuevos):
 *  - aviso nuevo → se procesa al instante;
 *  - al conectarse y cada 30 s mientras está conectado → repasa los avisos que siguen en la barra;
 *  - al abrir la app / el panel → repasa de nuevo (YapeModule) o pide a Android que lo reconecte.
 * Cada aviso tiene huella: repasarlo varias veces no lo envía dos veces.
 */
class YapeNotificationListener : NotificationListenerService() {

  private val handler = Handler(Looper.getMainLooper())
  private val periodic = object : Runnable {
    override fun run() {
      scan()
      handler.postDelayed(this, SCAN_EVERY_MS)
    }
  }

  override fun onListenerConnected() {
    super.onListenerConnected()
    instance = this
    YapeStore.markConnected(applicationContext)
    // Si Android recreó la app solo por el lector, se intenta volver a fijar el aviso (puede no
    // estar permitido en segundo plano; entonces se hace al abrir la app).
    YapeKeepAliveService.start(applicationContext)
    handler.removeCallbacks(periodic)
    handler.post(periodic)
  }

  override fun onListenerDisconnected() {
    super.onListenerDisconnected()
    instance = null
    handler.removeCallbacks(periodic)
    // Android lo desconectó (ahorro de batería, actualización…): se pide volver a conectar.
    try {
      requestRebind(ComponentName(applicationContext, YapeNotificationListener::class.java))
    } catch (e: Exception) {
      Log.w(TAG, "No se pudo pedir reconexión", e)
    }
  }

  override fun onDestroy() {
    handler.removeCallbacks(periodic)
    if (instance === this) instance = null
    super.onDestroy()
  }

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn != null && handle(sbn)) YapeUploader.flush(applicationContext)
  }

  /** Repasa los avisos que siguen en la barra (pagos que llegaron mientras la app estaba detenida). */
  fun scan() {
    try {
      val now = System.currentTimeMillis()
      var added = false
      activeNotifications?.forEach { if (now - it.postTime < YapeStore.MAX_AGE_MS && handle(it)) added = true }
      if (added || YapeStore.queued(applicationContext) > 0) YapeUploader.flush(applicationContext)
    } catch (e: Exception) {
      Log.w(TAG, "No se pudieron revisar los avisos activos", e)
    }
  }

  /** true = había un pago nuevo y quedó en la cola. */
  private fun handle(sbn: StatusBarNotification): Boolean {
    try {
      val ctx = applicationContext
      if (!YapeParser.isYape(sbn.packageName) || !YapeStore.active(ctx)) return false
      YapeStore.markSeen(ctx, sbn.postTime)
      val extras = sbn.notification?.extras ?: return false
      val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty().trim()
      val big = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
      val text = (big ?: extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()).orEmpty().trim()
      // Resumen agrupado ("2 pagos nuevos"): cada línea es un pago.
      val lines = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)?.map { it.toString().trim() }.orEmpty()
      val candidates = if (YapeParser.looksLikePayment(text)) listOf(text) else lines.filter { YapeParser.looksLikePayment(it) }
      var added = false
      for (body in candidates) {
        val event = JSONObject()
          .put("title", title.take(200))
          .put("text", body.take(600))
          .put("postedAt", iso(sbn.postTime))
          .put("notificationKey", YapeParser.key(sbn.packageName, sbn.postTime, title, body))
        if (YapeStore.enqueue(ctx, event)) added = true
      }
      return added
    } catch (e: Exception) {
      Log.w(TAG, "Aviso de Yape no procesado", e)
      return false
    }
  }

  companion object {
    private const val TAG = "LudoYape"
    private const val SCAN_EVERY_MS = 30_000L

    /** Lector conectado ahora mismo (null = Android no lo tiene conectado). */
    @Volatile var instance: YapeNotificationListener? = null

    /** Repasa los avisos activos si el lector está conectado. false = no está conectado. */
    fun rescan(): Boolean {
      val listener = instance ?: return false
      Handler(Looper.getMainLooper()).post { listener.scan() }
      return true
    }

    fun iso(ms: Long): String =
      SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }.format(Date(ms))
  }
}
