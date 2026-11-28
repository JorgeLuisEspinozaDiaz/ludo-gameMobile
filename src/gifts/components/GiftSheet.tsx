import { Gift as GiftLucide, Plus } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { haptic } from '@/shared/lib/haptics';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, BottomSheet, Button, Icon, NoticeBanner } from '@/shared/ui';
import { artOf } from '../catalog';
import { useGiftsStore } from '../store/giftsStore';
import { GiftIcon } from './GiftIcon';
import { RechargePanel } from './RechargePanel';

/** Tiempo para seguir sumando al combo (x2, x3…) con el mismo regalo. */
const COMBO_MS = 3000;

/**
 * Panel de regalos (como el de TikTok, con regalos del mundo del ludo): mis monedas y "Recargar"
 * arriba, la grilla de regalos y, en el elegido, el botón Enviar. Tocar Enviar varias veces
 * seguidas arma un combo (x2, x3…). `initialView="recharge"` abre directo la recarga.
 */
export function GiftSheet({
  visible,
  onClose,
  live,
  initialView = 'gifts',
}: {
  visible: boolean;
  onClose: () => void;
  /** Hay en vivo en la sala: solo así se pueden enviar. */
  live: boolean;
  initialView?: 'gifts' | 'recharge';
}) {
  const theme = useTheme();
  const catalog = useGiftsStore(s => s.catalog);
  const coins = useGiftsStore(s => s.coins);
  const load = useGiftsStore(s => s.load);
  const send = useGiftsStore(s => s.send);
  const [view, setView] = useState<'gifts' | 'recharge'>(initialView);
  const [selected, setSelected] = useState<string | null>(null);
  const [combo, setCombo] = useState<{ giftId: string; count: number } | null>(
    null,
  );
  const [short, setShort] = useState<number | null>(null);
  const comboTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) return;
    setView(initialView);
    setShort(null);
    void load();
  }, [visible, initialView, load]);

  useEffect(
    () => () => {
      if (comboTimer.current) clearTimeout(comboTimer.current);
    },
    [],
  );

  const gifts = catalog?.gifts ?? [];
  const chosen = gifts.find(g => g.id === selected) ?? null;

  const sendChosen = async () => {
    if (!chosen) return;
    if (coins !== null && coins < chosen.coins) {
      setShort(chosen.coins - coins);
      return;
    }
    setShort(null);
    haptic(8);
    setCombo(c =>
      c && c.giftId === chosen.id
        ? { giftId: chosen.id, count: c.count + 1 }
        : { giftId: chosen.id, count: 1 },
    );
    if (comboTimer.current) clearTimeout(comboTimer.current);
    comboTimer.current = setTimeout(() => setCombo(null), COMBO_MS);
    const r = await send(chosen.id);
    if (!r.ok && r.code === 'COINS_LOW') setShort(chosen.coins - (coins ?? 0));
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={view === 'gifts' ? 'Regalos' : 'Recargar monedas'}
      subtitle={
        view === 'gifts'
          ? 'Del mundo del ludo, para animar el en vivo'
          : 'Paga por Yape y recibe tus monedas'
      }
      leading={<Icon icon={GiftLucide} size={20} color={theme.goldLight} />}
    >
      <View style={styles.top}>
        <View style={[styles.balance, { borderColor: theme.line }]}>
          <AppText style={styles.coin}>🪙</AppText>
          {coins === null ? (
            <ActivityIndicator size="small" color={theme.goldLight} />
          ) : (
            <AppText variant="bodyStrong" tabular>
              {coins.toLocaleString('es-PE')}
            </AppText>
          )}
          <AppText variant="caption" tone="muted">
            monedas
          </AppText>
        </View>
        {view === 'gifts' ? (
          <Button
            title="Recargar"
            icon={Plus}
            size="sm"
            onPress={() => setView('recharge')}
          />
        ) : (
          <Button
            title="Ver regalos"
            variant="ghost"
            size="sm"
            onPress={() => setView('gifts')}
          />
        )}
      </View>

      {view === 'recharge' && catalog ? (
        <RechargePanel catalog={catalog} onBack={() => setView('gifts')} />
      ) : null}

      {view === 'gifts' ? (
        <View style={styles.body}>
          {!live ? (
            <NoticeBanner
              tone="gold"
              text="Los regalos se envían durante el en vivo. Ve eligiendo el tuyo."
            />
          ) : null}
          {short ? (
            <Animated.View entering={FadeIn} style={styles.short}>
              <NoticeBanner
                tone="red"
                text={`Te faltan ${short} monedas para este regalo.`}
              />
              <Button
                title="Recargar monedas"
                icon={Plus}
                onPress={() => setView('recharge')}
              />
            </Animated.View>
          ) : null}
          {!catalog ? (
            <ActivityIndicator
              color={theme.goldLight}
              style={{ marginVertical: space.xl }}
            />
          ) : (
            <View style={styles.grid}>
              {gifts.map(g => {
                const isSel = g.id === selected;
                const glow = artOf(g.id).glow;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      setSelected(g.id);
                      setShort(null);
                    }}
                    style={[
                      styles.tile,
                      isSel && {
                        borderColor: glow,
                        backgroundColor: 'rgba(255,255,255,0.07)',
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${g.name}, ${g.coins} monedas`}
                    accessibilityState={{ selected: isSel }}
                  >
                    <GiftIcon giftId={g.id} size={isSel ? 50 : 44} />
                    <AppText
                      variant="micro"
                      numberOfLines={1}
                      color="#fff"
                      style={styles.tileName}
                    >
                      {g.name}
                    </AppText>
                    {isSel ? (
                      <View style={styles.sendWrap}>
                        {combo && combo.giftId === g.id && combo.count > 1 ? (
                          <Animated.View
                            key={combo.count}
                            entering={ZoomIn.springify().damping(9)}
                            style={styles.combo}
                            pointerEvents="none"
                          >
                            <AppText style={styles.comboText}>
                              x{combo.count}
                            </AppText>
                          </Animated.View>
                        ) : null}
                        <Pressable
                          onPress={() => void sendChosen()}
                          disabled={!live}
                          style={({ pressed }) => [
                            styles.send,
                            { opacity: live ? (pressed ? 0.8 : 1) : 0.45 },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Enviar ${g.name}`}
                        >
                          <AppText variant="micro" color="#fff">
                            {combo && combo.giftId === g.id
                              ? 'Combo'
                              : 'Enviar'}
                          </AppText>
                        </Pressable>
                      </View>
                    ) : (
                      <AppText variant="micro" color="#fde68a" tabular>
                        🪙 {g.coins.toLocaleString('es-PE')}
                      </AppText>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(245,183,10,0.1)',
  },
  coin: { fontSize: 16 },
  body: { gap: space.md },
  short: { gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm },
  tile: {
    width: '25%',
    alignItems: 'center',
    gap: 3,
    paddingVertical: space.sm,
    paddingHorizontal: 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  tileName: { maxWidth: '96%' },
  sendWrap: { width: '92%', alignItems: 'center' },
  send: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: '#fe2c55',
  },
  combo: { position: 'absolute', top: -26, alignSelf: 'center' },
  comboText: {
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#fff',
    textShadowColor: '#fe2c55',
    textShadowRadius: 6,
  },
});
