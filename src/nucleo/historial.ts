import { useCallback, useRef, useState } from 'react';
/** Deshacer y rehacer de un valor. Los cambios seguidos (una barra en movimiento) cuentan como uno. */
export function useHistorial<T>(actual: () => T, aplicar: (v: T) => void) {
  const h = useRef<{ antes: T[]; despues: T[]; t: number }>({ antes: [], despues: [], t: -1e9 }), [, pintar] = useState(0);
  const cambiar = useCallback((v: T) => { const x = h.current, t = performance.now(); if (t - x.t > 700) { x.antes.push(actual()); if (x.antes.length > 500) x.antes.shift(); } x.t = t; x.despues = []; aplicar(v); pintar((n) => n + 1); }, [actual, aplicar]);
  const ir = useCallback((de: 'antes' | 'despues') => { const x = h.current, v = x[de].pop(); if (v === undefined) return; x[de === 'antes' ? 'despues' : 'antes'].push(actual()); x.t = -1e9; aplicar(v); pintar((n) => n + 1); }, [actual, aplicar]);
  return { cambiar, deshacer: () => ir('antes'), rehacer: () => ir('despues'), puedeDeshacer: h.current.antes.length > 0, puedeRehacer: h.current.despues.length > 0 };
}
