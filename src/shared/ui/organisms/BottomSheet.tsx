import { X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, IconButton } from '../atoms';
import { ToastHost } from './ToastHost';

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

/**
 * Organismo: hoja que sube desde abajo (como las "sheet-up" de la web móvil). Se cierra con
 * la X, tocando fuera o deslizando hacia abajo (Gesture Handler 3 + Reanimated en el hilo de UI).
 */
export function BottomSheet({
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
  // Sigue montada mientras corre la animación de cierre.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const y = useSharedValue(CLOSED);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      y.value = withSpring(0, { damping: 22, stiffness: 220 });
      backdrop.value = withTiming(1, { duration: 220 });
    } else {
      backdrop.value = withTiming(0, { duration: 200 });
      y.value = withTiming(CLOSED, { duration: 220 }, done => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, y, backdrop]);

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: e => {
      'worklet';
      y.value = Math.max(0, e.translationY);
    },
    onDeactivate: e => {
      'worklet';
      if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(onClose);
      else y.value = withSpring(0, { damping: 20 });
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* En Android un Modal es otra ventana: necesita su propio root de gestos. */}
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="Cerrar"
          />
        </Animated.View>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.bottom}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.surface,
                borderColor: theme.line,
                paddingBottom: Math.max(insets.bottom, space.md),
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
                    onPress={onClose}
                  />
                </View>
              </View>
            </GestureDetector>
            {scroll ? (
              <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>
            ) : (
              <View style={[styles.content, styles.shrink]}>{children}</View>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
        <ToastHost />
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.55)' },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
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
