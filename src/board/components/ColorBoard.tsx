import { Gift, Lock, Minus } from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useBackpackStore } from '@/backpack/store/backpackStore';
import { metaOf, tint } from '@/shared/lib/ludo';
import { formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import type { LudoColor, PurchaseView, RoundState } from '@/shared/types/api';
import { AppText, Icon } from '@/shared/ui';
import { useBoardActions } from '../hooks/useBoardActions';
import { BuySheet, CloseSheet, GiftSheet, ReleaseSheet } from './BoardSheets';
import { PromoBadge } from './PromoBadge';

const EMPTY: PurchaseView[] = [];

/**
 * Tablero del celular (port de MobileColorBoard): una columna por color (o número del Bingo).
 * Tocar el color compra; candado = cerrar fila / cerrar todo; − libera; 🎁 regala.
 */
export function ColorBoard({
  round,
  me,
  unit,
}: {
  round: RoundState;
  me?: string;
  unit: string;
}) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const actions = useBoardActions();
  const roundPurchases =
    useBackpackStore(s => s.backpack?.roundPurchases) ?? EMPTY;
  const [buyColor, setBuyColor] = useState<LudoColor | null>(null);
  const [releaseColor, setReleaseColor] = useState<LudoColor | null>(null);
  const [closeColor, setCloseColor] = useState<LudoColor | null>(null);
  const [closingAll, setClosingAll] = useState(false);
  const [gifting, setGifting] = useState<PurchaseView | null>(null);
  // Tamaño del recuadro de un color (todos iguales): el ×N de promo da vueltas sobre su borde.
  const [head, setHead] = useState({ w: 0, h: 0 });
  const open = round.status === 'OPEN';
  const busy = actions.busyColor !== null || actions.buyingAll;

  // Al cerrarse las compras se cierran las hojas abiertas (ajuste de estado en el render).
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setBuyColor(null);
      setReleaseColor(null);
      setCloseColor(null);
      setClosingAll(false);
      setGifting(null);
    }
  }

  const columns = useMemo(
    () =>
      round.colors.map(c => ({
        ...c,
        names: c.buyers.flatMap(b =>
          Array.from({ length: b.quantity }, () => ({
            userId: b.userId,
            name: b.displayName,
          })),
        ),
        mine: c.buyers.find(b => b.userId === me)?.quantity ?? 0,
      })),
    [round.colors, me],
  );
  const rows = Math.max(0, ...columns.map(c => c.totalSlots));
  const freeTotal = round.colors.reduce((s, c) => s + c.remainingSlots, 0);
  const giftable = (color: LudoColor) =>
    roundPurchases.filter(
      p =>
        p.color === color &&
        p.status === 'ACTIVE' &&
        p.userId === me &&
        !p.gifted &&
        (p.payerId == null || p.payerId === me),
    );
  const tryBuy = (color: LudoColor) => {
    const c = round.colors.find(x => x.color === color);
    if (open && c && c.remainingSlots > 0 && !busy) setBuyColor(color);
  };

  const selected = buyColor
    ? columns.find(c => c.color === buyColor)
    : undefined;
  const releasing = releaseColor
    ? columns.find(c => c.color === releaseColor)
    : undefined;

  return (
    <View style={styles.wrap}>
      {open && round.allowBuyAll && freeTotal > 0 ? (
        <View style={styles.topBar}>
          <AppText variant="micro" color="rgba(255,255,255,0.7)">
            {freeTotal} libres
          </AppText>
          <Pressable
            disabled={busy}
            onPress={() => setClosingAll(true)}
            style={{ opacity: busy ? 0.5 : 1 }}
            accessibilityLabel="Cerrar todo"
          >
            <LinearGradient
              colors={[theme.red, theme.orange]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.closeAll}
            >
              <Icon icon={Lock} size={11} color="#fff" />
              <AppText variant="micro" color="#fff">
                {actions.buyingAll
                  ? 'Cerrando…'
                  : `Cerrar todo · ${formatSoles(
                      freeTotal * round.slotPriceCents,
                    )}`}
              </AppText>
            </LinearGradient>
          </Pressable>
        </View>
      ) : null}

      {/* Cabecera: tocar el color abre la compra. Promo: badge ×N girando alrededor. */}
      <Row
        style={
          open && columns.some(c => c.multiplier > 1)
            ? styles.promoRow
            : undefined
        }
      >
        {columns.map((c, i) => {
          const meta = metaOf(c.color);
          const canBuy = open && c.remainingSlots > 0 && !busy;
          const promo = open && c.multiplier > 1;
          return (
            <Pressable
              key={c.color}
              style={[styles.flex, promo && styles.promoCell]}
              disabled={!canBuy}
              onPress={() => tryBuy(c.color)}
              accessibilityLabel={`Comprar ${meta.label}${
                promo ? `, promo ×${c.multiplier}` : ''
              }`}
            >
              <LinearGradient
                onLayout={
                  i === 0
                    ? e => {
                        const { width: w, height: h } = e.nativeEvent.layout;
                        if (w !== head.w || h !== head.h) setHead({ w, h });
                      }
                    : undefined
                }
                colors={[meta.light, meta.hex, meta.dark]}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={[
                  styles.head,
                  {
                    opacity: canBuy || actions.busyColor === c.color ? 1 : 0.6,
                  },
                  open && c.multiplier > 1
                    ? { borderWidth: 2, borderColor: theme.goldLight }
                    : null,
                ]}
              >
                <AppText
                  variant="micro"
                  color={meta.ink}
                  numberOfLines={1}
                  style={{ fontSize: 10 }}
                >
                  {actions.busyColor === c.color
                    ? '…'
                    : meta.label.toUpperCase()}
                </AppText>
              </LinearGradient>
              {promo ? (
                <PromoBadge
                  multiplier={c.multiplier}
                  width={head.w}
                  height={head.h}
                  phase={i * 0.12}
                />
              ) : null}
            </Pressable>
          );
        })}
      </Row>

      {open && round.allowBuyAll && columns.some(c => c.remainingSlots > 1) ? (
        <Row>
          {columns.map(c =>
            c.remainingSlots > 1 ? (
              <Pressable
                key={c.color}
                disabled={busy}
                onPress={() => setCloseColor(c.color)}
                style={[styles.mini, { opacity: busy ? 0.4 : 1 }]}
                accessibilityLabel={`Cerrar fila ${metaOf(c.color).label}`}
              >
                <Icon icon={Lock} size={9} color="#fff" />
                <AppText variant="micro" color="#fff">
                  {c.remainingSlots}
                </AppText>
              </Pressable>
            ) : (
              <View key={c.color} style={styles.flex} />
            ),
          )}
        </Row>
      ) : null}

      <ScrollView
        style={{ maxHeight: height * 0.24 }}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
      >
        {Array.from({ length: rows }, (_, i) => (
          <Row key={i} n={i + 1}>
            {columns.map(c => {
              if (i >= c.totalSlots)
                return <View key={c.color} style={styles.flex} />;
              const slot = c.names[i];
              const meta = metaOf(c.color);
              if (slot) {
                const isMe = slot.userId === me;
                return (
                  <Animated.View
                    key={`${c.color}-${slot.userId}`}
                    entering={FadeIn.duration(180)}
                    style={[
                      styles.slot,
                      {
                        backgroundColor: isMe
                          ? theme.green
                          : tint(meta.hex, 0.38),
                      },
                    ]}
                  >
                    <AppText
                      variant="micro"
                      color="#fff"
                      numberOfLines={1}
                      align="center"
                    >
                      {isMe ? 'Tú' : slot.name}
                    </AppText>
                  </Animated.View>
                );
              }
              return (
                <Pressable
                  key={c.color}
                  disabled={!open || busy}
                  onPress={() => tryBuy(c.color)}
                  style={[
                    styles.slot,
                    styles.empty,
                    { borderColor: tint(meta.hex, 0.5) },
                  ]}
                  accessibilityLabel={`Comprar ${meta.label}`}
                />
              );
            })}
          </Row>
        ))}
      </ScrollView>

      {open && columns.some(c => c.mine > 0) ? (
        <Row>
          {columns.map(c => {
            if (c.mine < 1) return <View key={c.color} style={styles.flex} />;
            const own = giftable(c.color);
            return (
              <View key={c.color} style={[styles.flex, styles.mineRow]}>
                {own.length > 0 ? (
                  <Pressable
                    disabled={busy}
                    onPress={() =>
                      setGifting(
                        own.reduce((a, b) => (b.quantity > a.quantity ? b : a)),
                      )
                    }
                    style={styles.giftBtn}
                    accessibilityLabel={`Regalar ${metaOf(c.color).label}`}
                  >
                    <Icon icon={Gift} size={10} color="#ede9fe" />
                  </Pressable>
                ) : null}
                <Pressable
                  disabled={busy}
                  onPress={() => setReleaseColor(c.color)}
                  style={styles.mini}
                  accessibilityLabel={`Liberar ${metaOf(c.color).label}`}
                >
                  <Icon icon={Minus} size={10} color="#fff" />
                  <AppText variant="micro" color="#fff">
                    {c.mine}
                  </AppText>
                </Pressable>
              </View>
            );
          })}
        </Row>
      ) : null}

      <BuySheet
        key={`buy-${buyColor}`}
        color={buyColor}
        remaining={selected?.remainingSlots ?? 0}
        maxPerPurchase={Math.min(
          round.maxSlotsPerPurchase,
          selected?.remainingSlots ?? 1,
        )}
        slotPriceCents={round.slotPriceCents}
        allowBuyAll={round.allowBuyAll}
        onClose={() => setBuyColor(null)}
        onConfirm={qty => {
          if (buyColor) void actions.buy(buyColor, qty);
          setBuyColor(null);
        }}
      />
      <ReleaseSheet
        key={`release-${releaseColor}`}
        color={releaseColor}
        mine={releasing?.mine ?? 1}
        slotPriceCents={round.slotPriceCents}
        onClose={() => setReleaseColor(null)}
        onConfirm={qty => {
          if (releaseColor) actions.release(releaseColor, qty);
          setReleaseColor(null);
        }}
      />
      <CloseSheet
        round={round}
        color={closeColor}
        open={closingAll || closeColor !== null}
        onClose={() => {
          setClosingAll(false);
          setCloseColor(null);
        }}
        onConfirm={() => {
          if (closeColor) void actions.buy(closeColor, 'all');
          else void actions.buyEverything(unit);
          setClosingAll(false);
          setCloseColor(null);
        }}
      />
      <GiftSheet
        key={`gift-${gifting?.id}`}
        purchase={gifting}
        onClose={() => setGifting(null)}
        onConfirm={(toUserId, quantity) => {
          if (gifting)
            actions.gift.mutate({
              purchaseId: gifting.id,
              toUserId,
              quantity,
              color: gifting.color,
            });
          setGifting(null);
        }}
      />
    </View>
  );
}

function Row({
  n,
  children,
  style,
}: {
  n?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.row, style]}>
      <AppText
        variant="micro"
        color="rgba(255,255,255,0.5)"
        align="center"
        style={styles.num}
      >
        {n ?? ''}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopLeftRadius: radius.lg + 2,
    borderTopRightRadius: radius.lg + 2,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: space.xs,
    paddingTop: space.sm + 2,
    paddingBottom: 6,
    gap: 3,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xs,
    marginBottom: 3,
  },
  closeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  row: { flexDirection: 'row', gap: 3, alignItems: 'center', marginBottom: 2 },
  num: { width: 14 },
  flex: { flex: 1 },
  head: { borderRadius: radius.sm, paddingVertical: 7, alignItems: 'center' },
  // Espacio arriba y abajo para que el ×N pase por el borde sin pisar otras filas.
  promoRow: { marginTop: 4, marginBottom: 8 },
  promoCell: { zIndex: 2 },
  mini: {
    flex: 1,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  mineRow: { flexDirection: 'row', gap: 2 },
  giftBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(139,92,246,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(196,181,253,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slot: {
    flex: 1,
    height: 18,
    borderRadius: 4,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  empty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
});
