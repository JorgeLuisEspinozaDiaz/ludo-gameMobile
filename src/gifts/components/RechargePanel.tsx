import Clipboard from '@react-native-clipboard/clipboard';
import { ArrowLeft, Check, Clock, Copy, Send, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { errorMessage, http } from '@/shared/api/httpClient';
import { formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Button,
  Icon,
  NoticeBanner,
  TextField,
  toast,
} from '@/shared/ui';
import type { CoinPack, CoinRecharge, GiftCatalog } from '../types';

type Step = 'packs' | 'pay' | 'sent';

const STATUS: Record<
  CoinRecharge['status'],
  { label: string; color: string; icon: typeof Check }
> = {
  PENDING: { label: 'Por confirmar', color: '#fbbf24', icon: Clock },
  APPROVED: { label: 'Acreditada', color: '#4ade80', icon: Check },
  REJECTED: { label: 'Rechazada', color: '#f87171', icon: X },
};

/**
 * Recargar monedas: elige un paquete → paga por Yape al número de la EMPRESA → "Ya pagué"
 * (con el N.º de operación, opcional). La consola de la plataforma confirma el pago y las
 * monedas llegan solas (evento `coins:changed`).
 */
export function RechargePanel({
  catalog,
  onBack,
}: {
  catalog: GiftCatalog;
  onBack?: () => void;
}) {
  const theme = useTheme();
  const [step, setStep] = useState<Step>('packs');
  const [pack, setPack] = useState<CoinPack | null>(null);
  const [securityCode, setSecurityCode] = useState('');
  const [sending, setSending] = useState(false);
  const [mine, setMine] = useState<CoinRecharge[]>([]);

  const loadMine = () =>
    http
      .get<CoinRecharge[]>('/gifts/recharges')
      .then(setMine)
      .catch(() => undefined);
  useEffect(() => {
    void loadMine();
  }, []);

  const yape = catalog.yape;
  const copy = (text: string, label: string) => {
    Clipboard.setString(text);
    toast.success(`${label} copiado`);
  };

  const submit = async () => {
    if (!pack || !/^\d{3}$/.test(securityCode)) return;
    setSending(true);
    try {
      await http.post('/gifts/recharges', {
        coins: pack.coins,
        securityCode,
      });
      setStep('sent');
      setSecurityCode('');
      void loadMine();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  // Cuenta global: sus monedas las carga un administrador (no recarga por Yape).
  if (catalog.global) {
    return (
      <View style={styles.body}>
        <NoticeBanner
          tone="gold"
          text="Tus monedas son globales: te las carga un administrador y sirven en cualquier en vivo. No necesitas recargar por Yape."
        />
        {onBack ? (
          <Button title="Volver" variant="ghost" onPress={onBack} />
        ) : null}
      </View>
    );
  }

  if (!yape) {
    return (
      <View style={styles.body}>
        <NoticeBanner
          tone="gold"
          text="Las recargas de monedas aún no están disponibles. Vuelve pronto."
        />
        {onBack ? (
          <Button title="Volver" variant="ghost" onPress={onBack} />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.body}>
      {step === 'packs' ? (
        <Animated.View entering={FadeIn} style={styles.body}>
          <AppText variant="caption" tone="muted">
            Elige cuántas monedas quieres. Pagas por Yape y, apenas confirmemos
            el pago, aparecen en tu cuenta de esta sala.
          </AppText>
          <View style={styles.packs}>
            {catalog.packs.map(p => (
              <Pressable
                key={p.coins}
                onPress={() => {
                  setPack(p);
                  setStep('pay');
                }}
                style={({ pressed }) => [
                  styles.pack,
                  {
                    borderColor: theme.line,
                    backgroundColor: pressed
                      ? 'rgba(245,183,10,0.18)'
                      : 'rgba(255,255,255,0.04)',
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${p.coins} monedas por ${formatSoles(
                  p.priceCents,
                )}`}
              >
                <AppText style={styles.packCoins}>🪙 {p.coins}</AppText>
                <AppText variant="caption" tone="muted">
                  {formatSoles(p.priceCents)}
                </AppText>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      ) : null}

      {step === 'pay' && pack ? (
        <Animated.View entering={FadeIn} style={styles.body}>
          <Pressable
            onPress={() => setStep('packs')}
            style={styles.back}
            hitSlop={8}
          >
            <Icon icon={ArrowLeft} size={16} color={theme.muted} />
            <AppText variant="caption" tone="muted">
              Cambiar paquete
            </AppText>
          </Pressable>
          <View
            style={[styles.payCard, { borderColor: 'rgba(132,45,152,0.6)' }]}
          >
            <AppText variant="label" color="rgba(255,255,255,0.75)">
              1. PAGA POR YAPE
            </AppText>
            <View style={styles.payRow}>
              <View style={{ flex: 1 }}>
                <AppText style={styles.payNumber} tabular>
                  {yape.number}
                </AppText>
                {yape.name ? (
                  <AppText variant="caption" color="rgba(255,255,255,0.8)">
                    a nombre de {yape.name}
                  </AppText>
                ) : null}
              </View>
              <Pressable
                onPress={() => copy(yape.number.replace(/\s/g, ''), 'Número')}
                style={styles.copy}
                accessibilityLabel="Copiar número de Yape"
              >
                <Icon icon={Copy} size={14} color="#7b2a8f" />
                <AppText variant="micro" color="#7b2a8f">
                  Copiar
                </AppText>
              </Pressable>
            </View>
            <View style={styles.payRow}>
              <AppText variant="bodyStrong" color="#fff" style={{ flex: 1 }}>
                Monto: {formatSoles(pack.priceCents)} · 🪙 {pack.coins}
              </AppText>
              <Pressable
                onPress={() =>
                  copy((pack.priceCents / 100).toFixed(2), 'Monto')
                }
                style={styles.copy}
                accessibilityLabel="Copiar monto"
              >
                <Icon icon={Copy} size={14} color="#7b2a8f" />
                <AppText variant="micro" color="#7b2a8f">
                  Copiar
                </AppText>
              </Pressable>
            </View>
          </View>
          <AppText variant="label" tone="muted">
            2. ESCRIBE EL CÓDIGO DE SEGURIDAD DE YAPE
          </AppText>
          <TextField
            label="Código de seguridad (3 dígitos que te muestra Yape al pagar)"
            value={securityCode}
            onChangeText={t => setSecurityCode(t.replace(/\D/g, '').slice(0, 3))}
            keyboardType="number-pad"
            maxLength={3}
            placeholder="000"
            style={styles.securityCode}
          />
          <AppText variant="caption" tone="faint">
            Aparece en la pantalla «¡Yapeaste!» como “Código de seguridad”.
          </AppText>
          <Button
            title={`Ya pagué ${formatSoles(pack.priceCents)}`}
            icon={Send}
            loading={sending}
            disabled={securityCode.length !== 3}
            onPress={() => void submit()}
          />
        </Animated.View>
      ) : null}

      {step === 'sent' ? (
        <Animated.View entering={FadeIn} style={styles.body}>
          <NoticeBanner
            tone="green"
            icon={Check}
            text="¡Listo! Estamos revisando tu pago. Cuando lo confirmemos, tus monedas aparecen solas y te avisamos."
          />
          <Button
            title="Seguir regalando"
            variant="ghost"
            onPress={onBack ?? (() => setStep('packs'))}
          />
        </Animated.View>
      ) : null}

      {mine.length ? (
        <View style={styles.history}>
          <AppText variant="label" tone="muted">
            MIS RECARGAS
          </AppText>
          {mine.slice(0, 5).map(r => {
            const s = STATUS[r.status];
            return (
              <View key={r.id} style={styles.historyRow}>
                <Icon icon={s.icon} size={14} color={s.color} />
                <AppText variant="caption" style={{ flex: 1 }}>
                  🪙 {r.coins} · {formatSoles(r.amountCents)}
                </AppText>
                <AppText variant="micro" color={s.color}>
                  {s.label}
                </AppText>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  securityCode: {
    fontSize: 24,
    letterSpacing: 12,
    textAlign: 'center',
    fontWeight: '900',
  },
  body: { gap: space.md },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pack: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  packCoins: { fontSize: 17, fontWeight: '900', color: '#fde68a' },
  back: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  payCard: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: 'rgba(116,34,132,0.55)',
  },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  payNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  copy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#fff',
  },
  history: { gap: space.xs, paddingTop: space.xs },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
