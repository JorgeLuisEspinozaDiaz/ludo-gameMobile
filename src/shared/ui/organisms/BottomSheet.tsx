import { X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  BackHandler,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useKeyboardLift } from '@/shared/hooks/useKeyboardLift';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, IconButton } from '../atoms';
import { Portal } from './Portal';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Ícono/gema a la izquierda del título. */
  leading?: ReactNode;
  children: ReactNode;
  /** false = el contenido maneja su propio scroll. */
  scroll?: boolean;
}

const CLOSED = 900;
/** Subida/bajada suave y corta, sin rebote: no distrae del juego. */
const OPEN_MS = 220;
const CLOSE_MS = 180;
const EASE_OUT = Easing.out(Easing.cubic);
const EASE_IN = Easing.in(Easing.cubic);

/**
 * Organismo: hoja que sube desde abajo (como las "sheet-up" de la web móvil). Se cierra con
 * la X, tocando fuera, deslizando hacia abajo o con el botón Atrás de Android.
 *
 * Se dibuja con un Portal en la raíz de la app (no con <Modal>): así recibe los eventos del
 * teclado y sube por encima de él. Con un Modal en Android edge-to-edge el teclado tapaba la
 * hoja (p. ej. el PIN al tocar "Jugar").
 */
export function BottomSheet(props: BottomSheetProps) {
  return (
    <Portal>
      <SheetLayer {...props} />
    </Portal>
  );
}

function SheetLayer({
  visible,
  onClose,
  title,
  subtitle,
  leading,
  children,
  scroll = true,
}: BottomSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  // Sigue montada mientras corre la animación de cierre.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  const [layerHeight, setLayerHeight] = useState(window.height);
  const { lift, height: keyboard } = useKeyboardLift(mounted);

  const y = useSharedValue(CLOSED);
  const backdrop = useSharedValue(0);

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  useEffect(() => {
    if (visible) {
      y.value = withTiming(0, { duration: OPEN_MS, easing: EASE_OUT });
      backdrop.value = withTiming(1, { duration: OPEN_MS });
    } else {
      Keyboard.dismiss();
      backdrop.value = withTiming(0, { duration: CLOSE_MS });
      y.value = withTiming(CLOSED, { duration: CLOSE_MS, easing: EASE_IN }, done => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, y, backdrop]);

  // Botón Atrás de Android: cierra la hoja (el sistema cierra antes el teclado si está abierto).
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: e => {
      'worklet';
      y.value = Math.max(0, e.translationY);
    },
    onDeactivate: e => {
      'worklet';
      if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(close);
      else y.value = withTiming(0, { duration: 160, easing: EASE_OUT });
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const liftStyle = useAnimatedStyle(() => ({ paddingBottom: lift.value }));

  if (!mounted) return null;

  // Con teclado: la hoja cabe entre la barra de estado y el teclado (su contenido hace scroll).
  const maxHeight = Math.max(
    220,
    Math.min(
      layerHeight * 0.88,
      layerHeight - keyboard - insets.top - space.md,
    ),
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? 'auto' : 'none'}
      onLayout={e => setLayerHeight(e.nativeEvent.layout.height)}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Cerrar"
        />
      </Animated.View>
      <Animated.View
        style={[styles.bottom, liftStyle]}
        pointerEvents="box-none"
      >
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              maxHeight,
              backgroundColor: theme.surface,
              borderColor: theme.line,
              paddingBottom:
                keyboard > 0 ? space.sm : Math.max(insets.bottom, space.md),
            },
            sheetStyle,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View>
              <View style={styles.grabber} />
              <View style={[styles.header, { borderColor: theme.line }]}>
                {leading}
                <View style={styles.titles}>
                  <AppText variant="subtitle" numberOfLines={2}>
                    {title}
                  </AppText>
                  {subtitle ? (
                    <AppText variant="caption" tone="muted">
                      {subtitle}
                    </AppText>
                  ) : null}
                </View>
                <IconButton
                  icon={X}
                  label="Cerrar"
                  size={32}
                  background="rgba(255,255,255,0.06)"
                  color={theme.muted}
                  onPress={close}
                />
              </View>
            </View>
          </GestureDetector>
          {scroll ? (
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="none"
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.content, styles.shrink]}>{children}</View>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.55)' },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  grabber: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: space.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 1,
  },
  titles: { flex: 1, gap: 2 },
  content: { padding: space.lg, gap: space.md },
  shrink: { flexShrink: 1 },
});
