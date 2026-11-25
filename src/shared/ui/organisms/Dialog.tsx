import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Button, type ButtonVariant } from '../atoms';

export interface DialogProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  children?: ReactNode;
  /** Botón principal (confirmar). */
  confirmLabel?: string;
  confirmVariant?: ButtonVariant;
  onConfirm?: () => void;
  /** Botón secundario (por defecto "Cancelar"; null = sin botón). */
  cancelLabel?: string | null;
  loading?: boolean;
}

/** Organismo: diálogo centrado (confirmaciones, avisos importantes). */
export function Dialog({
  visible,
  onClose,
  title,
  message,
  children,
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
          entering={ZoomIn.springify().damping(15)}
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
          accessibilityViewIsModal
        >
          <AppText variant="title" style={{ fontSize: 20 }}>
            {title}
          </AppText>
          {message ? (
            <AppText variant="body" tone="muted">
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
