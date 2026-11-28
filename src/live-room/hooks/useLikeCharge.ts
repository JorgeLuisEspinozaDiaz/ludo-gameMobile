import { useCallback, useEffect, useRef, useState } from 'react';

/** Cada tantos toques la barra se llena y se envían (aunque se siga tocando). */
export const LIKES_PER_CHARGE = 30;
/** Al dejar de tocar este tiempo, se envían los que quedan y termina la racha (x1, x2…). */
const IDLE_MS = 1200;

/**
 * Corazones estilo TikTok: los toques NO suben el contador al instante. Se acumulan (llenan la
 * barra de carga y la racha xN) y se envían en lote al dejar de tocar o al llenarse la barra; el
 * total sube cuando el servidor lo reparte a toda la sala. Los corazones de los demás (lo que
 * sube el total sin ser mío) se ven volando.
 */
export function useLikeCharge({
  serverLikes,
  sendLikes,
  spawn,
}: {
  /** Total de la sala (lo manda el servidor). */
  serverLikes: number;
  sendLikes: (count: number) => void;
  /** Hace volar N corazones. */
  spawn: (count: number) => void;
}) {
  const unsent = useRef(0);
  const inflight = useRef(0);
  const prevServer = useRef(serverLikes);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, setPending] = useState(0);
  const [combo, setCombo] = useState(0);

  // Lo que subió el total y no eran mis envíos: corazones de otros espectadores.
  useEffect(() => {
    const others = serverLikes - prevServer.current - inflight.current;
    prevServer.current = serverLikes;
    inflight.current = 0;
    if (others > 0) spawn(Math.min(others, 4));
  }, [serverLikes, spawn]);

  const flush = useCallback(() => {
    const count = unsent.current;
    unsent.current = 0;
    setPending(0);
    if (count > 0) {
      inflight.current += count;
      sendLikes(count);
    }
  }, [sendLikes]);

  const tap = useCallback(() => {
    spawn(1);
    unsent.current += 1;
    setCombo(c => c + 1);
    if (unsent.current >= LIKES_PER_CHARGE) flush();
    else setPending(unsent.current);
    if (idle.current) clearTimeout(idle.current);
    idle.current = setTimeout(() => {
      idle.current = null;
      setCombo(0);
      flush();
    }, IDLE_MS);
  }, [spawn, flush]);

  // Al salir de la sala no se envía nada (el socket ya puede ser de otra sala).
  useEffect(
    () => () => {
      if (idle.current) clearTimeout(idle.current);
    },
    [],
  );

  return {
    tap,
    /** Racha actual (x1, x2…); 0 = sin tocar. */
    combo,
    /** Toques aún sin enviar. */
    pending,
    /** Llenado de la barra de carga (0–1). */
    charge: pending / LIKES_PER_CHARGE,
  };
}
