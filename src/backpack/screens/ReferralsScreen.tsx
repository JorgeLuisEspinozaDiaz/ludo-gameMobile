import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';
import { useSessionStore } from '@/auth';
import { watchUrlFor } from '@/shared/config/app.config';
import { useTheme } from '@/shared/theme/theme';
import { IconButton, ScreenTemplate } from '@/shared/ui';
import { useBonuses, useReferrals } from '../api/backpackQueries';
import { ReferralsCard } from '../components/ReferralsCard';

/** Referidos: link personal, comisión y su historial. */
export function ReferralsScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const { data: bonus } = useBonuses();
  const { data, refetch, isRefetching } = useReferrals();
  const link =
    bonus?.referralCode && tenantKey
      ? watchUrlFor(tenantKey, bonus.referralCode)
      : '';
  return (
    <ScreenTemplate
      title="Referidos"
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
      {data && link ? (
        <ReferralsCard
          data={data}
          link={link}
          percent={
            bonus?.referralEnabled ? bonus.referralPercent ?? null : null
          }
        />
      ) : (
        <ActivityIndicator color={theme.goldLight} />
      )}
    </ScreenTemplate>
  );
}
