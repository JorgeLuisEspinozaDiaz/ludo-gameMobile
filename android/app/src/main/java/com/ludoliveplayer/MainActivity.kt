package com.ludoliveplayer

import android.os.Bundle
import android.os.SystemClock
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.ludoliveplayer.nativeapp.SplashState
import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory

class MainActivity : ReactActivity() {

  /** Nombre del componente raíz registrado en index.js. */
  override fun getMainComponentName(): String = "LudoLivePlayer"

  override fun onCreate(savedInstanceState: Bundle?) {
    // Splash nativo con la marca: se queda hasta que el feed tiene sus salas (hideSplash desde JS)
    // o, como máximo, SPLASH_MAX_MS (sin internet la app muestra su propio aviso).
    val shownAt = SystemClock.uptimeMillis()
    installSplashScreen().setKeepOnScreenCondition {
      !SplashState.ready && SystemClock.uptimeMillis() - shownAt < SPLASH_MAX_MS
    }
    // react-native-screens: restaura los fragments sin estado roto al recrear la Activity.
    supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()
    super.onCreate(savedInstanceState)
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  private companion object {
    const val SPLASH_MAX_MS = 8_000L
  }
}
