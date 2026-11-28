import { LogOut, UserRound } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, BottomSheet, Button, Icon } from '@/shared/ui';
import { useOwnerStore } from '../store/ownerStore';

/** Cuenta global abierta (sin corona): quién es y cerrar sesión. */
export function GlobalAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useTheme();
  const account = useOwnerStore(s => s.account);
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={account?.displayName ?? 'Cuenta'}
      subtitle={account ? `@${account.username}` : undefined}
      leading={<Icon icon={UserRound} size={20} color={theme.goldLight} />}
    >
      <View style={styles.body}>
        <AppText tone="muted">
          Con esta cuenta entras a cualquier sala y regalas con tus monedas globales. Tu mochila es
          distinta en cada sala.
        </AppText>
        <Button
          title="Cerrar sesión"
          icon={LogOut}
          variant="ghost"
          onPress={() => {
            onClose();
            void useOwnerStore.getState().logout();
          }}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({ body: { gap: space.md, paddingBottom: space.md } });
