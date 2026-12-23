import { create } from 'zustand';
import { HEX } from './color.ts';
export type Fluidez = 'auto' | 'alta' | 'liviana'; export const FLUIDEZ: Fluidez[] = ['auto', 'alta', 'liviana'];
/** Preferencias de quien juega: colores recientes y favoritos, prendas favoritas y ayudas para encastrar. */
interface Gustos { recientes: string[]; favoritos: string[]; prendas: string[]; iman: boolean; guia: boolean; fluidez: Fluidez; sonido: boolean; /** Ya vio, o no quiso, el recorrido. */ visto: boolean; usar: (c: string) => void; favorito: (c: string) => void; prenda: (id: string) => void }
const CLAVE = 'avatar-gustos';
function leer(): Pick<Gustos, 'recientes' | 'favoritos' | 'prendas' | 'iman' | 'guia' | 'fluidez' | 'sonido' | 'visto'> {
  try { const x = JSON.parse(globalThis.localStorage?.getItem(CLAVE) ?? '{}') as Record<string, unknown>, l = (k: string, si: (s: string) => boolean) => (Array.isArray(x[k]) ? (x[k] as unknown[]).filter((s): s is string => typeof s === 'string' && si(s)) : []); return { recientes: l('recientes', (s) => HEX.test(s)), favoritos: l('favoritos', (s) => HEX.test(s)), prendas: l('prendas', () => true), iman: x.iman === true, guia: x.guia !== false, fluidez: FLUIDEZ.find((f) => f === x.fluidez) ?? 'auto', sonido: x.sonido === true, visto: x.visto === true }; } catch { return { recientes: [], favoritos: [], prendas: [], iman: false, guia: true, fluidez: 'auto', sonido: false, visto: false }; }
}
const cambiar = (l: string[], x: string) => (l.includes(x) ? l.filter((k) => k !== x) : [x, ...l]);
export const useGustos = create<Gustos>()((set) => ({ ...leer(), usar: (c) => set((s) => ({ recientes: [c, ...s.recientes.filter((k) => k !== c)].slice(0, 14) })), favorito: (c) => set((s) => ({ favoritos: cambiar(s.favoritos, c) })), prenda: (id) => set((s) => ({ prendas: cambiar(s.prendas, id) })) }));
useGustos.subscribe(({ recientes, favoritos, prendas, iman, guia, fluidez, sonido, visto }) => { try { globalThis.localStorage?.setItem(CLAVE, JSON.stringify({ recientes, favoritos, prendas, iman, guia, fluidez, sonido, visto })); } catch { /* sin lugar: se pierde solo la preferencia */ } });
