import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Vecinos } from '../nucleo/malla.ts';
/** Cualquier superficie: la piel o una prenda. */
export interface Superficie { pos: Float32Array; normal: Float32Array; vec: Vecinos; triForma: Uint16Array }
/** Punto de la piel guardado por triángulo: sigue al cuerpo cuando cambia de forma. */
export interface Ancla { tri: number; a: number; b: number }

/**
 * Despliega la piel alrededor de un punto sobre un plano (mapa exponencial discreto, Schmidt 2006).
 * Devuelve coordenadas en metros por vértice de forma; NaN donde no llega.
 */
export function desplegar(c: Superficie, ancla: Ancla, radio: number, cantidad = NB): Float32Array {
  const sal = new Float32Array(cantidad * 2).fill(NaN), dist = new Float32Array(cantidad).fill(1e9), fijo = new Uint8Array(cantidad);
  const t = c.triForma, v = [t[ancla.tri * 3], t[ancla.tri * 3 + 1], t[ancla.tri * 3 + 2]], w = [1 - ancla.a - ancla.b, ancla.a, ancla.b], P = c.pos, N = c.normal;
  const o = [0, 0, 0], n = [0, 0, 0];
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { o[k] += w[j] * P[v[j] * 3 + k]; n[k] += w[j] * N[v[j] * 3 + k]; }
  const ln = Math.hypot(n[0], n[1], n[2]); for (let k = 0; k < 3; k++) n[k] /= ln;
  // Ejes del plano: "arriba" es la vertical del cuerpo proyectada (o el frente, en zonas horizontales)
  const g = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], pn = g[0] * n[0] + g[1] * n[1] + g[2] * n[2];
  const ey = g.map((x, k) => x - pn * n[k]), le = Math.hypot(ey[0], ey[1], ey[2]); for (let k = 0; k < 3; k++) ey[k] /= le;
  const ex = [ey[1] * n[2] - ey[2] * n[1], ey[2] * n[0] - ey[0] * n[2], ey[0] * n[1] - ey[1] * n[0]];
  const aplicar = (dx: number, dy: number, dz: number, m: number): [number, number] => {
    // Gira el paso desde la normal local hasta la del ancla y conserva su largo
    const a = m < 0 ? n : [N[m * 3], N[m * 3 + 1], N[m * 3 + 2]];
    const cx = a[1] * n[2] - a[2] * n[1], cy = a[2] * n[0] - a[0] * n[2], cz = a[0] * n[1] - a[1] * n[0], co = a[0] * n[0] + a[1] * n[1] + a[2] * n[2], k = 1 / (1 + Math.max(co, -0.95));
    const d = cx * dx + cy * dy + cz * dz;
    const x = dx * co + cy * dz - cz * dy + cx * d * k, y = dy * co + cz * dx - cx * dz + cy * d * k, z = dz * co + cx * dy - cy * dx + cz * d * k;
    const u = x * ex[0] + y * ex[1] + z * ex[2], q = x * ey[0] + y * ey[1] + z * ey[2], l = Math.hypot(u, q) || 1, r = Math.hypot(dx, dy, dz) / l;
    return [u * r, q * r];
  };
  const cola: number[] = [];
  for (const i of v) { const d = [0, 1, 2].map((k) => P[i * 3 + k] - o[k]), [a, b] = aplicar(d[0], d[1], d[2], -1); sal[i * 2] = a; sal[i * 2 + 1] = b; dist[i] = Math.hypot(d[0], d[1], d[2]); cola.push(i); }
  while (cola.length) {
    let m = 0; for (let i = 1; i < cola.length; i++) if (dist[cola[i]] < dist[cola[m]]) m = i;
    const i = cola[m]; cola[m] = cola[cola.length - 1]; cola.pop(); if (fijo[i]) continue; fijo[i] = 1;
    if (dist[i] > radio) continue;
    for (let j = c.vec.ini[i]; j < c.vec.ini[i + 1]; j++) {
      const q = c.vec.lista[j]; if (fijo[q] || v.includes(q)) continue;
      const l = Math.hypot(P[q * 3] - P[i * 3], P[q * 3 + 1] - P[i * 3 + 1], P[q * 3 + 2] - P[i * 3 + 2]);
      if (dist[i] + l < dist[q]) { if (dist[q] > 1e8) cola.push(q); dist[q] = dist[i] + l; }
      // Promedio de todos los vecinos ya resueltos
      let su = 0, sv = 0, sw = 0;
      for (let h = c.vec.ini[q]; h < c.vec.ini[q + 1]; h++) {
        const r = c.vec.lista[h]; if (!fijo[r]) continue;
        const dx = P[q * 3] - P[r * 3], dy = P[q * 3 + 1] - P[r * 3 + 1], dz = P[q * 3 + 2] - P[r * 3 + 2], [a, b] = aplicar(dx, dy, dz, r), e = 1 / (Math.hypot(dx, dy, dz) + 1e-6);
        su += e * (sal[r * 2] + a); sv += e * (sal[r * 2 + 1] + b); sw += e;
      }
      sal[q * 2] = su / sw; sal[q * 2 + 1] = sv / sw;
    }
  }
  return sal;
}
/** Triángulos (con UV) bien desplegados: se descartan los del lado opuesto, donde el mapa se corta. */
export function triangulosValidos(c: Cuerpo, d: Float32Array): Uint16Array {
  const s: number[] = [];
  for (let t = 0; t < c.triForma.length; t += 3) {
    let ok = true;
    for (let k = 0; k < 3 && ok; k++) {
      const a = c.triForma[t + k], b = c.triForma[t + ((k + 1) % 3)], l = Math.hypot(c.pos[a * 3] - c.pos[b * 3], c.pos[a * 3 + 1] - c.pos[b * 3 + 1], c.pos[a * 3 + 2] - c.pos[b * 3 + 2]);
      ok = Math.hypot(d[a * 2] - d[b * 2], d[a * 2 + 1] - d[b * 2 + 1]) < l * 2.5 + 1e-4;
    }
    if (ok) s.push(c.tri[t], c.tri[t + 1], c.tri[t + 2]);
  }
  return new Uint16Array(s);
}
