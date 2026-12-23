import { readFileSync } from 'node:fs';
import { Cuerpo } from '../src/cuerpo/cuerpo.ts';
import type { Indice } from '../src/nucleo/binario.ts';
import { armarCatalogo } from '../src/prendas/catalogo.ts';
import { Prenda, type Tela } from '../src/prendas/prenda.ts';
import { coser } from '../src/prendas/taller/coser.ts';
const R = new URL('../public/f3/', import.meta.url), bin = (n: string) => { const b = readFileSync(new URL(n, R)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export const indice = JSON.parse(readFileSync(new URL('indice.json', R), 'utf8')) as Indice;
export const catalogo = JSON.parse(readFileSync(new URL('../contenido/prendas.json', import.meta.url), 'utf8')) as { id: string; capa: string; colores: string[]; molde?: string; tela: Tela }[];
export const cuerpo = () => new Cuerpo(bin(indice.cuerpo.archivo), indice.cuerpo);
import { calzar } from '../src/prendas/taller/zapatero.ts';
const HORMAS = new Map(armarCatalogo().filter((f) => f.zapato).map((f) => [f.id, f.zapato!]));
const RECETAS = new Map(armarCatalogo().filter((f) => f.hechura).map((f) => [f.id, f.hechura!]));
/** Las del taller se cosen con su receta; las demás se leen de `/f3`. */
export const prenda = (id: string, c: Cuerpo) => { const h = HORMAS.get(id); if (h) { const x = calzar(h, c); return new Prenda(x.bin, x.entrada, c); } const r = RECETAS.get(id); if (r) { const x = coser(r, c); return new Prenda(x.bin, x.entrada, c); } return new Prenda(bin(indice.piezas[id].archivo), indice.piezas[id], c); };
/** Seis cuerpos muy distintos: la matriz pedida para probar talles. */
export const CUERPOS: Record<string, Record<string, number>> = {
  base: {}, caderaAncha: { cadera: 1, gluteos: 1, muslos: 1, cintura: -0.6 }, bustoGrande: { busto: 1, alturaBusto: 0.5, cintura: -0.8 },
  alta: { altura: 1, largoMuslo: 1, largoPantorrilla: 1, peso: -0.7, cuello: 0.6 }, baja: { altura: -1, largoMuslo: -0.6, largoPantorrilla: -0.6, peso: 0.5 }, grande: { peso: 1, abdomen: 1, brazo: 1, antebrazo: 1, hombros: 0.8, busto: 0.7 },
};
export const alto = (c: Cuerpo, n: number) => { let a = -1e9, b = 1e9; for (let i = 1; i < n * 3; i += 3) { a = Math.max(a, c.pos[i]); b = Math.min(b, c.pos[i]); } return a - b; };
/** Distancia con signo de cada punto de la joya a la superficie que tiene más cerca, en milímetros. */
export const roce = (o: { pos: ArrayLike<number> }, pos: ArrayLike<number>, normal: ArrayLike<number>, cerca: (x: number, y: number, z: number) => number) => { const r: number[] = []; for (let i = 0; i < o.pos.length; i += 3) { const b = cerca(o.pos[i], o.pos[i + 1], o.pos[i + 2]) * 3; if (b >= 0) r.push(((o.pos[i] - pos[b]) * normal[b] + (o.pos[i + 1] - pos[b + 1]) * normal[b + 1] + (o.pos[i + 2] - pos[b + 2]) * normal[b + 2]) * 1000); } return r; };
