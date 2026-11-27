import { useEffect, useState } from 'react';
import { Keyboard, Platform, type KeyboardEvent } from 'react-native';
import {
  Easing,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Cuánto hay que subir el contenido pegado abajo para que el teclado no lo tape.
 *  - Android (edge-to-edge): la ventana NO se achica con el teclado; el evento trae la altura
 *    del teclado sin la barra de navegación, así que se le suma esa barra.
 *  - iOS: la altura del teclado ya incluye el área inferior.
 * Devuelve el valor animado (para el padding) y el valor actual (para layout en JS).
 */
export function useKeyboardLift(active = true): {
  lift: SharedValue<number>;
  height: number;
} {
  const insets = useSafeAreaInsets();
  const lift = useSharedValue(0);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!active) return;
    const toLift = (h: number) =>
      h <= 0 ? 0 : Platform.OS === 'android' ? h + insets.bottom : h;
    const apply = (h: number, duration = 220) => {
      lift.value = withTiming(h, {
        duration: duration || 220,
        easing: Easing.out(Easing.cubic),
      });
      setHeight(h);
    };
    // La hoja se abrió con el teclado ya visible.
    const metrics = Keyboard.isVisible() ? Keyboard.metrics() : undefined;
    if (metrics) apply(toLift(metrics.height), 0);

    const showEvt =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, (e: KeyboardEvent) =>
      apply(toLift(e.endCoordinates.height), e.duration),
    );
    const hide = Keyboard.addListener(hideEvt, (e: KeyboardEvent) =>
      apply(0, e.duration),
    );
    return () => {
      show.remove();
      hide.remove();
      lift.value = 0;
      setHeight(0);
    };
  }, [active, insets.bottom, lift]);

  return { lift, height };
}
