package com.ludoliveplayer.yape

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.ludoliveplayer.R

/**
 * Mantiene viva la app mientras la auto-confirmación con Yape está encendida, con una
 * notificación fija ("Confirmando recargas con Yape"). Sin esto, Android (sobre todo Xiaomi/MIUI)
 * congela o cierra la app en segundo plano y el lector deja de recibir los avisos de Yape aunque
 * el permiso siga activo. El lector (YapeNotificationListener) vive en el mismo proceso.
 *
 * Se inicia desde la app en primer plano (Android 12+ no deja iniciarlo desde segundo plano) y se
 * detiene al apagar la auto-confirmación o cerrar la sesión del dueño.
 */
class YapeKeepAliveService : Service() {

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    running = true
  }

  override fun onDestroy() {
    running = false
    super.onDestroy()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // Primero siempre el aviso: Android exige startForeground() tras startForegroundService(),
    // aunque enseguida se detenga (si no, cierra la app).
    try {
      val notification = build(applicationContext)
      if (Build.VERSION.SDK_INT >= 34) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
    } catch (e: Exception) {
      Log.w(TAG, "No se pudo mantener el lector en primer plano", e)
      stopSelf()
      return START_NOT_STICKY
    }
    if (!YapeStore.active(applicationContext)) {
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
      return START_NOT_STICKY
    }
    // Si Android lo cierra por memoria, lo vuelve a crear apenas pueda.
    return START_STICKY
  }

  companion object {
    private const val TAG = "LudoYape"
    private const val CHANNEL_ID = "yape-lector"
    private const val NOTIFICATION_ID = 4417

    /** El aviso fijo está activo (la app se mantiene viva). */
    @Volatile var running = false

    /** Arranca (o confirma) el servicio. Solo funciona con la app en primer plano: si no, no hace nada. */
    fun start(ctx: Context) {
      if (running || !YapeStore.active(ctx)) return
      try {
        ContextCompat.startForegroundService(ctx, Intent(ctx, YapeKeepAliveService::class.java))
      } catch (e: Exception) {
        // Android 12+ con la app en segundo plano: se reintenta la próxima vez que se abra la app.
        Log.w(TAG, "Servicio del lector no iniciado", e)
      }
    }

    fun stop(ctx: Context) {
      try {
        ctx.stopService(Intent(ctx, YapeKeepAliveService::class.java))
      } catch (e: Exception) {
        Log.w(TAG, "Servicio del lector no detenido", e)
      }
    }

    private fun build(ctx: Context): Notification {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val manager = ctx.getSystemService(NotificationManager::class.java)
        if (manager?.getNotificationChannel(CHANNEL_ID) == null) {
          manager?.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "Confirmación con Yape", NotificationManager.IMPORTANCE_LOW).apply {
              description = "Aviso fijo mientras este celular confirma solo las recargas pagadas por Yape"
              setShowBadge(false)
              setSound(null, null)
              enableVibration(false)
            },
          )
        }
      }
      val open = Intent(Intent.ACTION_VIEW, Uri.parse("ludolive://dueno")).setPackage(ctx.packageName)
      val pending = PendingIntent.getActivity(ctx, NOTIFICATION_ID, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      return NotificationCompat.Builder(ctx, CHANNEL_ID)
        .setSmallIcon(R.drawable.ic_stat_live)
        .setColor(ContextCompat.getColor(ctx, R.color.notification_accent))
        .setContentTitle("Confirmando recargas con Yape")
        .setContentText("Las recargas pagadas por Yape se aprueban solas.")
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setSilent(true)
        .setPriority(NotificationCompat.PRIORITY_LOW)
        .setCategory(NotificationCompat.CATEGORY_SERVICE)
        .setContentIntent(pending)
        .build()
    }
  }
}
