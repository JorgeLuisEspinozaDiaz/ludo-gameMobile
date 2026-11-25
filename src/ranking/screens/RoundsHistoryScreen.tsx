import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ChevronLeft, History, Trophy } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import type { RankingStackParamList } from '@/app/navigation/types';
import { isBingoNumber, metaOf, tint } from '@/shared/lib/ludo';
import { formatTime } from '@/shared/lib/money';
import { useTheme } from '@/shared/theme/theme';
import type { LudoColor } from '@/shared/types/api';
import {
  AppText,
  EmptyState,
  Gem,
  Icon,
  IconButton,
  ListItem,
  ScreenTemplate,
  Surface,
} from '@/shared/ui';
import { useLiveRounds } from '../hooks/useLiveRounds';

/** Todas las rondas del en vivo (la más reciente arriba) con su color ganador. */
export function RoundsHistoryScreen() {
  const theme = useTheme();
  const navigation =
    useNavigation<StackNavigationProp<RankingStackParamList>>();
  const { rounds, numberOffset, isLoading, refetch, isRefetching } =
    useLiveRounds();
  return (
    <ScreenTemplate
      title="Rondas del en vivo"
      subtitle={
        rounds.length
          ? `${rounds.length} ${
              rounds.length === 1 ? 'ronda' : 'rondas'
            } · toca una para ver sus ganadores`
          : undefined
      }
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
      {!isLoading && !rounds.length ? (
        <EmptyState
          icon={History}
          message="Aún no hay rondas terminadas en este en vivo."
        />
      ) : null}
      {rounds.map((r, i) => {
        const color = r.winnerColor as LudoColor;
        const meta = metaOf(color);
        return (
          <Animated.View
            key={r.id}
            entering={FadeInRight.delay(Math.min(i, 10) * 40)}
          >
            <Surface
              padded={false}
              style={{
                borderColor: tint(meta.hex, 0.5),
                backgroundColor: tint(meta.hex, 0.12),
              }}
            >
              <ListItem
                chevron
                onPress={() =>
                  navigation.navigate('RoundDetail', { roundId: r.id })
                }
                title={`Ganó ${
                  isBingoNumber(color) ? `el ${color}` : meta.label
                }`}
                subtitle={`Ronda #${r.number + numberOffset}${
                  r.finishedAt ? ` · ${formatTime(r.finishedAt)}` : ''
                }`}
                leading={
                  <Gem color={color} size={36}>
                    {isBingoNumber(color) ? (
                      <AppText variant="bodyStrong" color="#fff">
                        {color}
                      </AppText>
                    ) : (
                      <Icon icon={Trophy} size={15} color={meta.ink} />
                    )}
                  </Gem>
                }
              />
            </Surface>
          </Animated.View>
        );
      })}
    </ScreenTemplate>
  );
}
