import { NB } from '../cuerpo/cuerpo.ts';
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
  const r = extender(c, ancla, radio, cantidad), s = new Float32Array(cantidad * 2).fill(NaN); for (let i = 0; i < r.n; i++) { const v = r.toca[i]; s[v * 2] = r.sal[v * 2]; s[v * 2 + 1] = r.sal[v * 2 + 1]; } return s;
}
/** Memoria de trabajo compartida: con cien tatuajes, pedirla de nuevo en cada uno costaba más que la cuenta. */
let mesa = { sal: new Float32Array(0), dist: new Float32Array(0), fijo: new Uint8Array(0), toca: new Int32Array(0), n: 0 };
/** El resultado vale hasta la próxima llamada: `toca` lista los `n` vértices alcanzados y `sal` guarda sus coordenadas. */
function extender(c: Superficie, ancla: Ancla, radio: number, cantidad: number): typeof mesa {
  if (mesa.dist.length < cantidad) mesa = { sal: new Float32Array(cantidad * 2), dist: new Float32Array(cantidad).fill(1e9), fijo: new Uint8Array(cantidad), toca: new Int32Array(cantidad), n: 0 };
  const { sal, dist, fijo, toca } = mesa; for (let i = 0; i < mesa.n; i++) { dist[toca[i]] = 1e9; fijo[toca[i]] = 0; } let n = 0;
  const t = c.triForma, v = [t[ancla.tri * 3], t[ancla.tri * 3 + 1], t[ancla.tri * 3 + 2]], w = [1 - ancla.a - ancla.b, ancla.a, ancla.b], P = c.pos, N = c.normal, { ini, lista } = c.vec;
  let ox = 0, oy = 0, oz = 0, nx = 0, ny = 0, nz = 0; for (let j = 0; j < 3; j++) { const k = v[j] * 3; ox += w[j] * P[k]; oy += w[j] * P[k + 1]; oz += w[j] * P[k + 2]; nx += w[j] * N[k]; ny += w[j] * N[k + 1]; nz += w[j] * N[k + 2]; }
  const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
  // Ejes del plano: "arriba" es la vertical del cuerpo proyectada (o el frente, en zonas horizontales)
  const alto = Math.abs(ny) > 0.9, pn = alto ? nz : ny; let yx = -pn * nx, yy = (alto ? 0 : 1) - pn * ny, yz = (alto ? 1 : 0) - pn * nz; const le = Math.hypot(yx, yy, yz); yx /= le; yy /= le; yz /= le;
  const xx = yy * nz - yz * ny, xy = yz * nx - yx * nz, xz = yx * ny - yy * nx; let pu = 0, pv = 0;
  /** Gira el paso desde la normal local hasta la del ancla y conserva su largo. */
  const aplicar = (dx: number, dy: number, dz: number, ax: number, ay: number, az: number): void => {
    const cx = ay * nz - az * ny, cy = az * nx - ax * nz, cz = ax * ny - ay * nx, co = ax * nx + ay * ny + az * nz, k = (cx * dx + cy * dy + cz * dz) / (1 + Math.max(co, -0.95));
    const x = dx * co + cy * dz - cz * dy + cx * k, y = dy * co + cz * dx - cx * dz + cy * k, z = dz * co + cx * dy - cy * dx + cz * k, u = x * xx + y * xy + z * xz, q = x * yx + y * yy + z * yz, r = Math.sqrt((dx * dx + dy * dy + dz * dz) / (u * u + q * q || 1)); pu = u * r; pv = q * r;
  };
  // Montículo por distancia, con entradas viejas que se saltean
  const cola: number[] = [], peso: number[] = [];
  const meter = (i: number, d: number) => { let k = cola.length; cola.push(i); peso.push(d); while (k) { const p = (k - 1) >> 1; if (peso[p] <= d) break; cola[k] = cola[p]; peso[k] = peso[p]; k = p; } cola[k] = i; peso[k] = d; };
  const sacar = (): number => { const r = cola[0], i = cola.pop()!, d = peso.pop()!, m = cola.length; let k = 0; if (m) { for (;;) { let h = 2 * k + 1; if (h >= m) break; if (h + 1 < m && peso[h + 1] < peso[h]) h++; if (peso[h] >= d) break; cola[k] = cola[h]; peso[k] = peso[h]; k = h; } cola[k] = i; peso[k] = d; } return r; };
  for (const i of v) { const dx = P[i * 3] - ox, dy = P[i * 3 + 1] - oy, dz = P[i * 3 + 2] - oz; aplicar(dx, dy, dz, nx, ny, nz); sal[i * 2] = pu; sal[i * 2 + 1] = pv; if (dist[i] > 1e8) toca[n++] = i; dist[i] = Math.hypot(dx, dy, dz); meter(i, dist[i]); }
  while (cola.length) {
    const i = sacar(); if (fijo[i]) continue; fijo[i] = 1; if (dist[i] > radio) continue;
    for (let j = ini[i]; j < ini[i + 1]; j++) {
      const q = lista[j]; if (fijo[q] || q === v[0] || q === v[1] || q === v[2]) continue; const qx = P[q * 3], qy = P[q * 3 + 1], qz = P[q * 3 + 2], d = dist[i] + Math.hypot(qx - P[i * 3], qy - P[i * 3 + 1], qz - P[i * 3 + 2]);
      if (d < dist[q]) { if (dist[q] > 1e8) toca[n++] = q; dist[q] = d; meter(q, d); }
      // Promedio de todos los vecinos ya resueltos
      let su = 0, sv = 0, sw = 0; for (let h = ini[q]; h < ini[q + 1]; h++) { const r = lista[h]; if (!fijo[r]) continue; const dx = qx - P[r * 3], dy = qy - P[r * 3 + 1], dz = qz - P[r * 3 + 2], e = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6); aplicar(dx, dy, dz, N[r * 3], N[r * 3 + 1], N[r * 3 + 2]); su += e * (sal[r * 2] + pu); sv += e * (sal[r * 2 + 1] + pv); sw += e; }
      sal[q * 2] = su / sw; sal[q * 2 + 1] = sv / sw;
    }
  }
  mesa.n = n; return mesa;
}
/** Pedazo de piel que ocupa un tatuaje: por esquina de triángulo, dónde cae en la textura y en el dibujo (en metros). */
export interface Parche { radio: number; tri: Uint32Array; uv: Float32Array; plano: Float32Array }
const porVertice = new WeakMap<Uint16Array, { ini: Uint32Array; lista: Uint32Array; visto: Uint8Array }>();
function triangulosDe(T: Uint16Array): { ini: Uint32Array; lista: Uint32Array; visto: Uint8Array } {
  let x = porVertice.get(T); if (x) return x; let m = 0; for (const v of T) m = Math.max(m, v); const ini = new Uint32Array(m + 2), lista = new Uint32Array(T.length); for (const v of T) ini[v + 1]++; for (let i = 0; i <= m; i++) ini[i + 1] += ini[i]; const k = ini.slice(); for (let i = 0; i < T.length; i++) lista[k[T[i]]++] = (i / 3) | 0; x = { ini, lista, visto: new Uint8Array(T.length / 3) }; porVertice.set(T, x); return x;
}
/** Triángulos bien desplegados alrededor del ancla. Se descartan los del lado opuesto, donde el mapa se corta. */
export function parche(c: Superficie & { uv: Float32Array; tri: Uint16Array }, ancla: Ancla, radio: number, cantidad = NB): Parche {
  const { sal, dist, toca, n } = extender(c, ancla, radio, cantidad), T = c.triForma, P = c.pos, { ini, lista, visto } = triangulosDe(T), s: number[] = [], vistos: number[] = [];
  const largo = (a: number, b: number) => { const l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); return Math.hypot(sal[a * 2] - sal[b * 2], sal[a * 2 + 1] - sal[b * 2 + 1]) < l * 2.5 + 1e-4; };
  for (let i = 0; i < n; i++) for (let j = ini[toca[i]]; j < ini[toca[i] + 1]; j++) { const t = lista[j]; if (visto[t]) continue; visto[t] = 1; vistos.push(t); const a = T[t * 3], b = T[t * 3 + 1], d = T[t * 3 + 2]; if (dist[a] < 1e8 && dist[b] < 1e8 && dist[d] < 1e8 && largo(a, b) && largo(b, d) && largo(d, a)) s.push(t); }
  for (const t of vistos) visto[t] = 0; const uv = new Float32Array(s.length * 6), plano = new Float32Array(s.length * 6);
  for (let i = 0; i < s.length; i++) for (let k = 0; k < 3; k++) { const o = (i * 3 + k) * 2, e = s[i] * 3 + k, u = c.tri[e], v = T[e]; uv[o] = c.uv[u * 2]; uv[o + 1] = c.uv[u * 2 + 1]; plano[o] = sal[v * 2]; plano[o + 1] = sal[v * 2 + 1]; }
  return { radio, tri: Uint32Array.from(s), uv, plano };
}
