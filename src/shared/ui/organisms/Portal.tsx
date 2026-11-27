import { Fragment, useId, useLayoutEffect, type ReactNode } from 'react';
import { create } from 'zustand';

/**
 * Portal mínimo: lo que se pone dentro de <Portal> se dibuja en <PortalHost> (raíz de la app),
 * encima de la navegación, el menú y el feed, pero DENTRO de la ventana principal.
 *
 * Por qué no un <Modal>: en Android con pantalla completa (edge-to-edge, obligatorio desde
 * Android 15) el Modal es otra ventana que no se ajusta al teclado y no emite los eventos de
 * teclado a JS, así que el teclado tapaba la hoja del PIN. En la ventana principal sí llegan.
 */
interface PortalState {
  nodes: { id: string; node: ReactNode }[];
  mount(id: string, node: ReactNode): void;
  unmount(id: string): void;
}

const usePortalStore = create<PortalState>(set => ({
  nodes: [],
  mount: (id, node) =>
    set(s => {
      const i = s.nodes.findIndex(n => n.id === id);
      if (i < 0) return { nodes: [...s.nodes, { id, node }] };
      const nodes = s.nodes.slice();
      nodes[i] = { id, node };
      return { nodes };
    }),
  unmount: id => set(s => ({ nodes: s.nodes.filter(n => n.id !== id) })),
}));

export function Portal({ children }: { children: ReactNode }) {
  const id = useId();
  useLayoutEffect(() => {
    usePortalStore.getState().mount(id, children);
  }, [id, children]);
  useLayoutEffect(() => () => usePortalStore.getState().unmount(id), [id]);
  return null;
}

/** Va una sola vez en la raíz de la app, después de la navegación. */
export function PortalHost() {
  const nodes = usePortalStore(s => s.nodes);
  return (
    <>
      {nodes.map(n => (
        <Fragment key={n.id}>{n.node}</Fragment>
      ))}
    </>
  );
}
