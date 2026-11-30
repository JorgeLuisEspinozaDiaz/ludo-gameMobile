package com.ludoliveplayer.yape

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

/**
 * Estado de la auto-confirmación en este celular (preferencias privadas de la app):
 *  - sesión de la cuenta global dueña (token) y servidores a los que se envía;
 *  - interruptor encendido/apagado;
 *  - cola de pagos por enviar (sin internet se reintenta) y los últimos enviados (sin repetir).
 */
object YapeStore {
  private const val PREFS = "ludo_yape"
  private const val MAX_QUEUE = 50
  private const val MAX_SENT_KEYS = 200
  private const val MAX_RECENT = 15
  /** Un pago más viejo que esto ya no empareja (el servidor usa una ventana de 30 min). */
  const val MAX_AGE_MS = 3 * 60 * 60 * 1000L

  private fun prefs(ctx: Context): SharedPreferences = ctx.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun token(ctx: Context): String? = prefs(ctx).getString("token", null)?.takeIf { it.isNotBlank() }

  fun origins(ctx: Context): List<String> =
    prefs(ctx).getString("origins", "")!!.split('\n').map { it.trim().trimEnd('/') }.filter { it.startsWith("http") }

  fun enabled(ctx: Context): Boolean = prefs(ctx).getBoolean("enabled", true)

  fun active(ctx: Context): Boolean = enabled(ctx) && token(ctx) != null

  fun configure(ctx: Context, token: String, origins: List<String>) {
    prefs(ctx).edit().putString("token", token).putString("origins", origins.joinToString("\n")).remove("lastError").apply()
  }

  fun setEnabled(ctx: Context, on: Boolean) {
    prefs(ctx).edit().putBoolean("enabled", on).apply()
  }

  /** Se cerró la sesión del dueño: nada más se lee ni se envía. */
  @Synchronized
  fun clear(ctx: Context) {
    prefs(ctx).edit().remove("token").remove("queue").remove("lastError").apply()
  }

  fun lastError(ctx: Context): String? = prefs(ctx).getString("lastError", null)

  /** Último aviso de Yape (cualquiera) que vio el lector, y última vez que Android lo conectó. */
  fun markSeen(ctx: Context, postTime: Long) {
    if (postTime > lastYapeAt(ctx)) prefs(ctx).edit().putLong("lastYapeAt", postTime).apply()
  }

  fun lastYapeAt(ctx: Context): Long = prefs(ctx).getLong("lastYapeAt", 0L)

  fun markConnected(ctx: Context) {
    prefs(ctx).edit().putLong("lastConnectedAt", System.currentTimeMillis()).apply()
  }

  fun lastConnectedAt(ctx: Context): Long = prefs(ctx).getLong("lastConnectedAt", 0L)

  fun lastOkAt(ctx: Context): Long = prefs(ctx).getLong("lastOkAt", 0L)

  fun setError(ctx: Context, message: String?) {
    prefs(ctx).edit().apply { if (message == null) remove("lastError") else putString("lastError", message) }.apply()
  }

  private fun array(ctx: Context, name: String): JSONArray =
    try {
      JSONArray(prefs(ctx).getString(name, "[]"))
    } catch (e: Exception) {
      JSONArray()
    }

  private fun objects(arr: JSONArray): MutableList<JSONObject> = MutableList(arr.length()) { arr.getJSONObject(it) }

  private fun save(ctx: Context, name: String, items: List<Any>) {
    prefs(ctx).edit().putString(name, JSONArray(items).toString()).apply()
  }

  /** Agrega un pago a la cola si no se envió ni está esperando. true = es nuevo. */
  @Synchronized
  fun enqueue(ctx: Context, event: JSONObject): Boolean {
    val key = event.getString("notificationKey")
    val sent = array(ctx, "sentKeys")
    for (i in 0 until sent.length()) if (sent.getString(i) == key) return false
    val queue = objects(array(ctx, "queue"))
    if (queue.any { it.optString("notificationKey") == key }) return false
    queue.add(event)
    while (queue.size > MAX_QUEUE) queue.removeAt(0)
    save(ctx, "queue", queue)
    remember(ctx, event, "PENDING")
    return true
  }

  @Synchronized
  fun queue(ctx: Context): List<JSONObject> = objects(array(ctx, "queue"))

  @Synchronized
  fun queued(ctx: Context): Int = array(ctx, "queue").length()

  /** Enviado (o descartado): sale de la cola y su huella queda para no repetirlo. */
  @Synchronized
  fun done(ctx: Context, event: JSONObject, status: String) {
    val key = event.getString("notificationKey")
    save(ctx, "queue", objects(array(ctx, "queue")).filter { it.optString("notificationKey") != key })
    val sent = array(ctx, "sentKeys")
    val keys = MutableList(sent.length()) { sent.getString(it) }
    keys.add(key)
    while (keys.size > MAX_SENT_KEYS) keys.removeAt(0)
    save(ctx, "sentKeys", keys)
    if (status != "DROPPED") prefs(ctx).edit().putLong("lastOkAt", System.currentTimeMillis()).apply()
    remember(ctx, event, status)
  }

  /** Últimos avisos de Yape vistos en este celular (para el panel). */
  @Synchronized
  fun recent(ctx: Context): List<JSONObject> = objects(array(ctx, "recent"))

  private fun remember(ctx: Context, event: JSONObject, status: String) {
    val key = event.getString("notificationKey")
    val list = objects(array(ctx, "recent")).filter { it.optString("key") != key }.toMutableList()
    list.add(
      0,
      JSONObject()
        .put("key", key)
        .put("text", event.optString("text").take(160))
        .put("postedAt", event.optString("postedAt"))
        .put("status", status),
    )
    while (list.size > MAX_RECENT) list.removeAt(list.size - 1)
    save(ctx, "recent", list)
  }
}
