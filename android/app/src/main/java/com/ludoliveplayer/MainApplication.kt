package com.ludoliveplayer

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.livekit.reactnative.LiveKitReactNative
import com.livekit.reactnative.audio.AudioType
import com.ludoliveplayer.giftvideo.GiftVideoPackage
import com.ludoliveplayer.nativeapp.LudoNativePackage
import com.ludoliveplayer.yape.YapePackage
import com.ludoliveplayer.push.LiveNotifications

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      // + LudoNative: splash, avisos push y foto de perfil; GiftVideo: videos de regalos.
      packageList =
        PackageList(this).packages.apply {
          add(LudoNativePackage())
          add(GiftVideoPackage())
          add(YapePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // LiveKit (video del en vivo) antes de iniciar React Native. El jugador solo recibe la
    // transmisión: audio de reproducción multimedia (volumen de medios, sin cancelación de eco).
    LiveKitReactNative.setup(this, AudioType.MediaAudioType())
    // Canal "En vivo" listo desde el arranque: los avisos que arma el sistema (app cerrada)
    // usan este canal de prioridad alta y no el genérico de Firebase.
    LiveNotifications.ensureChannel(this)
    loadReactNative(this)
  }
}
