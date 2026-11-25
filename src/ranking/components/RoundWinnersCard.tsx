import { View } from 'react-native';
import { isBingoNumber, metaOf, optionLabel, tint } from '@/shared/lib/ludo';
import { formatSoles, formatTime } from '@/shared/lib/money';
import { space } from '@/shared/theme/theme';
import type { LudoColor, RoundHistoryItem } from '@/shared/types/api';
import { AppText, EmptyState, Gem, ListItem, Surface } from '@/shared/ui';

/** Ganadores de una ronda: quién tenía casillas del color ganador y cuánto cobró. */
export function RoundWinnersCard({
  round,
  numberOffset,
  me,
}: {
  round: RoundHistoryItem;
  numberOffset: number;
  me?: string;
}) {
  const color = round.winnerColor as LudoColor;
  const meta = metaOf(color);
  const byUser = new Map<
    string,
    { name: string; qty: number; prize: number }
  >();
  for (const p of round.purchases) {
    if (p.color !== color || p.status !== 'ACTIVE') continue;
    const cur = byUser.get(p.userId) ?? {
      name: p.displayName,
      qty: 0,
      prize: 0,
    };
    cur.qty += p.quantity;
    cur.prize += p.prizeCents;
    byUser.set(p.userId, cur);
  }
  const winners = [...byUser.entries()].sort((x, y) => y[1].prize - x[1].prize);
  return (
    <Surface padded={false}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          padding: space.md,
          backgroundColor: tint(meta.hex, 0.25),
        }}
      >
        <Gem color={color} size={28}>
          {isBingoNumber(color) ? (
            <AppText variant="micro" color="#fff">
              {color}
            </AppText>
          ) : null}
        </Gem>
        <AppText variant="bodyStrong">
          Ronda #{round.number + numberOffset}
        </AppText>
        <AppText variant="bodyStrong" color={meta.light}>
          {optionLabel(color)}
        </AppText>
        <AppText variant="caption" tone="faint" style={{ marginLeft: 'auto' }}>
          {round.finishedAt ? formatTime(round.finishedAt) : ''}
        </AppText>
      </View>
      {winners.length ? (
        winners.map(([userId, w]) => (
          <ListItem
            key={userId}
            title={userId === me ? `${w.name} (tú)` : w.name}
            highlight={userId === me}
            subtitle={`${w.qty} ${w.qty === 1 ? 'casilla' : 'casillas'}`}
            trailing={
              w.prize > 0 ? (
                <AppText variant="bodyStrong" tone="gold">
                  +{formatSoles(w.prize)}
                </AppText>
              ) : null
            }
          />
        ))
      ) : (
        <EmptyState message={`Nadie tenía casillas ${meta.plural}.`} />
      )}
    </Surface>
  );
}
