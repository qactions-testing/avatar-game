import fichas from '../../contenido/marcas.json' with { type: 'json' };
/** Marca inventada para el juego. El logo son trazos sobre una caja de `w`×`h`. */
export interface Marca { id: string; nombre: string; desde: number; rubro: string; lema: string; colores: string[]; logo: { w: number; h: number; trazos: { d: string; c: string }[] } }
export const FICTICIAS = new Map((fichas as Marca[]).map((m) => [m.id, m]));
/** Lo que hace falta para dibujar un logo, venga de donde venga. */
export interface Dibujo { id: string; nombre: string; marca: string; /** Ancho sobre alto. */ aspecto: number; /** Trama sin bordes: al repetirse, una pega con la otra. */ continuo?: boolean; pintar: (g: CanvasRenderingContext2D, w: number, h: number) => void }
export const LOGOS = new Map<string, Dibujo>();
for (const m of FICTICIAS.values()) LOGOS.set(`fic:${m.id}`, { id: `fic:${m.id}`, nombre: m.nombre, marca: m.nombre, aspecto: m.logo.w / m.logo.h, pintar: (g, w, h) => { g.save(); g.scale(w / m.logo.w, h / m.logo.h); for (const t of m.logo.trazos) { g.fillStyle = t.c; g.fill(new Path2D(t.d)); } g.restore(); } });
export const decada = (anio: number | null | undefined): number | null => (anio ? Math.floor(anio / 10) * 10 : null);
