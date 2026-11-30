import { BatteryCharging, BellRing, Power, RefreshCw, Stethoscope, Zap } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { formatDateTime, formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Badge, Button, Icon, NoticeBanner, Surface, toast } from '@/shared/ui';
import { ownerRequest, type OwnerYapePayment } from '../lib/ownerApi';
import { yapeListener, type YapeListenerStatus } from '../lib/yapeListener';

const PAYMENT_STATUS: Record<OwnerYapePayment['status'], { text: string; color: string; background: string }> = {
  MATCHED: { text: 'Confirmó recarga', color: '#10d48e', background: 'rgba(16,212,142,0.15)' },
  UNMATCHED: { text: 'Sin recarga aún', color: '#ffd95a', background: 'rgba(245,183,10,0.15)' },
  AMBIGUOUS: { text: 'Revisar a mano', color: '#ff7b9b', background: 'rgba(255,61,110,0.15)' },
};

/**
 * Auto-confirmación con Yape (solo Android, cuentas dueñas): este celular lee los avisos de pago
 * de Yape y el servidor aprueba sola la recarga con el mismo monto y código de seguridad.
 * Muestra si el lector está listo (permiso, encendido) y los últimos pagos detectados.
 */
export function YapeAutoCard({ token, onMatched }: { token: string; onMatched?: () => void }) {
  const theme = useTheme();
  const [status, setStatus] = useState<YapeListenerStatus | null>(null);
  const [payments, setPayments] = useState<OwnerYapePayment[] | null>(null);
  const [busy, setBusy] = useState(false);
  /** Resultado de "Probar lector": cada paso de la cadena celular → servidor. */
  const [checks, setChecks] = useState<{ label: string; ok: boolean; hint?: string }[] | null>(null);

  const refresh = useCallback(async () => {
    setStatus(await yapeListener.status());
    ownerRequest<OwnerYapePayment[]>('/owner/yape-payments', { token })
      .then(list => {
        setPayments(prev => {
          // Llegó una confirmación automática nueva: la lista de recargas también cambió.
          const before = new Set(prev?.filter(p => p.status === 'MATCHED').map(p => p.id));
          if (prev && list.some(p => p.status === 'MATCHED' && !before.has(p.id))) onMatched?.();
          return list;
        });
      })
      .catch(() => setPayments(prev => prev ?? []));
  }, [token, onMatched]);

  // Al volver de Ajustes (permiso recién dado) y cada 15 s mientras el panel está abierto.
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') void refresh();
    });
    const timer = setInterval(() => void refresh(), 15_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  if (yapeListener.supported && !status) return null;
  if (!yapeListener.supported || !status?.supported) {
    return (
      <NoticeBanner
        tone="muted"
        icon={Zap}
        text="Auto-confirmación con Yape: disponible en la app de Android actualizada, en el celular donde llega el Yape."
      />
    );
  }

  const ready = status.permission && status.enabled && status.configured;
  const toggle = async () => {
    setBusy(true);
    await yapeListener.setEnabled(!status.enabled);
    toast.info(status.enabled ? 'Auto-confirmación apagada en este celular' : 'Auto-confirmación encendida');
    await refresh();
    setBusy(false);
  };
  const runTest = async () => {
    setBusy(true);
    await yapeListener.flush(); // despierta el lector, repasa la barra y envía lo pendiente
    await new Promise<void>(r => setTimeout(r, 1500));
    const s = await yapeListener.status();
    let server = true;
    try {
      await ownerRequest('/owner/yape-payments', { token });
    } catch {
      server = false;
    }
    setStatus(s);
    setChecks([
      { label: 'Acceso a notificaciones', ok: s.permission, hint: 'Toca «Dar acceso a notificaciones».' },
      { label: 'Auto-confirmación encendida', ok: s.enabled && s.configured, hint: 'Toca «Encender» (y entra con la cuenta dueña).' },
      { label: 'Lector conectado por Android', ok: s.connected, hint: 'Apaga y vuelve a dar el acceso a notificaciones.' },
      { label: 'Aviso fijo (app siempre viva)', ok: s.keepAlive, hint: 'Permite las notificaciones de LudoLive y vuelve a abrir el panel.' },
      { label: 'Servidor responde', ok: server, hint: 'Revisa el internet o que el servidor esté actualizado.' },
      { label: 'Sin pagos atascados', ok: s.queued === 0 && !s.lastError, hint: s.lastError ?? `${s.queued} por enviar` },
    ]);
    setBusy(false);
  };
  const retry = async () => {
    setBusy(true);
    const sent = await yapeListener.flush();
    toast.info(sent ? `${sent} pago(s) enviados` : 'Nada pendiente por enviar');
    await refresh();
    setBusy(false);
  };

  return (
    <Surface style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.iconBox, { backgroundColor: ready ? 'rgba(16,212,142,0.15)' : 'rgba(245,183,10,0.15)' }]}>
          <Icon icon={Zap} size={18} color={ready ? theme.green : theme.goldLight} />
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">Auto-confirmar con Yape</AppText>
          <AppText variant="caption" tone="muted">
            {ready
              ? 'Activo: cuando llegue un Yape con el mismo monto y código, la recarga se aprueba sola.'
              : !status.permission
              ? 'Falta el permiso de acceso a notificaciones en este celular.'
              : !status.enabled
              ? 'Apagado en este celular.'
              : 'Conectando con tu sesión…'}
          </AppText>
        </View>
        <Badge
          text={ready ? 'ACTIVO' : 'INACTIVO'}
          color={ready ? '#10d48e' : '#ffd95a'}
          background={ready ? 'rgba(16,212,142,0.15)' : 'rgba(245,183,10,0.15)'}
        />
      </View>

      {!status.permission ? (
        <>
          <Button title="Dar acceso a notificaciones" icon={BellRing} size="sm" onPress={() => void yapeListener.openPermissionSettings()} />
          <AppText variant="caption" tone="faint">
            Activa «LudoLive · confirmar recargas con Yape». Si Android dice «ajuste restringido», entra a «Ajustes de la app» → menú ⋮ → «Permitir ajustes restringidos» y vuelve a intentar.
          </AppText>
        </>
      ) : null}

      {status.lastError && status.enabled ? <NoticeBanner tone="red" text={status.lastError} /> : null}
      {status.queued > 0 ? <NoticeBanner tone="gold" text={`${status.queued} pago(s) de Yape esperando enviarse.`} /> : null}

      <View style={styles.actions}>
        <Button
          title={status.enabled ? 'Apagar' : 'Encender'}
          icon={Power}
          size="sm"
          variant={status.enabled ? 'ghost' : 'success'}
          fullWidth={false}
          loading={busy}
          onPress={() => void toggle()}
          style={styles.flex}
        />
        <Button title="Batería / ajustes" icon={BatteryCharging} size="sm" variant="ghost" fullWidth={false} onPress={() => void yapeListener.openAppSettings()} style={styles.flex} />
        <Pressable onPress={() => void runTest()} accessibilityRole="button" accessibilityLabel="Probar lector" style={styles.retry}>
          <Icon icon={Stethoscope} size={17} color={theme.goldLight} />
        </Pressable>
        {status.queued > 0 ? (
          <Pressable onPress={() => void retry()} accessibilityRole="button" accessibilityLabel="Reintentar envío" style={styles.retry}>
            <Icon icon={RefreshCw} size={16} color={theme.goldLight} />
          </Pressable>
        ) : null}
      </View>
      {checks ? (
        <View style={styles.checks}>
          <AppText variant="label" tone="muted">
            PRUEBA DEL LECTOR
          </AppText>
          {checks.map(c => (
            <AppText key={c.label} variant="caption" color={c.ok ? '#10d48e' : '#ff7b9b'}>
              {c.ok ? '✓' : '✗'} {c.label}
              {!c.ok && c.hint ? ` — ${c.hint}` : ''}
            </AppText>
          ))}
          <AppText variant="micro" tone="faint">
            Para probar de punta a punta: pide una recarga y paga ese monto por Yape a este celular.
          </AppText>
        </View>
      ) : null}
      {ready ? (
        <AppText variant="micro" tone={status.connected ? 'faint' : 'gold'}>
          {status.connected ? 'Lector conectado' : 'Lector desconectado por Android: reconectando…'}
          {status.keepAlive ? ' · aviso fijo activo' : ' · sin aviso fijo'}
          {status.lastYapeAt ? ` · último aviso de Yape visto ${formatDateTime(new Date(status.lastYapeAt).toISOString())}` : ' · aún no vio avisos de Yape'}
        </AppText>
      ) : null}
      {ready ? (
        <AppText variant="caption" tone="faint">
          En Xiaomi/Redmi: en «Batería / ajustes» pon «Sin restricciones» y activa «Inicio automático» para que Android no detenga el lector.
        </AppText>
      ) : null}

      {payments && payments.length ? (
        <View style={styles.list}>
          <AppText variant="label" tone="muted">
            PAGOS DE YAPE DETECTADOS
          </AppText>
          {payments.slice(0, 8).map(p => {
            const s = PAYMENT_STATUS[p.status] ?? PAYMENT_STATUS.UNMATCHED;
            return (
              <View key={p.id} style={[styles.row, { borderColor: theme.line }]}>
                <View style={styles.flex}>
                  <AppText variant="caption" style={styles.bold}>
                    {formatSoles(p.amountCents)} · código {p.securityCode}
                    {p.payerName ? ` · ${p.payerName}` : ''}
                  </AppText>
                  <AppText variant="micro" tone="faint">
                    {formatDateTime(p.postedAt)}
                    {p.recharge ? ` · ${p.recharge.displayName} (${p.recharge.tenantName}) +${p.recharge.coins}` : ''}
                  </AppText>
                </View>
                <Badge text={s.text} color={s.color} background={s.background} />
              </View>
            );
          })}
        </View>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  iconBox: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  retry: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  list: { gap: space.xs, marginTop: space.xs },
  checks: { gap: 2, padding: space.sm, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.04)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs, borderTopWidth: StyleSheet.hairlineWidth },
});
