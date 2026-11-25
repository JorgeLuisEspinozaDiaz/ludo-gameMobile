import {
  useNavigation,
  type DrawerActionHelpers,
  type ParamListBase,
} from '@react-navigation/native';
import { BellRing, Menu, Trophy, Wallet, Radio } from 'lucide-react-native';
import { View } from 'react-native';
import { space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Icon,
  IconButton,
  ScreenTemplate,
  Surface,
} from '@/shared/ui';
import { NotificationPermissionCard } from '../components/NotificationPermissionCard';

const TOPICS = [
  {
    icon: Radio,
    title: 'Empieza el en vivo',
    text: 'Cuando el organizador inicia o programa la transmisión.',
  },
  {
    icon: Trophy,
    title: 'Ganaste una ronda o un reto',
    text: 'Tu premio llega al instante a la Mochila.',
  },
  {
    icon: Wallet,
    title: 'Cobros y retiros',
    text: 'Cuando el organizador aprueba o rechaza tu cobro.',
  },
];

/** Pantalla del menú: estado del permiso de notificaciones y qué se avisa. */
export function NotificationsScreen() {
  const theme = useTheme();
  const navigation = useNavigation<DrawerActionHelpers<ParamListBase>>();
  return (
    <ScreenTemplate
      title="Notificaciones"
      headerLeft={
        <IconButton
          icon={Menu}
          label="Abrir menú"
          onPress={() => navigation.openDrawer()}
        />
      }
    >
      <NotificationPermissionCard />
      <Surface style={{ gap: space.md }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}
        >
          <Icon icon={BellRing} size={16} color={theme.goldLight} />
          <AppText variant="bodyStrong">¿De qué te avisamos?</AppText>
        </View>
        {TOPICS.map(t => (
          <View key={t.title} style={{ flexDirection: 'row', gap: space.md }}>
            <Icon icon={t.icon} size={18} color={theme.neonLight} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">{t.title}</AppText>
              <AppText variant="caption" tone="muted">
                {t.text}
              </AppText>
            </View>
          </View>
        ))}
      </Surface>
    </ScreenTemplate>
  );
}
