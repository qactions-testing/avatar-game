import { base, POR_ID, type Forma } from '../cuerpo/controles.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import { esImagen, LETRAS, limpiarTexto, TATUAJES } from '../pintura/tatuajes.ts';
import { validarMaquillaje, type Capa } from '../maquillaje/maquillaje.ts';
import { UNAS, validarUnas, type Unas } from '../unas/unas.ts';
import { PEINADO, validarPeinado, type Peinado } from '../pelo/peinado.ts';
import { esFondo } from '../escena/fondos.ts';
import { POSES, QUIETA } from '../pose/poses.ts';
import type { Puesta } from '../prendas/prenda.ts';
import { validarPuestas } from '../prendas/vestir.ts';
import { validarJoyas, type Joya } from '../joyas/joyas.ts';

export interface Tatuaje {
  id: string; ancla: Ancla; /** Lado mayor del dibujo, en metros. */ tam: number; giro: number; /** Tinta de la línea. Vacío: la del diseño. */ color: string; opacidad: number;
  /** Tintas de relleno, en el orden del diseño. Lo que falta o está vacío usa la original. */ tintas?: string[]; espejo?: boolean; /** Texto propio y su letra. */ texto?: string; letra?: string;
}
/** Cada ojo por separado. `sector` es la heterocromía parcial; `velo`, la opacidad de un ojo ciego. */
export interface Ojo { centro: string; borde: string; sector: string; sectorAncho: number; sectorGiro: number; pupila: number; iris: number; brillo: number; esclera: string; velo: number }
export interface Personaje { version: 4; cuerpo: Forma; candados: string[]; piel: string; ojos: { i: Ojo; d: Ojo }; tonos: { cejas: string; vello: string }; pelo: Peinado; puestas: Puesta[]; /** Aros, anillos, piercings, cinturones y todo lo que se apoya en un punto o da una vuelta. */ joyas: Joya[]; tatuajes: Tatuaje[]; /** De abajo hacia arriba. */ maquillaje: Capa[]; unas: Unas; pose: string; /** Respira mientras posa. */ aire: boolean; /** Vacío: estudio; un color: liso; si no, un lugar. */ fondo: string }
export const OJO: Ojo = { centro: '#a4702c', borde: '#4c2410', sector: '#5a8f5a', sectorAncho: 0, sectorGiro: 0.25, pupila: 0, iris: 0, brillo: 0.6, esclera: '#f6f1ee', velo: 0 };
export const INICIAL: Personaje = {
  version: 4, cuerpo: {}, candados: [], piel: '#c98f66', ojos: { i: OJO, d: OJO }, tonos: { cejas: '#2e1f1c', vello: '#2e1f1c' }, puestas: [], joyas: [], tatuajes: [], maquillaje: [], unas: UNAS, pose: QUIETA, /* quien pidió menos movimiento en su equipo arranca sin respiración */ aire: !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, fondo: '',
  pelo: PEINADO,
};
/** Marcas de piel que se ubican a mano, con el mismo mecanismo que los tatuajes. */
export const MARCAS = ['cicatriz_fina', 'cicatriz_ancha', 'cicatriz_puntos', 'lunar', 'mancha'];
/** Triángulos de la malla base de piel: un ancla no puede apuntar a otro. */
export const TRIANGULOS = 26756;
const CLAVE = 'avatar-f3';
export function guardar(p: Personaje, donde: Pick<Storage, 'setItem'> = localStorage): void { donde.setItem(CLAVE, JSON.stringify(p)); }
const COLOR = /^#[0-9a-f]{6}$/i;
function ojo(x: unknown): Ojo { const o = { ...OJO } as Record<string, unknown>, y = (x ?? {}) as Record<string, unknown>; for (const [k, v] of Object.entries(OJO)) if (typeof v === 'string' ? COLOR.test(String(y[k])) : Number.isFinite(y[k])) o[k] = typeof v === 'string' ? y[k] : Math.max(k === 'pupila' || k === 'iris' ? -1 : 0, Math.min(1, y[k] as number)); return o as unknown as Ojo; }
/** Candados que no son un control de forma. */
export const EXTRAS = ['piel', 'ojos'];
/** La versión 1 tenía 15 controles; dos se dividieron. La 2 no guardaba ojos ni colores de vello. La 3 tenía tres sectores de pelo. Lo desconocido se descarta. */
function migrar(x: unknown): Personaje | null {
  const p = x as (Omit<Personaje, 'version'> & { version: number }) | null; if (!p || !p.cuerpo || ![1, 2, 3, 4].includes(p.version)) return null; const c: Forma = {};
  for (const [k, v] of Object.entries(p.cuerpo)) { if (typeof v !== 'number' || !Number.isFinite(v)) continue; if (p.version === 1 && k === 'brazos') c.brazo = c.antebrazo = v; else if (p.version === 1 && k === 'piernas') c.largoMuslo = c.largoPantorrilla = v; else if (POR_ID.has(base(k))) c[k] = Math.max(-1, Math.min(1, v)); }
  const color = (v: unknown, d: string) => (COLOR.test(String(v)) ? String(v) : d);
  return { ...p, version: 4, cuerpo: c, piel: color(p.piel, INICIAL.piel), ojos: { i: ojo(p.ojos?.i), d: ojo(p.ojos?.d) }, tonos: { cejas: color(p.tonos?.cejas, INICIAL.tonos.cejas), vello: color(p.tonos?.vello, INICIAL.tonos.vello) }, candados: Array.isArray(p.candados) ? p.candados.filter((k) => POR_ID.has(k) || EXTRAS.includes(k)) : [] };
}
const num = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : d);
export { validarPuestas };
export const ponerse = (l: unknown): Joya[] => validarJoyas(l, TRIANGULOS);
/** Nada en el juego limita la cantidad: este tope solo protege de un archivo dañado. */
const TOPE = 5000;
export function validarTatuajes(l: unknown): Tatuaje[] {
  const color = (v: unknown, d: string) => (v === '' || COLOR.test(String(v)) ? String(v) : d);
  return (Array.isArray(l) ? l : []).slice(0, TOPE).flatMap((x: unknown) => {
    const t = x as Partial<Tatuaje> | null, a = t?.ancla; if (!t || !a || !(TATUAJES.has(t.id ?? '') || MARCAS.includes(t.id ?? '') || esImagen(t.id)) || !Number.isInteger(a.tri) || a.tri < 0 || a.tri >= TRIANGULOS || !Number.isFinite(a.a + a.b)) return [];
    const texto = typeof t.texto === 'string' ? limpiarTexto(t.texto) : '';
    return [{ id: t.id!, ancla: { tri: a.tri, a: num(a.a, 0, 1, 1 / 3), b: num(a.b, 0, 1, 1 / 3) }, tam: num(t.tam, 0.003, 0.6, 0.1), giro: num(t.giro, -1e4, 1e4, 0), color: color(t.color, '#1d2430'), opacidad: num(t.opacidad, 0, 1, 0.9),
      ...(Array.isArray(t.tintas) && t.tintas.length ? { tintas: t.tintas.slice(0, 3).map((c) => color(c, '')) } : {}), ...(t.espejo === true ? { espejo: true } : {}), ...(texto ? { texto } : {}), ...(LETRAS.has(t.letra ?? '') ? { letra: t.letra! } : {}) }];
  });
}
/** Personaje de cualquier origen (navegador o archivo), revisado campo por campo. */
export function validar(x: unknown): Personaje | null {
  const p = migrar(x), pelo = validarPeinado(p?.pelo) ?? INICIAL.pelo; /* un pelo dañado no hace perder el personaje */ if (!p || !Array.isArray(p.puestas) || !Array.isArray(p.tatuajes)) return null;
  return { version: 4, cuerpo: p.cuerpo, candados: p.candados, piel: p.piel, ojos: p.ojos, tonos: p.tonos, pelo, puestas: validarPuestas(p.puestas), /* lo guardado antes de la Fase 12 no las tenía */ joyas: ponerse(p.joyas), tatuajes: validarTatuajes(p.tatuajes), /* de la Fase 13 */ maquillaje: validarMaquillaje(p.maquillaje), unas: validarUnas(p.unas), /* de la Fase 14 */ pose: POSES.has(p.pose) ? p.pose : QUIETA, aire: p.aire !== false, fondo: esFondo(p.fondo) ? p.fondo : '' };
}
/** Devuelve null si no hay nada guardado o si no se entiende: nunca rompe el arranque. */
export function recuperar(donde: Pick<Storage, 'getItem'> = localStorage): Personaje | null { try { return validar(JSON.parse(donde.getItem(CLAVE) ?? 'null')); } catch { return null; } }
