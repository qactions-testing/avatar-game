import { create } from 'zustand';
import { falta, type Guia } from '../escena/guia.ts';
import { useGustos } from '../nucleo/gustos.ts';
import textos from '../textos.json';
/** Cambia en cada cuadro: vive aparte para no redibujar toda la interfaz. */
export const useGuia = create<{ g: Guia | null }>()(() => ({ g: null }));

/** Líneas que aparecen cuando la prenda queda alineada con su lugar, y cuántos píxeles faltan. */
export function Guias() {
  const g = useGuia((s) => s.g), { guia } = useGustos(); if (!g || (!guia && !g.fuera)) return null; const f = falta(g), T = textos.guia;
  const texto = g.fuera ? T.fuera : g.enLugar ? T.enLugar : !f.x && !f.y ? T.alineada : [f.x && `${f.x > 0 ? '→' : '←'} ${Math.abs(f.x)}`, f.y && `${f.y > 0 ? '↓' : '↑'} ${Math.abs(f.y)}`].filter(Boolean).join('  ') + ' px';
  return (<>
    {guia && !g.fuera && <svg className="guias" aria-hidden="true">{!f.x && <line x1={g.ix} x2={g.ix} y1="0" y2="100%" />}{!f.y && <line y1={g.iy} y2={g.iy} x1="0" x2="100%" />}</svg>}
    <p className="medida" data-fuera={g.fuera || undefined} role="status">{texto}</p>
  </>);
}
