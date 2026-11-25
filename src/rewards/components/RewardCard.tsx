import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { fmtInt, formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import type { Reward } from '@/shared/types/api';
import { AppText, Badge, Button, Surface } from '@/shared/ui';

/** Tarjeta de un canje: costo en puntos, qué entrega y botón con confirmación. */
export function RewardCard({
  reward: r,
  points,
  busy,
  onRedeem,
  index,
}: {
  reward: Reward;
  points: number;
  busy: boolean;
  onRedeem: () => void;
  index: number;
}) {
  const theme = useTheme();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const [confirming, setConfirming] = useState(false);
  const soldOut = r.remaining === 0;
  const missing = r.pointsCost - points;
  const canAfford = missing <= 0;
  const image = absoluteUrl(tenantKey, r.imageUrl);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60)}>
      <Surface
        tint={canAfford && !soldOut ? theme.gold : undefined}
        style={{ gap: space.sm + 2 }}
      >
        <View style={{ flexDirection: 'row', gap: space.md }}>
          {image ? (
            <Image
              source={{ uri: image }}
              style={{ width: 64, height: 64, borderRadius: radius.md }}
            />
          ) : (
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: radius.md,
                backgroundColor: 'rgba(255,255,255,0.08)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText style={{ fontSize: 24 }}>{r.emoji || '🎁'}</AppText>
            </View>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="bodyStrong">{r.title}</AppText>
            {r.description ? (
              <AppText variant="caption" tone="muted">
                {r.description}
              </AppText>
            ) : null}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 5,
                alignItems: 'center',
              }}
            >
              <Badge
                icon={Star}
                text={fmtInt(r.pointsCost)}
                color={theme.goldLight}
                background="rgba(245,183,10,0.15)"
              />
              {r.type === 'BALANCE' ? (
                <Badge
                  text={`+${formatSoles(r.valueCents)} a tu mochila`}
                  color={theme.green}
                  background="rgba(16,212,142,0.15)"
                />
              ) : (
                <Badge
                  text="Premio"
                  color="#7dd3fc"
                  background="rgba(56,189,248,0.15)"
                />
              )}
              {r.remaining !== null ? (
                <AppText
                  variant="micro"
                  color={soldOut ? theme.red : theme.faint}
                >
                  {soldOut ? 'Agotado' : `Quedan ${r.remaining}`}
                </AppText>
              ) : null}
            </View>
          </View>
        </View>
        {confirming ? (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button
              size="sm"
              variant="ghost"
              title="No"
              onPress={() => setConfirming(false)}
              style={{ flex: 1 }}
            />
            <Button
              size="sm"
              title={`Sí, canjear por ${fmtInt(r.pointsCost)} pts`}
              onPress={() => {
                setConfirming(false);
                onRedeem();
              }}
              style={{ flex: 2 }}
            />
          </View>
        ) : (
          <Button
            size="sm"
            variant={canAfford && !soldOut ? 'gold' : 'ghost'}
            disabled={!canAfford || soldOut || busy}
            loading={busy}
            title={
              soldOut
                ? 'Agotado'
                : canAfford
                ? 'Canjear'
                : `Te faltan ${fmtInt(missing)} pts`
            }
            onPress={() => setConfirming(true)}
          />
        )}
      </Surface>
    </Animated.View>
  );
}
