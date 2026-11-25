import { DrawerActions, useNavigation } from '@react-navigation/native';
import { Menu } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSessionStore } from '@/auth';
import { useTheme } from '@/shared/theme/theme';
import { Avatar, Icon } from '@/shared/ui';

/** Botón del jugador (avatar + ☰): abre el menú lateral con su información. */
export function MenuButton() {
  const theme = useTheme();
  const navigation = useNavigation();
  const name = useSessionStore(s => s.session?.displayName ?? '?');
  return (
    <Pressable
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      accessibilityRole="button"
      accessibilityLabel="Abrir menú del jugador"
      style={styles.btn}
      hitSlop={6}
    >
      <Avatar name={name} size={34} ring={theme.goldLight} />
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
