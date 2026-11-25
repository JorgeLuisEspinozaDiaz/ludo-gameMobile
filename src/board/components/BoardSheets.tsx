import { Gift, Lock, Minus, ShoppingCart } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLiveRoomStore } from '@/live-room/store/liveRoomStore';
import { useSessionStore } from '@/auth';
import { metaOf, optionLabel } from '@/shared/lib/ludo';
import { formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import type { LudoColor, PurchaseView, RoundState } from '@/shared/types/api';
import {
  AppText,
  BottomSheet,
  Button,
  Gem,
  Icon,
  NoticeBanner,
  QuantityStepper,
} from '@/shared/ui';

/** Hoja "Comprar {color}": cantidad (hasta el máximo por compra) o todas las libres. */
export function BuySheet({
  color,
  remaining,
  maxPerPurchase,
  slotPriceCents,
  allowBuyAll,
  onClose,
  onConfirm,
}: {
  color: LudoColor | null;
  remaining: number;
  maxPerPurchase: number;
  slotPriceCents: number;
  allowBuyAll: boolean;
  onClose: () => void;
  onConfirm: (qty: number | 'all') => void;
}) {
  const [qty, setQty] = useState(1);
  const max = Math.max(1, maxPerPurchase);
  const q = Math.min(Math.max(1, qty), max);
  const meta = color ? metaOf(color) : null;
  return (
    <BottomSheet
      visible={!!color}
      onClose={onClose}
      title={`Comprar ${meta?.label ?? ''}`}
      subtitle={`${remaining} libres · ${formatSoles(slotPriceCents)} c/u`}
      leading={color ? <Gem color={color} /> : null}
    >
      <AppText tone="muted">¿Cuántas casillas quieres?</AppText>
      <QuantityStepper value={q} max={max} onChange={setQty} />
      <AppText variant="caption" tone="faint" align="center">
        Máximo {max} por compra
      </AppText>
      <Button
        title={`Comprar ${q} · ${formatSoles(q * slotPriceCents)}`}
        icon={ShoppingCart}
        onPress={() => onConfirm(q)}
      />
      {allowBuyAll && remaining > 1 ? (
        <Button
          title={`Comprar todas (${remaining}) · ${formatSoles(
            remaining * slotPriceCents,
          )}`}
          variant="ghost"
          onPress={() => onConfirm('all')}
        />
      ) : null}
    </BottomSheet>
  );
}

/** Hoja "Liberar {color}": devuelve casillas propias (solo con compras abiertas). */
export function ReleaseSheet({
  color,
  mine,
  slotPriceCents,
  onClose,
  onConfirm,
}: {
  color: LudoColor | null;
  mine: number;
  slotPriceCents: number;
  onClose: () => void;
  onConfirm: (qty: number) => void;
}) {
  const [qty, setQty] = useState(1);
  const max = Math.max(1, mine);
  const q = Math.min(Math.max(1, qty), max);
  return (
    <BottomSheet
      visible={!!color}
      onClose={onClose}
      title={`Liberar ${color ? metaOf(color).label : ''}`}
      subtitle={`Tienes ${mine} · se devuelve ${formatSoles(
        slotPriceCents,
      )} c/u`}
      leading={
        color ? (
          <Gem color={color}>
            <Icon icon={Minus} size={16} color={metaOf(color).ink} />
          </Gem>
        ) : null
      }
    >
      <AppText tone="muted">¿Cuántas quieres liberar?</AppText>
      <QuantityStepper value={q} max={max} onChange={setQty} />
      <Button
        title={`Liberar ${q} · ${formatSoles(q * slotPriceCents)}`}
        icon={Minus}
        variant="ghost"
        onPress={() => onConfirm(q)}
      />
      {mine > 1 ? (
        <Button
          title={`Liberar todas (${mine}) · ${formatSoles(
            mine * slotPriceCents,
          )}`}
          variant="primary"
          onPress={() => onConfirm(mine)}
        />
      ) : null}
    </BottomSheet>
  );
}

/** Confirmación de "Cerrar fila" (todas las libres de un color) o "Cerrar todo" (todas). */
export function CloseSheet({
  round,
  color,
  open,
  onClose,
  onConfirm,
}: {
  round: RoundState;
  color: LudoColor | null;
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const theme = useTheme();
  const free = round.colors.filter(
    c => c.remainingSlots > 0 && (!color || c.color === color),
  );
  const total = free.reduce((s, c) => s + c.remainingSlots, 0);
  return (
    <BottomSheet
      visible={open}
      onClose={onClose}
      title={color ? `Cerrar fila ${metaOf(color).label}` : 'Cerrar todo'}
      subtitle={`Te llevas las ${total} casillas libres · ${formatSoles(
        round.slotPriceCents,
      )} c/u`}
      leading={
        <Gem color={color ?? 'RED'}>
          <Icon icon={Lock} size={16} color="#fff" />
        </Gem>
      }
    >
      {!color ? (
        <View style={styles.chips}>
          {free.map(c => (
            <View
              key={c.color}
              style={[styles.chip, { backgroundColor: metaOf(c.color).hex }]}
            >
              <AppText variant="label" color={metaOf(c.color).ink}>
                {metaOf(c.color).label.toUpperCase()} × {c.remainingSlots}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
      <Button
        title={`${color ? 'Cerrar fila' : 'Comprar todo'} · ${formatSoles(
          total * round.slotPriceCents,
        )}`}
        icon={Lock}
        onPress={onConfirm}
      />
      <AppText variant="caption" color={theme.faint} align="center">
        Se cobra de tu Mochila; si no tienes saldo, queda como deuda con el
        organizador.
      </AppText>
    </BottomSheet>
  );
}

/** Regalar casillas propias a un jugador conectado (tú sigues pagando). */
export function GiftSheet({
  purchase,
  onClose,
  onConfirm,
}: {
  purchase: PurchaseView | null;
  onClose: () => void;
  onConfirm: (toUserId: string, qty: number) => void;
}) {
  const theme = useTheme();
  const me = useSessionStore(s => s.session?.userId);
  const players = useLiveRoomStore(s => s.publicBackpacks?.players);
  const options = useMemo(
    () => (players ?? []).filter(p => p.userId !== me && p.online),
    [players, me],
  );
  const [picked, setPicked] = useState('');
  const [qty, setQty] = useState(1);
  const toUserId = options.some(o => o.userId === picked)
    ? picked
    : options[0]?.userId ?? '';
  const max = purchase?.quantity ?? 1;
  return (
    <BottomSheet
      visible={!!purchase}
      onClose={onClose}
      title="Regalar casillas"
      subtitle={
        purchase
          ? `${optionLabel(purchase.color)} · tienes ${
              purchase.quantity
            }. Solo a conectados; tú sigues pagando.`
          : undefined
      }
      leading={
        purchase ? (
          <Gem color={purchase.color}>
            <Icon icon={Gift} size={16} color={metaOf(purchase.color).ink} />
          </Gem>
        ) : null
      }
    >
      {options.length === 0 ? (
        <NoticeBanner
          tone="muted"
          text="No hay otros jugadores conectados ahora para regalar."
        />
      ) : (
        <>
          {options.slice(0, 30).map(o => (
            <Pressable
              key={o.userId}
              onPress={() => setPicked(o.userId)}
              style={[
                styles.option,
                {
                  borderColor:
                    o.userId === toUserId ? theme.goldLight : theme.line,
                  backgroundColor:
                    o.userId === toUserId
                      ? 'rgba(245,183,10,0.12)'
                      : 'rgba(255,255,255,0.04)',
                },
              ]}
            >
              <View
                style={[
                  styles.radio,
                  {
                    borderColor:
                      o.userId === toUserId ? theme.goldLight : theme.faint,
                  },
                ]}
              >
                {o.userId === toUserId ? (
                  <View
                    style={[
                      styles.radioDot,
                      { backgroundColor: theme.goldLight },
                    ]}
                  />
                ) : null}
              </View>
              <AppText variant="bodyStrong">{o.displayName}</AppText>
            </Pressable>
          ))}
          <AppText variant="caption" tone="muted">
            Cantidad
          </AppText>
          <QuantityStepper
            value={Math.min(qty, max)}
            max={max}
            onChange={setQty}
          />
          <Button
            title={`Regalar ${Math.min(qty, max)}`}
            icon={Gift}
            disabled={!toUserId}
            onPress={() => onConfirm(toUserId, Math.min(qty, max))}
          />
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  chip: {
    borderRadius: radius.pill,
    paddingHorizontal: space.sm + 2,
    paddingVertical: space.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 8, height: 8, borderRadius: 4 },
});
