import { armarCatalogo } from './catalogo.ts';
import type { Receta } from './taller/receta.ts';
import type { RecetaZapato } from './taller/zapatero.ts';
import telas from '../../contenido/telas.json' with { type: 'json' };
import estampados from '../../contenido/estampados.json' with { type: 'json' };
import type { Pie } from '../cuerpo/cuerpo.ts';
import type { Corte } from './molde.ts';
import { ACABADOS, LOGOS_MAX, type Arreglo, type Estampa, type Logo, type Parte, type Puesta, type Tela } from './prenda.ts';

export const TRAMAS = ['lisa', 'piquet', 'lino', 'sarga', 'pelo', 'punto', 'canale', 'tul', 'encaje', 'cuero', 'lentejuela', 'calado'] as const;
export interface FichaTela { id: string; nombre: string; trama: (typeof TRAMAS)[number]; paso: number; contraste: number; marca: number; cuerpo: number; grosor: number; satinado: number; dureza: number; terciopelo: number; metal: number; transparencia: number }
export interface FichaEstampa { id: string; nombre: string; tipo: string; grupo: string; tam: number; tintas: string[]; franjas?: number[][]; vertical?: boolean; lleno?: boolean; radio?: number; cantidad?: number; tamano?: number; petalos?: number; fino?: boolean; niveles?: number[]; /** Figura que se siembra, y si va en filas, girada o alternando tintas. */ figura?: string; filas?: number; gira?: number; alterna?: boolean; dibujo?: string[] }
/** Orden en que se visten, de adentro hacia afuera. */
export const ORDEN = ['interior', 'calzado', 'exterior', 'accesorio'] as const;
export type CapaRopa = (typeof ORDEN)[number];
export interface FichaPrenda { id: string; nombre: string; tipo: string; etiquetas: string[]; capa: CapaRopa; colores: string[]; color2: string; molde?: string; /** Qué reemplaza: dos cosas del mismo lugar no se usan juntas. */ lugar?: 'busto' | 'cadera' | 'pies' | 'cabeza' | 'lentes' | 'manos' | 'orejas' | 'espalda' | 'hombro' | 'cintura'; /** Pose del pie mientras está calzado. */ pie?: Pie; /** No se amolda a la piel: se escala entera y se apoya (armazones de lentes). */ rigida?: boolean; /** Tela de `detalle` si no se elige otra: la suela, el cristal. */ material2?: string; /** Transparencia de fábrica: 0 en lo que va forrado. */ transparencia?: number; desgaste?: number; roturas?: number; /** Calzado armado por el zapatero. */ zapato?: RecetaZapato; /** Tercera parte con color propio: la suela. */ tercero?: { nombre: string; color: string; material: string }; /** Se pone siempre por encima de remeras y pantalones. */ sobre?: boolean; /** Calzado cerrado: el pie entra entero, sin asomar por ningún lado. */ cerrado?: boolean; /** Aprieta el pelo contra la cabeza. */ sombrero?: boolean; /** Cuánto mueve cada control del cuerpo mientras está puesta en su lugar. */ forma?: Record<string, number>; tela: Tela; relieve: number; difuso: number; textura: number; satinado: number; material: string; corte?: Corte; /** Ancho del ribete de las orillas, en metros. */ ribete?: number; /** Nombre de lo que se pinta aparte: botones, vivos, ribetes. */ detalle?: string; /** Marca ficticia (por id) o, en lo cargado, su nombre. */ marca?: string; anio?: number; modelo?: string; /** La cargó quien juega: trae sus propios colores. */ propia?: boolean; /** Molde del que sale. */ patron?: string; /** Cómo se corta sobre el cuerpo. Sin receta, la prenda tiene su propia malla. */ hechura?: Receta; /** Estampado de fábrica. */ estampa?: Partial<Estampa> & { id: string }; ocasiones?: string[] }
export const PRENDAS = new Map(armarCatalogo().map((f) => [f.id, f]));
export const TELAS = new Map((telas as FichaTela[]).map((f) => [f.id, f]));
export const ESTAMPAS = new Map((estampados as FichaEstampa[]).map((f) => [f.id, f]));

const COLOR = /^#[0-9a-f]{6}$/i, num = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : d), color = (v: unknown, d: string) => (COLOR.test(String(v)) ? String(v) : d);
export const estampaDe = (id: string): Estampa => ({ id, tintas: [...ESTAMPAS.get(id)!.tintas] as Estampa['tintas'], escala: 1, giro: 0, x: 0, y: 0 });
export function validarEstampa(x: unknown): Estampa | null {
  const e = x as Partial<Estampa> | null, f = ESTAMPAS.get(e?.id ?? ''); if (!e || !f) return null; const t = Array.isArray(e.tintas) ? e.tintas : [];
  return { id: f.id, tintas: f.tintas.map((c, i) => color(t[i], c)) as Estampa['tintas'], escala: num(e.escala, 0.25, 4, 1), giro: num(e.giro, -180, 180, 0), x: num(e.x, -1, 1, 0), y: num(e.y, -1, 1, 0) };
}
const parte = (x: unknown, c: string, t: string): Parte | null => { const p = x as Partial<Parte> | null; return p && typeof p === 'object' ? { color: color(p.color, c), tela: TELAS.has(p.tela ?? '') ? p.tela! : t, estampa: validarEstampa(p.estampa) } : null; };
/** Se conservan los logos de material que no está en este equipo: vuelven a verse al cargarlo. */
export const ID_LOGO = /^(fic|propio|priv):[\w-]{1,80}$/;
const COPIAS = new WeakMap<object, Logo[]>();
function validarLogos(x: unknown): Logo[] {
  if (!Array.isArray(x) || !x.length) return NINGUNO; const ya = COPIAS.get(x); if (ya) return ya;
  const r = x.slice(0, LOGOS_MAX).flatMap((y): Logo[] => { const l = y as Partial<Logo> | null; if (!l || !ID_LOGO.test(String(l.id)) || !Number.isInteger(l.tri) || l.tri! < 0 || l.tri! > 65535 || !Number.isFinite(l.a! + l.b!)) return []; return [{ id: l.id!, tri: l.tri!, a: num(l.a, 0, 1, 0.3), b: num(l.b, 0, 1, 0.3), tam: num(l.tam, 0.01, 0.6, 0.1), giro: num(l.giro, -1e4, 1e4, 0), acabado: ACABADOS.includes(l.acabado!) ? l.acabado! : 'estampado', tinta: l.tinta ? color(l.tinta, '#1f1b22') : null, fondo: color(l.fondo, '#ffffff'), repite: l.repite === true }]; }); COPIAS.set(x, r); return r;
}
const NINGUNO: Logo[] = [];
const DE_FABRICA = new Map<string, Parte>(), deFabrica = (f: FichaPrenda): Parte => { let p = DE_FABRICA.get(f.id); if (!p) DE_FABRICA.set(f.id, (p = { color: f.color2, tela: f.material2!, estampa: null })); return p; };
const TERCERAS = new Map<string, Parte>(), tercera = (f: FichaPrenda): Parte => { let p = TERCERAS.get(f.id); if (!p) TERCERAS.set(f.id, (p = { color: f.tercero!.color, tela: f.tercero!.material, estampa: null })); return p; };
/** Arreglo completo de una prenda: lo elegido y, donde falte, lo de su ficha. */
export function arreglo(q: Puesta): Arreglo {
  const f = PRENDAS.get(q.id), tela = TELAS.has(q.tela ?? '') ? q.tela! : f?.material ?? 'algodon', o = (v: unknown) => (v === null || v === undefined ? null : num(v, 0, 1, 0));
  return { tela, estampa: validarEstampa(q.estampa === undefined ? f?.estampa : q.estampa), mangas: parte(q.mangas, f?.tercero?.color ?? q.color, f?.tercero?.material ?? tela) ?? (f?.tercero ? tercera(f) : null), detalle: parte(q.detalle, f?.color2 ?? '#ffffff', f?.material2 ?? tela) ?? (f?.material2 ? deFabrica(f) : null), calce: num(q.calce, -1, 1, 0), arremangue: num(q.arremangue, 0, 1, 0), transparencia: o(q.transparencia === undefined ? f?.transparencia : q.transparencia), brillo: o(q.brillo), desgaste: num(q.desgaste ?? f?.desgaste, 0, 1, 0), roturas: num(q.roturas ?? f?.roturas, 0, 1, 0), arrugas: num(q.arrugas, 0, 1, 0.3), logos: validarLogos(q.logos) };
}
/** Con material y estampado a elección. Lo cargado sin costura propia conserva su dibujo. */
export const conTela = (f: FichaPrenda): boolean => !!f.corte || f.capa === 'interior' || !f.propia;
/** Calzado y accesorios: el material cambia cómo se ven, no cuánto abultan. */
const firme = (f: FichaPrenda): boolean => f.capa === 'calzado' || f.capa === 'accesorio';
/** Pose del pie según el calzado que está en su lugar. */
export function pieDe(l: Puesta[]): Pie | undefined { for (const q of l) { const p = PRENDAS.get(q.id)?.pie; if (p && enSuLugar(q)) return p; } return undefined; }
/** Altura de una prenda recién puesta: lo interior, lo fino, los buzos y camperas livianas, los abrigos. Después el orden se cambia a mano. */
export const nivel = (f: FichaPrenda): number => ORDEN.indexOf(f.capa) * 4 + (f.tipo === 'abrigo' ? 2 : f.capa === 'exterior' && f.tipo === 'arriba' && (f.sobre || (TELAS.get(f.material)?.grosor ?? 0) >= 0.0022) ? 1 : 0);
/** Una bota de caña alta va por encima del pantalón: se corre hasta quedar justo después. */
export function sobreElPantalon(l: Puesta[]): Puesta[] { const b = l.findIndex((q) => (PRENDAS.get(q.id)?.zapato?.cana?.alto ?? 0) >= 250), p = l.findIndex((q) => PRENDAS.get(q.id)?.corte?.dobla === 'piernas'); if (b < 0 || p < b) return l; const r = [...l], [x] = r.splice(b, 1); r.splice(p, 0, x); return r; }
export const enSuLugar = (q: Pick<Puesta, 'dx' | 'dy' | 'dz'>): boolean => Math.hypot(q.dx, q.dy, q.dz) < 0.04;
/** Cuerpo con el efecto de lo interior sumado a los controles. Achicar o aplastar pesa según lo que haya: un busto plano casi no cambia. */
export function conForma(cuerpo: Record<string, number>, puestas: Puesta[]): Record<string, number> {
  const formas = puestas.flatMap((q): Record<string, number>[] => { const x = PRENDAS.get(q.id)?.forma; return x ? [x] : []; }); if (!formas.length) return cuerpo;
  const r = { ...cuerpo }, hay = 0.35 + 0.65 * Math.min(1, ((cuerpo.busto ?? 0) + 1) / 2);
  for (const f of formas) for (const [k, v] of Object.entries(f)) r[k] = Math.max(-1, Math.min(1, (r[k] ?? 0) + v * (k === 'busto' && v > 0 ? 1 : hay)));
  return r;
}
export const transparencia = (a: Arreglo): number => a.transparencia ?? TELAS.get(a.tela)!.transparencia;
/** ¿Se ve algo a través? Encaje y tul tienen agujeros aunque el hilo sea opaco. */
export const seVe = (a: Arreglo): boolean => transparencia(a) > 0.005 || [a.tela, a.mangas?.tela, a.detalle?.tela].some((t) => { const f = t && TELAS.get(t); return !!f && ((a.transparencia === null && f.transparencia > 0) || f.trama === 'encaje' || f.trama === 'calado' || f.trama === 'tul'); });
/** Espesor, separación y caída según la tela elegida. */
export function telaDe(q: Puesta, a = arreglo(q)): Tela {
  const f = PRENDAS.get(q.id)!, t = TELAS.get(a.tela)!; if (firme(f)) return transparencia(a) > 0.005 ? { ...f.tela, hundir: Math.min(f.tela.hundir, 0.002) } : f.tela; if (!conTela(f) || t.id === f.material) return seVe(a) ? { ...f.tela, hundir: Math.min(f.tela.hundir, 0.002) } : f.tela;
  const propia = TELAS.get(f.material)!; return { ...f.tela, grosor: Math.max(0.0004, f.tela.grosor + t.grosor - propia.grosor), separacion: Math.max(0.0022, f.tela.separacion + (t.grosor - propia.grosor) * 0.8), hundir: seVe(a) ? 0.002 : f.tela.hundir };
}
/** Prendas que existen, una vez cada una y con números sanos. */
export function validarPuestas(l: unknown[]): Puesta[] {
  const vistas = new Set<string>(); return l.flatMap((x) => {
    const q = x as Partial<Puesta> | null, f = PRENDAS.get(q?.id ?? ''); if (!q || !f || vistas.has(f.id)) return []; vistas.add(f.id);
    const g = Array.isArray(q.giro) && q.giro.length === 4 && q.giro.every((v) => Number.isFinite(v)) ? q.giro : null, m = g ? Math.hypot(...g) : 0;
    const p: Puesta = { id: f.id, dx: num(q.dx, -2, 2, 0), dy: num(q.dy, -2, 2, 0), dz: num(q.dz, -2, 2, 0), giro: (m > 0.01 ? g!.map((v) => (Math.abs(m - 1) < 1e-6 ? v : v / m)) : [0, 0, 0, 1]) as Puesta['giro'], escala: num(q.escala, 0.6, 1.6, 1), color: color(q.color, f.colores[0]) };
    return [{ ...p, ...arreglo({ ...q, ...p }) }];
  });
}
/** Una prenda tapada no puede ser más suelta que la que la tapa, y metida en una cintura se angosta hasta ahí. */
export function bajoOtras(l: Puesta[], i: number): { tope: number; cintura: string | null } {
  const f = PRENDAS.get(l[i].id), r = { tope: 1, cintura: null as string | null }; if (!f?.corte) return r;
  for (const q of l.slice(i + 1)) { const g = PRENDAS.get(q.id); if (!g?.corte || Math.hypot(q.dx, q.dy, q.dz) > 0.04) continue; const c = Math.min(num(q.calce, -1, 1, 0), g.corte.cinto === undefined ? 1 : 0); /* bajo un cinto no entra nada suelto */ if (g.corte.cuelga === 'cintura') { if (f.corte.cuelga === 'hombros') r.cintura = q.id; else r.tope = Math.min(r.tope, c); } else if (f.corte.cuelga === 'hombros' || g.tipo === 'vestidos' || g.tipo === 'abrigo') r.tope = Math.min(r.tope, c); }
  return r;
}
