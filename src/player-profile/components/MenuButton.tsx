import { DrawerActions, useNavigation } from '@react-navigation/native';
import { Menu, UserRound } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { useTheme } from '@/shared/theme/theme';
import { Avatar, Icon } from '@/shared/ui';

/**
 * Botón del jugador (avatar + ☰, arriba a la izquierda): abre el menú lateral con la mochila de la
 * sala visible. Sin cuenta en esa sala se ve el ícono de usuario genérico.
 */
export function MenuButton() {
  const theme = useTheme();
  const navigation = useNavigation();
  const name = useSessionStore(s => s.session?.displayName ?? null);
  const avatar = useSessionStore(s =>
    absoluteUrl(s.tenantKey, s.session?.avatarUrl),
  );
  return (
    <Pressable
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      accessibilityRole="button"
      accessibilityLabel="Abrir menú del jugador"
      style={styles.btn}
      hitSlop={6}
    >
      {name ? (
        <Avatar name={name} uri={avatar} size={34} ring={theme.goldLight} />
      ) : (
        <View style={[styles.guest, { borderColor: theme.goldLight }]}>
          <Icon icon={UserRound} size={18} color="#fff" />
        </View>
      )}
      <View style={[styles.badge, { backgroundColor: theme.gold }]}>
        <Icon icon={Menu} size={10} color={theme.onAccent} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guest: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  badge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
