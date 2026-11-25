import { create } from 'zustand';

export interface ToastItem {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

interface ToastState {
  toasts: ToastItem[];
  show(kind: ToastItem['kind'], text: string, ms?: number): void;
  dismiss(id: number): void;
}

let seq = 0;

/** Avisos efímeros de toda la app (mismo `notify()` que la web). */
export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show(kind, text, ms = 4500) {
    const id = ++seq;
    set(s => ({ toasts: [...s.toasts, { id, kind, text }].slice(-3) }));
    setTimeout(() => get().dismiss(id), ms);
  },
  dismiss(id) {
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
