import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, Gift } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';
import { useTheme } from '@/shared/theme/theme';
import { EmptyState, IconButton, ScreenTemplate } from '@/shared/ui';
import { useBonuses } from '../api/backpackQueries';
import { AttendanceCard, WelcomeBonusCard } from '../components/BonusCards';

/** Bonos: bienvenida (una vez) y asistencia semanal. */
export function BonusesScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { data: bonus, isLoading, refetch, isRefetching } = useBonuses();
  return (
    <ScreenTemplate
      title="Bonos"
      headerLeft={
        <IconButton
          icon={ChevronLeft}
          label="Volver"
          onPress={() => navigation.goBack()}
        />
      }
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
    >
      {isLoading ? <ActivityIndicator color={theme.goldLight} /> : null}
      {bonus?.welcome?.enabled ? (
        <WelcomeBonusCard welcome={bonus.welcome} />
      ) : null}
      {bonus?.enabled ? <AttendanceCard bonus={bonus} /> : null}
      {bonus && !bonus.enabled && !bonus.welcome?.enabled ? (
        <EmptyState
          icon={Gift}
          message="La sala no tiene bonos activos por ahora."
        />
      ) : null}
    </ScreenTemplate>
  );
}
