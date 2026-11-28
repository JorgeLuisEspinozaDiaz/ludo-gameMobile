import { Flame } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { fmtInt } from '@/shared/lib/money';
import { space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  FitImage,
  Icon,
  ListItem,
  ProgressBar,
  Surface,
} from '@/shared/ui';
import { pct, prizeLabel, type RoomChallenge } from '../types';

function timeLeft(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'cerrando…';
  const min = Math.floor(ms / 60_000);
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${min % 60} min` : `${min % 60} min`;
}

/** Tarjeta de un reto activo: premio, meta, mi avance y el top. */
export function ChallengeCard({
  challenge: c,
  now,
  index = 0,
}: {
  challenge: RoomChallenge;
  now: number;
  index?: number;
}) {
  const theme = useTheme();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const me = useSessionStore(s => s.session?.userId);
  const image = absoluteUrl(tenantKey, c.imageUrl);
  return (
    <Animated.View entering={FadeInDown.delay(index * 80)}>
      <Surface tint={theme.gold} style={{ gap: space.sm }}>
        {/* Imagen entera, con su proporción real (antes se recortaba a 160 px de alto). */}
        {image ? <FitImage uri={image} maxHeight={320} /> : null}
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}
        >
          <Icon icon={Flame} size={13} color={theme.goldLight} />
          <AppText variant="label" tone="gold">
            RETO · LLEGA A {fmtInt(c.targetPoints)} PTS
          </AppText>
        </View>
        <AppText variant="subtitle">¡Gana {prizeLabel(c)}!</AppText>
        <AppText variant="caption" tone="muted">
          {c.prizeCount > 1 ? `Los ${c.prizeCount} primeros` : 'El primero'} en
          sumar {fmtInt(c.targetPoints)} puntos se lleva el premio.
          {c.endsAt ? ` Termina en ${timeLeft(c.endsAt, now)}.` : ''}
          {c.prizeCount > 1 ? ` Quedan ${c.remaining} de ${c.prizeCount}.` : ''}
        </AppText>
        {c.me ? (
          <View style={{ gap: space.xs }}>
            <AppText variant="bodyStrong">
              {c.me.won
                ? '¡Ganaste este reto!'
                : `Llevas ${fmtInt(c.me.points)} / ${fmtInt(c.targetPoints)}${
                    c.me.rank ? ` · #${c.me.rank}` : ''
                  }`}
            </AppText>
            <ProgressBar
              value={pct(c.me.points, c.targetPoints)}
              color={[theme.orange, theme.goldLight]}
            />
          </View>
        ) : null}
        {c.top.length ? (
          <Surface padded={false}>
            {c.top.slice(0, 5).map((s, i) => (
              <ListItem
                key={s.userId}
                title={`${s.displayName}${s.won ? ' 🏆' : ''}`}
                highlight={s.userId === me}
                leading={
                  <AppText
                    variant="bodyStrong"
                    tone="gold"
                    style={{ width: 20 }}
                  >
                    {i + 1}
                  </AppText>
                }
                trailing={
                  <AppText variant="bodyStrong" tabular>
                    {fmtInt(s.points)}
                  </AppText>
                }
              />
            ))}
          </Surface>
        ) : null}
      </Surface>
    </Animated.View>
  );
}
