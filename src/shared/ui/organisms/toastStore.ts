import { useEffect } from 'react';
import { create } from 'zustand';
import { haptic } from '@/shared/lib/haptics';

export interface ToastItem {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
  /** Cuánto dura en pantalla (ms): la barra de tiempo restante se anima con esto. */
  ms: number;
  /** Cambia cada vez que el aviso se renueva (mismo aviso repetido): reinicia la barra. */
  stamp: number;
}

interface ToastState {
  toasts: ToastItem[];
  /** Espacio extra arriba (p. ej. la cabecera del en vivo). Lo fija la pantalla visible. */
  offsetTop: number;
  show(kind: ToastItem['kind'], text: string, ms?: number): void;
  dismiss(id: number): void;
}

let seq = 0;
/** El mismo aviso repetido en este lapso no se apila: se renueva el que ya está. */
const DEDUPE_MS = 2500;
const shownAt = new Map<number, number>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

/** Avisos efímeros de toda la app (mismo `notify()` que la web). */
export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  offsetTop: 0,
  show(kind, text, ms = 4500) {
    const now = Date.now();
    const same = get().toasts.find(
      t =>
        t.kind === kind &&
        t.text === text &&
        now - (shownAt.get(t.id) ?? 0) < DEDUPE_MS,
    );
    const id = same?.id ?? ++seq;
    if (same) {
      set(s => ({
        toasts: s.toasts.map(t => (t.id === id ? { ...t, ms, stamp: now } : t)),
      }));
    } else {
      set(s => ({
        toasts: [...s.toasts, { id, kind, text, ms, stamp: now }].slice(-3),
      }));
      // Un toque corto para confirmar o alertar (los avisos informativos no vibran).
      if (kind !== 'info') haptic(kind === 'error' ? [0, 14, 70, 14] : 10);
    }
    shownAt.set(id, now);
    clearTimeout(timers.get(id));
    timers.set(
      id,
      setTimeout(() => get().dismiss(id), ms),
    );
  },
  dismiss(id) {
    clearTimeout(timers.get(id));
    timers.delete(id);
    shownAt.delete(id);
    set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }));
  },
}));

/** Atajos para usar fuera de componentes (stores, sockets, mutaciones). */
export const toast = {
  success: (text: string, ms?: number) =>
    useToastStore.getState().show('success', text, ms),
  error: (text: string, ms?: number) =>
    useToastStore.getState().show('error', text, ms),
  info: (text: string, ms?: number) =>
    useToastStore.getState().show('info', text, ms),
};

/** La pantalla visible baja los avisos `offset` px (y los devuelve arriba al salir). */
export function useToastOffset(offset: number) {
  useEffect(() => {
    useToastStore.setState({ offsetTop: offset });
    return () => useToastStore.setState({ offsetTop: 0 });
  }, [offset]);
}
