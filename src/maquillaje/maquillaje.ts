import datos from '../../contenido/maquillaje.json' with { type: 'json' };

export const TIPOS = ['base', 'corrector', 'contorno', 'rubor', 'iluminador', 'sombra', 'delineado', 'pestanas', 'cejas', 'delineador', 'labial'] as const;
export type TipoCapa = (typeof TIPOS)[number];
export const ACABADOS = ['mate', 'satinado', 'brillante', 'glitter', 'metal'] as const;
export type Acabado = (typeof ACABADOS)[number];
/** Una capa de maquillaje. Color vacío: sale del tono de piel (o del pelo de la ceja). `lado`, solo si va en un lado. */
export interface Capa { tipo: TipoCapa; forma: string; color: string; intensidad: number; difuso: number; acabado: Acabado; lado?: 'i' | 'd' }
/** Pedazo de una forma, en milímetros de la cara base: trazo con radio por punto o zona cerrada. */
export type Parte = { trazo: number[][] } | { zona: number[][] };
export interface FormaCapa { id: string; nombre: string; partes?: Parte[]; /** Borde en milímetros con el difuminado en 0 y en 1. */ suave?: number[]; largo?: number; volumen?: number; grosor?: number; densidad?: number; borra?: number; borde?: number; ancho?: number }
export interface Look { id: string; nombre: string; anio: number; etiquetas: string[]; capas: Capa[] }
export const FORMAS = datos.formas as unknown as Record<TipoCapa, FormaCapa[]>, LOOKS = datos.looks as Look[];
/** Lo que se pinta sobre la piel; el resto cambia pestañas, cejas y labios. */
export const PINTADAS: readonly TipoCapa[] = ['base', 'corrector', 'contorno', 'rubor', 'iluminador', 'sombra', 'delineado'];
/** De estos se pueden usar varias formas a la vez. */
export const VARIAS: readonly TipoCapa[] = ['sombra', 'delineado'];
export const formaDe = (c: Pick<Capa, 'tipo' | 'forma'>): FormaCapa => FORMAS[c.tipo].find((f) => f.id === c.forma) ?? FORMAS[c.tipo][0];
const COLOR = /^#[0-9a-f]{6}$/i, num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
/** De abajo hacia arriba, como se aplica. Dentro de un mismo tipo se respeta el orden elegido. */
export const ordenar = (l: Capa[]): Capa[] => l.map((c, i) => [c, i] as const).sort((a, b) => TIPOS.indexOf(a[0].tipo) - TIPOS.indexOf(b[0].tipo) || a[1] - b[1]).map(([c]) => c);
export function validarMaquillaje(x: unknown): Capa[] {
  const vistos = new Set<string>(); return ordenar((Array.isArray(x) ? x : []).slice(0, 200).flatMap((y: unknown) => {
    const c = y as Partial<Capa> | null; if (!c || !TIPOS.includes(c.tipo as TipoCapa) || !FORMAS[c.tipo!].some((f) => f.id === c.forma)) return []; const k = VARIAS.includes(c.tipo!) ? `${c.tipo}:${c.forma}` : c.tipo!; if (vistos.has(k)) return []; vistos.add(k);
    return [{ tipo: c.tipo!, forma: c.forma!, color: COLOR.test(String(c.color)) ? c.color! : '', intensidad: num(c.intensidad, 0.8), difuso: num(c.difuso, 0.35), acabado: ACABADOS.find((a) => a === c.acabado) ?? 'mate', ...(c.lado === 'i' || c.lado === 'd' ? { lado: c.lado } : {}) }];
  }));
}
/** Pone una capa: reemplaza a la del mismo lugar o se suma en su orden. */
export function ponerCapa(l: Capa[], c: Capa): Capa[] { const i = l.findIndex((x) => x.tipo === c.tipo && (!VARIAS.includes(c.tipo) || x.forma === c.forma)); return i < 0 ? ordenar([...l, c]) : l.map((x, k) => (k === i ? c : x)); }
export const capaNueva = (tipo: TipoCapa, forma = FORMAS[tipo][0].id): Capa => ({ tipo, forma, intensidad: 0.75, difuso: tipo === 'delineado' ? 0.05 : 0.4, acabado: tipo === 'iluminador' ? 'satinado' : 'mate', color: { base: '', corrector: '', contorno: '', rubor: '#d9705f', iluminador: '', sombra: '#8a5c43', delineado: '#120d0f', pestanas: '#120d0f', cejas: '', delineador: '#7a2a30', labial: '#b8323c' }[tipo] });
export const buscarLooks = (texto: string, etiqueta: string): Look[] => { const n = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = n(texto).split(/\s+/).filter(Boolean); return LOOKS.filter((l) => (!etiqueta || l.etiquetas.includes(etiqueta)) && q.every((w) => n(`${l.nombre} ${l.anio} ${l.etiquetas.join(' ')}`).includes(w))); };
