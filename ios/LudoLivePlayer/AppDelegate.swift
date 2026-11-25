import UIKit
import livekit_react_native

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // LiveKit (video del en vivo) antes de cualquier inicialización de React Native.
    LivekitReactNative.setup()
    return true
  }
}
