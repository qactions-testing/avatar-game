import type { Ancla } from '../pintura/desplegar.ts';
import type { Peinado } from '../pelo/pelo.ts';
import type { Puesta } from '../prendas/prenda.ts';

export interface Tatuaje { id: string; ancla: Ancla; tam: number; giro: number; color: string; opacidad: number }
export interface Personaje { version: 1; cuerpo: Record<string, number>; piel: string; pelo: Peinado; puestas: Puesta[]; tatuajes: Tatuaje[] }
export const INICIAL: Personaje = {
  version: 1, cuerpo: {}, piel: '#b9794f', puestas: [], tatuajes: [],
  pelo: { flequillo: { largo: 0.16, volumen: 0.35, onda: 0.1, color: '#3a2a30' }, izquierda: { largo: 0.46, volumen: 0.3, onda: 0.35, color: '#3a2a30' }, derecha: { largo: 0.46, volumen: 0.3, onda: 0.35, color: '#3a2a30' } },
};
const CLAVE = 'avatar-f3';
export function guardar(p: Personaje, donde: Pick<Storage, 'setItem'> = localStorage): void { donde.setItem(CLAVE, JSON.stringify(p)); }
/** Devuelve null si no hay nada guardado o si no se entiende: nunca rompe el arranque. */
export function recuperar(donde: Pick<Storage, 'getItem'> = localStorage): Personaje | null {
  try {
    const p = JSON.parse(donde.getItem(CLAVE) ?? 'null') as Personaje | null;
    return p && p.version === 1 && p.cuerpo && p.pelo?.flequillo && Array.isArray(p.puestas) && Array.isArray(p.tatuajes) ? p : null;
  } catch { return null; }
}
