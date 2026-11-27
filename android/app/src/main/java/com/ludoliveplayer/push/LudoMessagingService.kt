package com.ludoliveplayer.push

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.ludoliveplayer.R
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

/**
 * Avisos del en vivo (FCM). El backend manda mensajes solo de datos a los celulares con cuenta
 * en la sala: aquí se arma la notificación nativa, aunque la app esté cerrada.
 *  - kind=scheduled: "va a empezar" con CUENTA REGRESIVA (cronómetro del sistema) hasta scheduledAt.
 *  - kind=live: "ya empezó". Reemplaza al anuncio de la misma sala.
 * Tocarla abre ludolive://sala/<subdominio>: el feed salta a esa sala.
 */
class LudoMessagingService : FirebaseMessagingService() {

  override fun onMessageReceived(message: RemoteMessage) {
    val data = message.data
    val title = data["title"] ?: message.notification?.title ?: return
    val body = data["body"] ?: message.notification?.body ?: ""
    LiveNotifications.show(
      context = this,
      tenant = data["tenant"].orEmpty(),
      title = title,
      body = body,
      kind = data["kind"],
      scheduledAt = data["scheduledAt"],
    )
  }

  /**
   * Token FCM nuevo: la app lo detecta al abrirse o al volver a primer plano y lo registra en
   * todas las salas donde el jugador tiene cuenta (useNativePushRegistration).
   */
  override fun onNewToken(token: String) = Unit
}

object LiveNotifications {
  private const val CHANNEL_ID = "en-vivo"

  fun show(context: Context, tenant: String, title: String, body: String, kind: String?, scheduledAt: String?) {
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return
    ensureChannel(context)

    // Con sala: el feed salta a ella. Sin sala (aviso general): solo abre la app.
    val open = (if (tenant.isNotBlank())
      Intent(Intent.ACTION_VIEW, Uri.parse("ludolive://sala/${Uri.encode(tenant)}"))
        .setPackage(context.packageName)
    else
      context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val pending = PendingIntent.getActivity(
      context,
      tenant.hashCode(),
      open,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val builder = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_live)
      .setColor(ContextCompat.getColor(context, R.color.notification_accent))
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_EVENT)
      .setAutoCancel(true)
      .setContentIntent(pending)

    val startsAt = parseIso(scheduledAt)
    val now = System.currentTimeMillis()
    if (kind == "scheduled" && startsAt != null && startsAt > now) {
      // Cuenta regresiva del sistema hasta la hora anunciada; el aviso se retira 15 min después.
      builder
        .setWhen(startsAt)
        .setShowWhen(true)
        .setUsesChronometer(true)
        .setChronometerCountDown(true)
        .setTimeoutAfter(startsAt - now + 15 * 60_000L)
    }

    try {
      // Una notificación por sala: "ya empezó" reemplaza a "va a empezar".
      manager.notify("live:$tenant", 1, builder.build())
    } catch (e: SecurityException) {
      // Sin permiso POST_NOTIFICATIONS (Android 13+): no se muestra.
    }
  }

  /** Se llama también al iniciar la app (MainApplication): el canal existe antes del primer aviso. */
  fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val system = context.getSystemService(NotificationManager::class.java) ?: return
    if (system.getNotificationChannel(CHANNEL_ID) != null) return
    system.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, "En vivo", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Cuando una de tus salas va a empezar o ya está en vivo"
      },
    )
  }

  /**
   * Hora de inicio → milisegundos. Acepta milisegundos epoch y fechas ISO con o sin
   * milisegundos, en UTC ("…Z") o con zona ("…-05:00"). Antes solo aceptaba "…ss.SSSZ" y,
   * con cualquier otro formato, el aviso salía sin cuenta regresiva.
   */
  private fun parseIso(value: String?): Long? {
    if (value.isNullOrBlank()) return null
    value.trim().toLongOrNull()?.let { return if (it < 100_000_000_000L) it * 1000 else it }
    val patterns = listOf(
      "yyyy-MM-dd'T'HH:mm:ss.SSSXXX",
      "yyyy-MM-dd'T'HH:mm:ssXXX",
      "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
      "yyyy-MM-dd'T'HH:mm:ss'Z'",
    )
    for (pattern in patterns) {
      try {
        val format = SimpleDateFormat(pattern, Locale.US)
        format.timeZone = TimeZone.getTimeZone("UTC")
        format.isLenient = false
        format.parse(value.trim())?.let { return it.time }
      } catch (e: Exception) {
        // siguiente formato
      }
    }
    return null
  }
}
