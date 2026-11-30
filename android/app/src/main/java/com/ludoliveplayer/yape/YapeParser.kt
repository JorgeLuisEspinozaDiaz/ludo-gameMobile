package com.ludoliveplayer.yape

import java.security.MessageDigest

/**
 * Filtro de las notificaciones de Yape. La app solo decide QUÉ enviar (avisos de "te envió un
 * pago" de la app de Yape); el monto y el código los interpreta el servidor (así un cambio de
 * redacción de Yape se corrige sin actualizar la app). Ningún otro aviso del celular sale de aquí.
 */
object YapeParser {
  /** Paquete oficial de Yape (BCP). Por si cambia, se acepta cualquier paquete que diga "yape". */
  private const val YAPE_PACKAGE = "com.bcp.innovacxion.yapeapp"

  private val PAYMENT = Regex("te\\s+envi[oó]\\s+un\\s+pago", RegexOption.IGNORE_CASE)
  private val CODE = Regex("seguridad", RegexOption.IGNORE_CASE)

  fun isYape(packageName: String?): Boolean =
    packageName != null && (packageName == YAPE_PACKAGE || packageName.contains("yape", ignoreCase = true))

  /** "Emilda Alb* te envió un pago por S/ 3. El cód. de seguridad es: 511" */
  fun looksLikePayment(text: String): Boolean = PAYMENT.containsMatchIn(text) && CODE.containsMatchIn(text)

  /** Huella estable de una notificación: el mismo aviso nunca se envía dos veces. */
  fun key(packageName: String, postTime: Long, title: String, text: String): String {
    val digest = MessageDigest.getInstance("SHA-256").digest("$packageName|$postTime|$title|$text".toByteArray())
    return "yp_" + digest.joinToString("") { "%02x".format(it) }.take(40)
  }
}
