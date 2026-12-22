import type { Cuerpo } from '../src/cuerpo/cuerpo.ts';
import type { Crudo } from '../src/marcas/modelo.ts';
import { prenda } from './comun.ts';
/** Convierte una prenda del catálogo en un archivo «ajeno»: otra unidad, otros ejes, brazos en otra posición y otras proporciones. Sirve para medir contra el original cuánto acierta el ajuste. */
export function ajeno(id: string, c: Cuerpo, o: { unidad?: number; brazos?: number; zArriba?: boolean; vuelta?: boolean; ancho?: number; corrido?: number[]; mitad?: boolean } = {}): Crudo {
  const p = prenda(id, c), n = p.mapa.length, A = c.articulaciones(true), pos = new Float32Array(n * 3), u = o.unidad ?? 1, G = Math.PI / 180, giro = ((47 - (o.brazos ?? 47)) * G), q = o.corrido ?? [0, 0, 0];
  for (let i = 0; i < n; i++) {
    let [x, y, z] = [0, 1, 2].map((k) => p.neutra[p.mapa[i] * 3 + k]); const s = x >= 0 ? 1 : -1, X = x * s - A[0], Y = y - A[1], t = X * Math.cos(47 * G) - Y * Math.sin(47 * G), w = Math.max(0, Math.min(1, (t + 0.03) / 0.11)) * (Y > -0.6 && X > -0.03 && x * s > 0.13 ? 1 : 0) * (Math.abs(X * Math.sin(47 * G) + Y * Math.cos(47 * G)) < 0.17 ? 1 : 0);
    if (giro) { const a = giro * w; x = s * (A[0] + X * Math.cos(a) - Y * Math.sin(a)); y = A[1] + X * Math.sin(a) + Y * Math.cos(a); }
    x *= o.ancho ?? 1; if (o.vuelta) { x = -x; z = -z; } const r = o.zArriba ? [x, -z, y] : [x, y, z]; for (let k = 0; k < 3; k++) pos[i * 3 + k] = (r[k] + q[k]) / u;
  }
  let tri = Uint32Array.from(p.tri); if (o.mitad) tri = tri.filter((_, i) => p.neutra[p.mapa[p.tri[Math.floor(i / 3) * 3]] * 3] > 0);
  return { pos, uv: p.uv.slice(), tri, partes: [{ nombre: id, cuantos: tri.length / 3, desde: 0, material: 0 }], materiales: [{ nombre: id, color: [1, 1, 1], imagen: new Uint8Array(1), recorte: false }], avisos: [] };
}
