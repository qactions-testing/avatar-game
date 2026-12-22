import { maximo, SECTORES, TECNICAS, validarPeinado, type Peinado } from '../pelo/peinado.ts';
import tonosOjo from '../../contenido/ojos.json' with { type: 'json' };
import pieles from '../../contenido/pieles.json' with { type: 'json' };
import { OJO, type Personaje } from './estado.ts';
type R = () => number;
const uno = <T,>(r: R, l: T[]): T => l[Math.floor(r() * l.length)];
export const pielAlAzar = (r: R, c: { hondo: number; subtono: number }): string => { const t = pieles[c.subtono].tonos; return t[Math.max(0, Math.min(t.length - 1, Math.round(c.hondo * (t.length - 4) + (r() - 0.5) * 2)))]; };
/** Color de ojos según la piel, como suele darse, con excepciones. `libre`: cualquiera, y a veces rarezas. */
export function ojosAlAzar(r: R, hondo: number, libre = false): Personaje['ojos'] {
  const claros = libre ? 0.6 : hondo < 0.25 ? 0.7 : hondo < 0.5 ? 0.3 : 0.04, G = r() < claros ? tonosOjo.slice(0, 40) : tonosOjo.slice(40, 62), t = uno(r, G), de = (x: { centro: string; borde: string }) => ({ ...OJO, centro: x.centro, borde: x.borde, pupila: Math.round((r() - 0.5) * 80) / 100 || 0 /* sin -0: no sobrevive al guardado */ });
  const i = de(t), d = { ...i }; if (r() < (libre ? 0.15 : 0.015)) { const q = uno(r, tonosOjo); d.centro = q.centro; d.borde = q.borde; } if (r() < (libre ? 0.12 : 0.01)) { i.sectorAncho = 0.15 + r() * 0.3; i.sectorGiro = r(); i.sector = uno(r, tonosOjo).centro; } if (r() < (libre ? 0.08 : 0.01)) d.velo = 0.6 + r() * 0.4;
  return { i, d };
}
const NATURALES = ['#17151a', '#1f1512', '#2e1f1c', '#3d281f', '#5a3524', '#7a4a2e', '#8a4a28', '#a8743f', '#c79a55', '#dcbc82', '#9a9691'], FANTASIA = ['#c2477f', '#7a3fa8', '#2f7f8f', '#c23a2e', '#3f5fb0'];
/** Estilo del catálogo con otro color y pequeños cambios de largo, para que no salgan siempre iguales. */
export function peloAlAzar(r: R, estilos: { peinado: unknown }[]): Peinado {
  const p = validarPeinado(uno(r, estilos).peinado)!, base = uno(r, r() < 0.12 ? FANTASIA : NATURALES), k = 0.85 + r() * 0.35, tipo = r() < 0.6 ? 'ninguna' : uno<(typeof TECNICAS)[number]>(r, [...TECNICAS]), sectores = { ...p.sectores };
  for (const s of SECTORES) if (sectores[s].largo > 0.09) sectores[s] = { ...sectores[s], largo: Math.min(maximo(s), sectores[s].largo * (s.startsWith('flequillo') ? 1 : k)) };
  return { ...p, sectores, tinte: { raiz: base, medios: base, puntas: r() < 0.25 ? uno(r, NATURALES) : base }, tecnica: { tipo, color: uno(r, r() < 0.3 ? FANTASIA : NATURALES), cantidad: 0.2 + r() * 0.5 } };
}
export function velloAlAzar(r: R, hondo: number): Personaje['tonos'] { const c = uno(r, hondo > 0.5 ? ['#17110f', '#1f1512', '#2a1c17'] : hondo > 0.28 ? ['#1f1512', '#2e1f1c', '#3d281f', '#4a3022'] : ['#2e1f1c', '#4a3022', '#6b4a2e', '#8a6a44', '#8a4a28']); return { cejas: c, vello: c }; }
