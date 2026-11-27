import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, Keyframe } from 'react-native-reanimated';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Button, type ButtonVariant } from '../atoms';

export interface DialogProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  children?: ReactNode;
  /** Ilustración centrada sobre el título (trofeo, ícono grande…). */
  hero?: ReactNode;
  /** Botón principal (confirmar). */
  confirmLabel?: string;
  confirmVariant?: ButtonVariant;
  onConfirm?: () => void;
  /** Botón secundario (por defecto "Cancelar"; null = sin botón). */
  cancelLabel?: string | null;
  loading?: boolean;
}

/** Aparece con un leve fundido y escala (sin rebote). */
const CARD_IN = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.96 }] },
  100: { opacity: 1, transform: [{ scale: 1 }] },
}).duration(180);

/** Organismo: diálogo centrado (confirmaciones, avisos importantes). */
export function Dialog({
  visible,
  onClose,
  title,
  message,
  children,
  hero,
  confirmLabel,
  confirmVariant = 'gold',
  onConfirm,
  cancelLabel = 'Cancelar',
  loading,
}: DialogProps) {
  const theme = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(150)}
        style={[StyleSheet.absoluteFill, styles.backdrop]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Cerrar"
        />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View
          entering={CARD_IN}
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
          accessibilityViewIsModal
        >
          {hero}
          <AppText
            variant="title"
            align={hero ? 'center' : undefined}
            style={{ fontSize: 20 }}
          >
            {title}
          </AppText>
          {message ? (
            <AppText variant="body" tone="muted" align={hero ? 'center' : undefined}>
              {message}
            </AppText>
          ) : null}
          {children}
          <View style={styles.actions}>
            {onConfirm && confirmLabel ? (
              <Button
                title={confirmLabel}
                variant={confirmVariant}
                onPress={onConfirm}
                loading={loading}
              />
            ) : null}
            {cancelLabel ? (
              <Button
                title={cancelLabel}
                variant="ghost"
                onPress={onClose}
                disabled={loading}
              />
            ) : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.65)' },
  center: { flex: 1, justifyContent: 'center', padding: space.xl },
  card: {
    borderRadius: radius.xl + 2,
    borderWidth: 1,
    padding: space.xl,
    gap: space.md,
  },
  actions: { gap: space.sm, marginTop: space.xs },
});
