import { create } from 'zustand';
import { HEX } from './color.ts';
/** Preferencias de quien juega: colores recientes y favoritos, y prendas favoritas. */
interface Gustos { recientes: string[]; favoritos: string[]; prendas: string[]; usar: (c: string) => void; favorito: (c: string) => void; prenda: (id: string) => void }
const CLAVE = 'avatar-gustos';
function leer(): Pick<Gustos, 'recientes' | 'favoritos' | 'prendas'> {
  try { const x = JSON.parse(globalThis.localStorage?.getItem(CLAVE) ?? '{}') as Record<string, unknown>, l = (k: string, si: (s: string) => boolean) => (Array.isArray(x[k]) ? (x[k] as unknown[]).filter((s): s is string => typeof s === 'string' && si(s)) : []); return { recientes: l('recientes', (s) => HEX.test(s)), favoritos: l('favoritos', (s) => HEX.test(s)), prendas: l('prendas', () => true) }; } catch { return { recientes: [], favoritos: [], prendas: [] }; }
}
const cambiar = (l: string[], x: string) => (l.includes(x) ? l.filter((k) => k !== x) : [x, ...l]);
export const useGustos = create<Gustos>()((set) => ({ ...leer(), usar: (c) => set((s) => ({ recientes: [c, ...s.recientes.filter((k) => k !== c)].slice(0, 14) })), favorito: (c) => set((s) => ({ favoritos: cambiar(s.favoritos, c) })), prenda: (id) => set((s) => ({ prendas: cambiar(s.prendas, id) })) }));
useGustos.subscribe(({ recientes, favoritos, prendas }) => { try { globalThis.localStorage?.setItem(CLAVE, JSON.stringify({ recientes, favoritos, prendas })); } catch { /* sin lugar: se pierde solo la preferencia */ } });
