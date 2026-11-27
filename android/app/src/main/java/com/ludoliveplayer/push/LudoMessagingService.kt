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
import java.util.Date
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

  /** El token nuevo se registra la próxima vez que la app abre cada sala (useNativePushRegistration). */
  override fun onNewToken(token: String) = Unit
}

object LiveNotifications {
  private const val CHANNEL_ID = "en-vivo"

  fun show(context: Context, tenant: String, title: String, body: String, kind: String?, scheduledAt: String?) {
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return
    ensureChannel(context)

    val open = Intent(Intent.ACTION_VIEW, Uri.parse("ludolive://sala/${Uri.encode(tenant)}"))
      .setPackage(context.packageName)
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

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val system = context.getSystemService(NotificationManager::class.java) ?: return
    if (system.getNotificationChannel(CHANNEL_ID) != null) return
    system.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, "En vivo", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Cuando una de tus salas va a empezar o ya está en vivo"
      },
    )
  }

  /** "2026-11-26T20:15:00.000Z" (Date.toISOString del backend) → milisegundos. */
  private fun parseIso(value: String?): Long? {
    if (value.isNullOrBlank()) return null
    return try {
      val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
      format.timeZone = TimeZone.getTimeZone("UTC")
      format.parse(value)?.let(Date::getTime)
    } catch (e: Exception) {
      null
    }
  }
}
