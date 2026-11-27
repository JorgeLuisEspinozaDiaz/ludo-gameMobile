import { Vibration } from 'react-native';

/**
 * Vibración corta de confirmación (compra, premio). Nunca debe tumbar la app: si el sistema la
 * rechaza (permiso, modo ahorro, dispositivo sin motor) simplemente no vibra.
 * Android necesita `android.permission.VIBRATE` en el AndroidManifest.
 */
export function haptic(pattern: number | number[] = 15) {
  try {
    Vibration.vibrate(pattern);
  } catch {
    /* sin vibración */
  }
}
