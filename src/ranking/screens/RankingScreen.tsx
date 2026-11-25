import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { History, Trophy } from 'lucide-react-native';
import type { RankingStackParamList } from '@/app/navigation/types';
import { useSessionStore } from '@/auth';
import { MenuButton } from '@/player-profile/components/MenuButton';
import { useTheme } from '@/shared/theme/theme';
import {
  Badge,
  Button,
  ScreenTemplate,
  SectionHeader,
  Surface,
} from '@/shared/ui';
import { RankingList } from '../components/RankingList';
import { useLiveRounds } from '../hooks/useLiveRounds';

/** Ranking de puntos (top 10 + mi puesto) y acceso a las rondas del en vivo. */
export function RankingScreen() {
  const theme = useTheme();
  const navigation =
    useNavigation<StackNavigationProp<RankingStackParamList>>();
  const me = useSessionStore(s => s.session?.userId);
  const { rounds, refetch, isRefetching } = useLiveRounds();
  return (
    <ScreenTemplate
      title="Ranking"
      subtitle="Puntos de ranking: no bajan al canjear"
      headerLeft={<MenuButton />}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
    >
      <Button
        title="Rondas del en vivo"
        icon={History}
        variant="ghost"
        trailing={
          rounds.length ? (
            <Badge
              text={String(rounds.length)}
              color={theme.onAccent}
              background={theme.gold}
            />
          ) : undefined
        }
        onPress={() => navigation.navigate('RoundsHistory')}
      />
      <Surface style={{ gap: 10 }}>
        <SectionHeader title="Top 10" icon={Trophy} />
        <RankingList me={me} />
      </Surface>
    </ScreenTemplate>
  );
}
