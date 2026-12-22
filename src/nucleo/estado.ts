import { base, POR_ID, type Forma } from '../cuerpo/controles.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import type { Peinado } from '../pelo/pelo.ts';
import type { Puesta } from '../prendas/prenda.ts';

export interface Tatuaje { id: string; ancla: Ancla; tam: number; giro: number; color: string; opacidad: number }
export interface Personaje { version: 2; cuerpo: Forma; candados: string[]; piel: string; pelo: Peinado; puestas: Puesta[]; tatuajes: Tatuaje[] }
export const INICIAL: Personaje = {
  version: 2, cuerpo: {}, candados: [], piel: '#b9794f', puestas: [], tatuajes: [],
  pelo: { flequillo: { largo: 0.16, volumen: 0.35, onda: 0.1, color: '#3a2a30' }, izquierda: { largo: 0.46, volumen: 0.3, onda: 0.35, color: '#3a2a30' }, derecha: { largo: 0.46, volumen: 0.3, onda: 0.35, color: '#3a2a30' } },
};
const CLAVE = 'avatar-f3';
export function guardar(p: Personaje, donde: Pick<Storage, 'setItem'> = localStorage): void { donde.setItem(CLAVE, JSON.stringify(p)); }
/** La versión 1 tenía 15 controles; dos se dividieron. Lo desconocido se descarta. */
function migrar(x: unknown): Personaje | null {
  const p = x as (Omit<Personaje, 'version'> & { version: number }) | null; if (!p || !p.cuerpo || (p.version !== 1 && p.version !== 2)) return null; const c: Forma = {};
  for (const [k, v] of Object.entries(p.cuerpo)) { if (typeof v !== 'number' || !Number.isFinite(v)) continue; if (p.version === 1 && k === 'brazos') c.brazo = c.antebrazo = v; else if (p.version === 1 && k === 'piernas') c.largoMuslo = c.largoPantorrilla = v; else if (POR_ID.has(base(k))) c[k] = v; }
  return { ...p, version: 2, cuerpo: c, candados: Array.isArray(p.candados) ? p.candados.filter((k) => POR_ID.has(k)) : [] };
}
/** Devuelve null si no hay nada guardado o si no se entiende: nunca rompe el arranque. */
export function recuperar(donde: Pick<Storage, 'getItem'> = localStorage): Personaje | null {
  try {
    const p = migrar(JSON.parse(donde.getItem(CLAVE) ?? 'null'));
    return p && p.cuerpo && p.pelo?.flequillo && Array.isArray(p.puestas) && Array.isArray(p.tatuajes) ? p : null;
  } catch { return null; }
}
