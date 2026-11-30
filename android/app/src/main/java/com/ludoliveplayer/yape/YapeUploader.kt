package com.ludoliveplayer.yape

import android.content.Context
import android.util.Log
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import org.json.JSONObject

/**
 * Envía la cola de pagos al servidor (POST /api/global/owner/yape-payments con la sesión del
 * dueño). Un hilo propio, de a uno; prueba cada servidor configurado (dominio de la plataforma y
 * de las salas). Sin internet, reintenta con espera creciente (30 s → 5 min) mientras haya cola.
 */
object YapeUploader {
  private const val TAG = "LudoYape"
  private const val PATH = "/api/global/owner/yape-payments"
  private val executor = Executors.newSingleThreadScheduledExecutor()
  /** Hay un reintento agendado que aún no empezó. */
  @Volatile private var retryPending = false
  private var retryDelayS = 30L

  fun flush(ctx: Context, done: ((Int) -> Unit)? = null) {
    val app = ctx.applicationContext
    executor.execute {
      val sent = try {
        flushNow(app)
      } catch (e: Exception) {
        Log.w(TAG, "Envío de pagos falló", e)
        0
      }
      done?.invoke(sent)
    }
  }

  private fun flushNow(ctx: Context): Int {
    val token = YapeStore.token(ctx) ?: return 0
    val origins = YapeStore.origins(ctx)
    if (origins.isEmpty()) return 0
    var sent = 0
    for (event in YapeStore.queue(ctx)) {
      if (tooOld(event)) {
        YapeStore.done(ctx, event, "DROPPED")
        continue
      }
      val (code, body) = post(origins, token, event)
      when {
        code in 200..299 -> {
          val status = try {
            JSONObject(body ?: "{}").optString("status", "SENT")
          } catch (e: Exception) {
            "SENT"
          }
          YapeStore.done(ctx, event, status)
          YapeStore.setError(ctx, null)
          sent++
        }
        code == 400 || code == 422 -> YapeStore.done(ctx, event, "DROPPED") // datos inválidos: no se reintenta
        code == 401 || code == 403 -> {
          YapeStore.setError(ctx, "La sesión del panel venció: vuelve a entrar con tu cuenta.")
          return sent
        }
        else -> {
          YapeStore.setError(ctx, "Sin conexión con el servidor: se reintentará solo.")
          scheduleRetry(ctx)
          return sent
        }
      }
    }
    retryDelayS = 30L
    return sent
  }

  @Synchronized
  private fun scheduleRetry(ctx: Context) {
    if (retryPending) return
    retryPending = true
    val delay = retryDelayS
    retryDelayS = (retryDelayS * 2).coerceAtMost(300L)
    executor.schedule(
      Runnable {
        retryPending = false
        try {
          if (YapeStore.queued(ctx) > 0) flushNow(ctx)
        } catch (e: Exception) {
          Log.w(TAG, "Reintento de envío falló", e)
        }
      },
      delay,
      TimeUnit.SECONDS,
    )
  }

  private fun tooOld(event: JSONObject): Boolean =
    try {
      val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
      val at = fmt.parse(event.getString("postedAt"))?.time ?: return false
      System.currentTimeMillis() - at > YapeStore.MAX_AGE_MS
    } catch (e: Exception) {
      false
    }

  /** Prueba cada servidor; el primero que responda (con la API, no un 404 de otro host) vale. */
  private fun post(origins: List<String>, token: String, event: JSONObject): Pair<Int, String?> {
    val payload = event.toString().toByteArray(Charsets.UTF_8)
    for (origin in origins) {
      var conn: HttpURLConnection? = null
      try {
        conn = (URL(origin + PATH).openConnection() as HttpURLConnection).apply {
          requestMethod = "POST"
          connectTimeout = 8000
          readTimeout = 12000
          doOutput = true
          setRequestProperty("Content-Type", "application/json")
          setRequestProperty("Accept", "application/json")
          setRequestProperty("x-global-token", token)
        }
        conn.outputStream.use { it.write(payload) }
        val code = conn.responseCode
        val body = (if (code < 400) conn.inputStream else conn.errorStream)?.bufferedReader()?.use { it.readText() }
        if (code == 404 && body?.contains("statusCode") != true) continue
        return code to body
      } catch (e: IOException) {
        // Este servidor no responde: el siguiente.
      } finally {
        conn?.disconnect()
      }
    }
    return -1 to null
  }
}
