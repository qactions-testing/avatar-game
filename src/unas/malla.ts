import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import lecho from './lecho.json' with { type: 'json' };
import { anchoEn, esPie, formaUna, UNAS_N, type Una } from './unas.ts';

export const COLUMNAS = 11, FILAS = 26, POR_UNA = COLUMNAS * FILAS;
/** Caras de una uña; las demás son iguales, corridas. */
export const CARAS = (() => { const t: number[] = []; for (let f = 0; f < FILAS - 1; f++) for (let k = 0; k < COLUMNAS - 1; k++) { const a = f * COLUMNAS + k; t.push(a, a + 1, a + COLUMNAS + 1, a, a + COLUMNAS + 1, a + COLUMNAS); } return t; })();
export interface Medidas { /** Metros. */ ancho: number; lecho: number; total: number }
const L = lecho as number[][][];
/** Vértices de la piel en los que se apoya una uña. */
export const apoyos = (n: number): number[] => L[n].map((q) => q[0]);
type V = [number, number, number];
const mas = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], resta = (a: V, b: V): V => mas(a, b, -1), largo = (a: V) => Math.hypot(a[0], a[1], a[2]), uno = (a: V): V => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cruz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/**
 * Escribe una uña a partir del vértice `n * POR_UNA`: placa apoyada en el lecho del dedo y, desde la punta, el largo libre con la forma elegida.
 * Se rehace con cada cuerpo, así acompaña manos y pies de cualquier tamaño.
 */
export function moldear(c: Cuerpo, n: number, u: Una, pos: Float32Array, normal: Float32Array, uv: Float32Array, canon: Float32Array): Medidas {
  const G = L[n].map((q): V => { const [i, j, k] = [q[0] * 3, q[1] * 3, q[2] * 3], z = 1 - q[3] - q[4], P = c.pos; return [0, 1, 2].map((e) => P[i + e] * q[3] + P[j + e] * q[4] + P[k + e] * z) as V; });
  // La yema se angosta en la punta, la uña no: ahí conserva casi todo su ancho en vez de quedar con cuello
  const fila = resta(G[8], G[6]), falta = largo(resta(G[5], G[3])) * 0.95 - largo(fila); if (falta > 0) { const s = uno(fila); G[6] = mas(G[6], s, -falta / 2); G[8] = mas(G[8], s, falta / 2); }
  const f = formaUna(u.forma), l1 = largo(resta(G[4], G[1])), l2 = largo(resta(G[7], G[4])), lc = l1 + l2, medio = Math.max(0.15, Math.min(0.85, l1 / lc)), ancho = largo(resta(G[5], G[3]));
  const libre = ancho * (esPie(n) ? 0.05 + 0.35 * u.largo : 0.07 + 2.3 * u.largo ** 1.35 + (u.largo > 0.02 ? (f.minimo ?? 0) * 0.12 : 0)), total = lc + libre;
  // Superficie del lecho: parábola por las tres columnas y por las tres filas
  const L3 = (t: number, m: number, k: number) => (k === 0 ? ((t - m) * (t - 1)) / m : k === 1 ? (t * (t - 1)) / (m * (m - 1)) : (t * (t - m)) / (1 - m));
  const punto = (x: number, t: number): V => { let r: V = [0, 0, 0]; const a = [(x * (x - 1)) / 2, 1 - x * x, (x * (x + 1)) / 2]; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r = mas(r, G[j * 3 + k], a[k] * L3(t, medio, j)); return r; };
  const T = uno(resta(punto(0, 1), punto(0, 0.6))), S = uno(resta(punto(1, 1), punto(-1, 1))), N = uno(cruz(S, T)), o = n * POR_UNA, P = (i: number): V => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let j = 0; j < FILAS; j++) for (let k = 0; k < COLUMNAS; k++) {
    // Las filas se juntan en la raíz y en la punta, donde el contorno dobla
    const q = j / (FILAS - 1), s = q < 0.5 ? 0.5 - 0.5 * Math.cos(q * Math.PI) * (0.6 + 0.4 * Math.abs(Math.cos(q * Math.PI))) : 0.5 + 0.5 * Math.sin((q - 0.5) * Math.PI) ** 0.85, x = (k / (COLUMNAS - 1)) * 2 - 1;
    const raiz = Math.min(1, (s * total) / (ancho * 0.36)), cut = 0.4 + 0.6 * Math.sqrt(1 - (1 - raiz) ** 2), w = Math.min(anchoEn(f, s * total, lc, total), cut) * x; let d = s * total; if (f.sesgo && d > lc * 0.8) d += (d - lc * 0.8) / (total - lc * 0.8) * f.sesgo * ancho * 0.5 * (x - 1) * Math.min(1, libre / ancho);
    const t = Math.min(1, d / lc), sale = Math.max(0, d - lc); let p = punto(w, t); if (sale > 0) p = mas(mas(p, T, sale), N, -(sale * sale) / (ancho * 11));
    const orilla = Math.abs(w), alto = 0.00042 * (1 - orilla ** 4 * (sale > 0 ? 0.2 : 1.1)) * (0.35 + 0.65 * raiz) + (f.filo ?? 0) * 0.0011 * Math.max(0, 1 - orilla * 2.2) * Math.min(1, d / lc); p = mas(p, N, alto);
    const i = o + j * COLUMNAS + k; pos.set(p, i * 3); uv[i * 2] = (w + 1) / 2; uv[i * 2 + 1] = d / total; canon[i * 3] = w * ancho * 0.5; canon[i * 3 + 1] = d; canon[i * 3 + 2] = n;
  }
  for (let j = 0; j < FILAS; j++) for (let k = 0; k < COLUMNAS; k++) { const i = (a: number, b: number) => o + a * COLUMNAS + b, a = resta(P(i(j, Math.min(COLUMNAS - 1, k + 1))), P(i(j, Math.max(0, k - 1)))), b = resta(P(i(Math.min(FILAS - 1, j + 1), k)), P(i(Math.max(0, j - 1), k))); let m = cruz(a, b); m = largo(m) > 1e-13 ? uno(m) : N; normal.set(uno(mas(m, N, 0.15)), i(j, k) * 3); }
  return { ancho, lecho: lc, total };
}
export const UNAS_VERTICES = UNAS_N * POR_UNA;
