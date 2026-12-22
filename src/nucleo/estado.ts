import catalogo from '../../contenido/prendas.json' with { type: 'json' };
import { base, POR_ID, type Forma } from '../cuerpo/controles.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import type { Peinado } from '../pelo/pelo.ts';
import type { Puesta } from '../prendas/prenda.ts';

export interface Tatuaje { id: string; ancla: Ancla; tam: number; giro: number; color: string; opacidad: number }
/** Cada ojo por separado. `sector` es la heterocromía parcial; `velo`, la opacidad de un ojo ciego. */
export interface Ojo { centro: string; borde: string; sector: string; sectorAncho: number; sectorGiro: number; pupila: number; iris: number; brillo: number; esclera: string; velo: number }
export interface Personaje { version: 3; cuerpo: Forma; candados: string[]; piel: string; ojos: { i: Ojo; d: Ojo }; tonos: { cejas: string; vello: string }; pelo: Peinado; puestas: Puesta[]; tatuajes: Tatuaje[] }
export const OJO: Ojo = { centro: '#a4702c', borde: '#4c2410', sector: '#5a8f5a', sectorAncho: 0, sectorGiro: 0.25, pupila: 0, iris: 0, brillo: 0.6, esclera: '#f6f1ee', velo: 0 };
export const INICIAL: Personaje = {
  version: 3, cuerpo: {}, candados: [], piel: '#c98f66', ojos: { i: OJO, d: OJO }, tonos: { cejas: '#2e1f1c', vello: '#2e1f1c' }, puestas: [], tatuajes: [],
  pelo: { flequillo: { largo: 0.16, volumen: 0.35, onda: 0.1, color: '#3a2a30' }, izquierda: { largo: 0.46, volumen: 0.3, onda: 0.35, color: '#3a2a30' }, derecha: { largo: 0.46, volumen: 0.3, onda: 0.35, color: '#3a2a30' } },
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
/** La versión 1 tenía 15 controles; dos se dividieron. La 2 no guardaba ojos ni colores de vello. Lo desconocido se descarta. */
function migrar(x: unknown): Personaje | null {
  const p = x as (Omit<Personaje, 'version'> & { version: number }) | null; if (!p || !p.cuerpo || ![1, 2, 3].includes(p.version)) return null; const c: Forma = {};
  for (const [k, v] of Object.entries(p.cuerpo)) { if (typeof v !== 'number' || !Number.isFinite(v)) continue; if (p.version === 1 && k === 'brazos') c.brazo = c.antebrazo = v; else if (p.version === 1 && k === 'piernas') c.largoMuslo = c.largoPantorrilla = v; else if (POR_ID.has(base(k))) c[k] = Math.max(-1, Math.min(1, v)); }
  const color = (v: unknown, d: string) => (COLOR.test(String(v)) ? String(v) : d);
  return { ...p, version: 3, cuerpo: c, piel: color(p.piel, INICIAL.piel), ojos: { i: ojo(p.ojos?.i), d: ojo(p.ojos?.d) }, tonos: { cejas: color(p.tonos?.cejas, INICIAL.tonos.cejas), vello: color(p.tonos?.vello, INICIAL.tonos.vello) }, candados: Array.isArray(p.candados) ? p.candados.filter((k) => POR_ID.has(k) || EXTRAS.includes(k)) : [] };
}
const num = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : d);
/** Prendas que existen, una vez cada una y con números sanos. */
export function validarPuestas(l: unknown[]): Puesta[] {
  const vistas = new Set<string>(); return l.flatMap((x) => {
    const q = x as Partial<Puesta> | null, f = catalogo.find((k) => k.id === q?.id); if (!q || !f || vistas.has(f.id)) return []; vistas.add(f.id);
    const g = Array.isArray(q.giro) && q.giro.length === 4 && q.giro.every((v) => Number.isFinite(v)) ? q.giro : null, m = g ? Math.hypot(...g) : 0;
    return [{ id: f.id, dx: num(q.dx, -2, 2, 0), dy: num(q.dy, -2, 2, 0), dz: num(q.dz, -2, 2, 0), giro: (m > 0.01 ? g!.map((v) => (Math.abs(m - 1) < 1e-6 ? v : v / m)) : [0, 0, 0, 1]) as Puesta['giro'], escala: num(q.escala, 0.6, 1.6, 1), color: COLOR.test(String(q.color)) ? q.color! : f.colores[0] }];
  });
}
function validarTatuajes(l: unknown[]): Tatuaje[] {
  return l.slice(0, 500).flatMap((x) => { const t = x as Partial<Tatuaje> | null, a = t?.ancla; if (!t || !a || (t.id !== 'flor' && !MARCAS.includes(t.id ?? '')) || !Number.isInteger(a.tri) || a.tri < 0 || a.tri >= TRIANGULOS || !Number.isFinite(a.a + a.b)) return []; return [{ id: t.id!, ancla: { tri: a.tri, a: a.a, b: a.b }, tam: num(t.tam, 0.003, 0.4, 0.1), giro: num(t.giro, -1e4, 1e4, 0), color: t.color === '' || COLOR.test(String(t.color)) ? t.color! : '#1d2430', opacidad: num(t.opacidad, 0, 1, 0.9) }]; });
}
/** Personaje de cualquier origen (navegador o archivo), revisado campo por campo. */
export function validar(x: unknown): Personaje | null {
  const p = migrar(x); if (!p || !p.pelo?.flequillo || !Array.isArray(p.puestas) || !Array.isArray(p.tatuajes)) return null;
  const pelo = Object.fromEntries(Object.entries(INICIAL.pelo).map(([s, d]) => { const m = p.pelo[s as keyof Peinado] ?? d; return [s, { largo: num(m.largo, 0.01, 1.1, d.largo), volumen: num(m.volumen, 0, 1, d.volumen), onda: num(m.onda, 0, 1, d.onda), color: COLOR.test(String(m.color)) ? m.color : d.color }]; })) as unknown as Peinado;
  return { version: 3, cuerpo: p.cuerpo, candados: p.candados, piel: p.piel, ojos: p.ojos, tonos: p.tonos, pelo, puestas: validarPuestas(p.puestas), tatuajes: validarTatuajes(p.tatuajes) };
}
/** Devuelve null si no hay nada guardado o si no se entiende: nunca rompe el arranque. */
export function recuperar(donde: Pick<Storage, 'getItem'> = localStorage): Personaje | null { try { return validar(JSON.parse(donde.getItem(CLAVE) ?? 'null')); } catch { return null; } }
