package com.ludoliveplayer.giftvideo

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.PixelFormat
import android.graphics.SurfaceTexture
import android.media.MediaPlayer
import android.opengl.GLES11Ext
import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Surface
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10

/**
 * Video de regalo con transparencia (formato "alpha lado a lado", el mismo de AlphaPlayer de
 * ByteDance): cada cuadro trae a la IZQUIERDA la transparencia (gris = opacidad) y a la DERECHA el
 * color premultiplicado. Un shader OpenGL junta ambas mitades y la superficie translúcida se dibuja
 * encima de todo (setZOrderOnTop), así el en vivo se ve detrás.
 *
 * Reproduce con MediaPlayer del sistema (decodificador por hardware, sin librerías extra) archivos
 * de assets/gifts/<id>.mp4. `onEnded(ok)` avisa al terminar o si el video no se pudo reproducir.
 */
@SuppressLint("ViewConstructor")
class AlphaVideoView(context: Context, private val onEnded: (Boolean) -> Unit) : GLSurfaceView(context) {

  private val main = Handler(Looper.getMainLooper())
  private val renderer = Renderer()
  private var player: MediaPlayer? = null
  private var pendingAsset: String? = null
  private var surface: Surface? = null
  @Volatile private var finished = false

  init {
    setEGLContextClientVersion(2)
    setEGLConfigChooser(8, 8, 8, 8, 0, 0)
    holder.setFormat(PixelFormat.TRANSLUCENT)
    setZOrderOnTop(true)
    setRenderer(renderer)
    renderMode = RENDERMODE_WHEN_DIRTY
  }

  /** Reproduce `assets/gifts/<id>.mp4` (una sola vez). */
  fun setAsset(id: String?) {
    if (id.isNullOrBlank() || id == pendingAsset) return
    pendingAsset = id
    finished = false
    if (surface != null) start(id)
  }

  private fun start(id: String) {
    releasePlayer()
    val s = surface ?: return
    try {
      val fd = context.assets.openFd("gifts/$id.mp4")
      val mp = MediaPlayer()
      mp.setDataSource(fd.fileDescriptor, fd.startOffset, fd.length)
      fd.close()
      mp.setSurface(s)
      mp.isLooping = false
      mp.setVolume(0f, 0f)
      mp.setOnVideoSizeChangedListener { _, w, h -> renderer.setVideoSize(w, h) }
      mp.setOnPreparedListener { it.start() }
      mp.setOnCompletionListener { finish(true) }
      mp.setOnErrorListener { _, what, extra ->
        Log.w(TAG, "Video de regalo $id no se pudo reproducir ($what/$extra)")
        finish(false)
        true
      }
      mp.prepareAsync()
      player = mp
    } catch (e: Exception) {
      Log.w(TAG, "Video de regalo $id no disponible", e)
      finish(false)
    }
  }

  private fun finish(ok: Boolean) {
    if (finished) return
    finished = true
    renderer.clearFrame()
    requestRender()
    main.post { onEnded(ok) }
  }

  private fun releasePlayer() {
    player?.run {
      setOnCompletionListener(null)
      setOnErrorListener(null)
      try {
        stop()
      } catch (_: IllegalStateException) {
      }
      release()
    }
    player = null
  }

  fun release() {
    releasePlayer()
    surface?.release()
    surface = null
  }

  override fun onDetachedFromWindow() {
    release()
    super.onDetachedFromWindow()
  }

  /** La superficie del video ya existe (hilo GL): arranca lo pendiente en el hilo principal. */
  private fun onSurfaceReady(texture: SurfaceTexture) {
    main.post {
      surface?.release()
      surface = Surface(texture)
      pendingAsset?.let { if (!finished) start(it) }
    }
  }

  private inner class Renderer : GLSurfaceView.Renderer, SurfaceTexture.OnFrameAvailableListener {
    private var program = 0
    private var textureId = 0
    private var texture: SurfaceTexture? = null
    private val stMatrix = FloatArray(16)
    @Volatile private var frameAvailable = false
    @Volatile private var hasFrame = false
    @Volatile private var videoW = 0
    @Volatile private var videoH = 0
    private var viewW = 1
    private var viewH = 1
    private val quad: FloatBuffer =
      ByteBuffer.allocateDirect(4 * 4 * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()

    fun setVideoSize(w: Int, h: Int) {
      videoW = w
      videoH = h
    }

    fun clearFrame() {
      hasFrame = false
    }

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
      program = buildProgram()
      val ids = IntArray(1)
      GLES20.glGenTextures(1, ids, 0)
      textureId = ids[0]
      GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, textureId)
      GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
      GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
      GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
      GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)
      val st = SurfaceTexture(textureId)
      st.setOnFrameAvailableListener(this)
      texture = st
      onSurfaceReady(st)
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
      viewW = width.coerceAtLeast(1)
      viewH = height.coerceAtLeast(1)
      GLES20.glViewport(0, 0, width, height)
    }

    override fun onFrameAvailable(surfaceTexture: SurfaceTexture?) {
      frameAvailable = true
      requestRender()
    }

    override fun onDrawFrame(gl: GL10?) {
      GLES20.glClearColor(0f, 0f, 0f, 0f)
      GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
      val st = texture ?: return
      if (frameAvailable) {
        frameAvailable = false
        try {
          st.updateTexImage()
          st.getTransformMatrix(stMatrix)
          hasFrame = true
        } catch (e: Exception) {
          return
        }
      }
      if (!hasFrame || finished) return

      // Encaja la mitad visible (ancho/2 × alto) dentro de la vista, centrada.
      val content = if (videoW > 0 && videoH > 0) (videoW / 2f) / videoH else 1f
      val view = viewW.toFloat() / viewH
      val sx = if (view > content) content / view else 1f
      val sy = if (view > content) 1f else view / content
      quad.clear()
      quad.put(
        floatArrayOf(
          -sx, -sy, 0f, 0f,
          sx, -sy, 1f, 0f,
          -sx, sy, 0f, 1f,
          sx, sy, 1f, 1f,
        ),
      )
      quad.position(0)

      GLES20.glUseProgram(program)
      val aPos = GLES20.glGetAttribLocation(program, "aPosition")
      val aTex = GLES20.glGetAttribLocation(program, "aTexCoord")
      quad.position(0)
      GLES20.glVertexAttribPointer(aPos, 2, GLES20.GL_FLOAT, false, 16, quad)
      GLES20.glEnableVertexAttribArray(aPos)
      quad.position(2)
      GLES20.glVertexAttribPointer(aTex, 2, GLES20.GL_FLOAT, false, 16, quad)
      GLES20.glEnableVertexAttribArray(aTex)
      GLES20.glUniformMatrix4fv(GLES20.glGetUniformLocation(program, "uSTMatrix"), 1, false, stMatrix, 0)
      GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
      GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, textureId)
      GLES20.glUniform1i(GLES20.glGetUniformLocation(program, "sTexture"), 0)
      GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
    }

    private fun buildProgram(): Int {
      val vs = compile(GLES20.GL_VERTEX_SHADER, VERTEX)
      val fs = compile(GLES20.GL_FRAGMENT_SHADER, FRAGMENT)
      val p = GLES20.glCreateProgram()
      GLES20.glAttachShader(p, vs)
      GLES20.glAttachShader(p, fs)
      GLES20.glLinkProgram(p)
      return p
    }

    private fun compile(type: Int, src: String): Int {
      val s = GLES20.glCreateShader(type)
      GLES20.glShaderSource(s, src)
      GLES20.glCompileShader(s)
      val ok = IntArray(1)
      GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, ok, 0)
      if (ok[0] == 0) Log.e(TAG, "Shader: ${GLES20.glGetShaderInfoLog(s)}")
      return s
    }
  }

  companion object {
    private const val TAG = "AlphaVideoView"

    // Coordenadas de la mitad izquierda (alpha) y derecha (color) del cuadro, transformadas por
    // la matriz del SurfaceTexture.
    private const val VERTEX = """
      attribute vec4 aPosition;
      attribute vec4 aTexCoord;
      uniform mat4 uSTMatrix;
      varying vec2 vAlpha;
      varying vec2 vColor;
      void main() {
        gl_Position = aPosition;
        vAlpha = (uSTMatrix * vec4(aTexCoord.x * 0.5, aTexCoord.y, 0.0, 1.0)).xy;
        vColor = (uSTMatrix * vec4(aTexCoord.x * 0.5 + 0.5, aTexCoord.y, 0.0, 1.0)).xy;
      }
    """

    // El color ya viene premultiplicado (renderizado sobre negro): sale tal cual con su alpha.
    private const val FRAGMENT = """
      #extension GL_OES_EGL_image_external : require
      precision mediump float;
      varying vec2 vAlpha;
      varying vec2 vColor;
      uniform samplerExternalOES sTexture;
      void main() {
        float a = texture2D(sTexture, vAlpha).r;
        vec3 c = texture2D(sTexture, vColor).rgb;
        gl_FragColor = vec4(min(c, vec3(a)), a);
      }
    """
  }
}
