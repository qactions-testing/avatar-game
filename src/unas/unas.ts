import datos from '../../contenido/unas.json' with { type: 'json' };
import { ACABADOS, type Acabado } from '../maquillaje/maquillaje.ts';

export const UNAS_N = 20;
/** Una uña. Los colores vacíos o que faltan son los del diseño. */
export interface Una { forma: string; largo: number; diseno: string; colores: string[]; acabado: Acabado | '' }
/** Mano izquierda (pulgar a meñique), mano derecha, pie izquierdo (gordo a chico) y pie derecho. */
export type Unas = Una[];
export interface CapaUna { t: string; c: number; c2?: number; a?: number; curva?: number; sube?: number; ancho?: number; desde?: number; hasta?: number; x?: number; y?: number; r?: number; n?: number; semilla?: number; fino?: number; menos?: number;
  /** `d` es el motivo suelto; `puntas`, cuántas tiene; `giro`, en grados. */
  d?: string; c3?: number; giro?: number; puntas?: number }
/** Perfil: [avance, medio ancho] desde donde empieza a afinarse hasta la punta. */
export interface FormaUna { id: string; nombre: string; desde: number; perfil: number[][]; sesgo?: number; filo?: number; minimo?: number }
export interface DisenoUna { id: string; nombre: string; etiquetas: string[]; colores: string[]; acabado: Acabado; capas: CapaUna[] }
export const FORMAS_UNA = datos.formas as FormaUna[], DISENOS = datos.disenos as DisenoUna[];
export const formaUna = (id: string): FormaUna => FORMAS_UNA.find((f) => f.id === id) ?? FORMAS_UNA[0], disenoUna = (id: string): DisenoUna => DISENOS.find((d) => d.id === id) ?? DISENOS[0];
export const UNA: Una = { forma: 'squoval', largo: 0.06, diseno: 'natural', colores: [], acabado: '' };
export const UNAS: Unas = Array.from({ length: UNAS_N }, () => UNA);
export const esPie = (n: number) => n >= 10;
const COLOR = /^#[0-9a-f]{6}$/i;
export function validarUnas(x: unknown): Unas {
  const l = Array.isArray(x) ? x : []; return UNAS.map((d, i) => { const y = l[i] as Partial<Una> | null | undefined; if (!y || typeof y !== 'object') return d;
    return { forma: FORMAS_UNA.some((f) => f.id === y.forma) ? y.forma! : d.forma, largo: typeof y.largo === 'number' && Number.isFinite(y.largo) ? Math.max(0, Math.min(1, y.largo)) : d.largo, diseno: DISENOS.some((f) => f.id === y.diseno) ? y.diseno! : d.diseno, colores: Array.isArray(y.colores) ? y.colores.slice(0, 3).map((c) => (COLOR.test(String(c)) ? String(c) : '')) : [], acabado: ACABADOS.find((a) => a === y.acabado) ?? '' }; });
}
/** Medio ancho a `d` metros de la raíz. El afinado nunca empieza sobre el lecho: la uña tapa el dedo de lado a lado. */
export function anchoEn(f: FormaUna, d: number, lecho: number, total: number): number { const d0 = Math.max(f.desde * total, lecho * 0.72); if (d <= d0) return 1; const t = (d - d0) / (total - d0), p = f.perfil; let i = 1; while (i < p.length - 1 && t > p[i][0]) i++; const [a, b] = [p[i - 1], p[i]], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * k; }
