import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
/** Superficie que aprieta el pelo: un sombrero, una vincha. */
export interface Tapa { pos: ArrayLike<number>; tri: ArrayLike<number> }
export const A = 96, B = 48, DA = (2 * Math.PI) / A, DB = Math.PI / B, ABRE = 1.1;
/** Para cada dirección desde el centro de la cabeza, el radio de lo primero (o lo último) que se encuentra. */
export function radar(t: Tapa, o: number[], bajo: number, mayor: boolean, r = new Float32Array(A * B).fill(mayor ? 0 : 9), hasta = t.tri.length): Float32Array {
  const P = t.pos; for (let e = 0; e < hasta; e += 3) {
    const a = t.tri[e] * 3, b = t.tri[e + 1] * 3, c = t.tri[e + 2] * 3; if (P[a + 1] < bajo && P[b + 1] < bajo && P[c + 1] < bajo) continue;
    const l = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2])), n = Math.min(24, Math.ceil(l / 0.0045));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, v = j / n, w = 1 - u - v, x = P[a] * w + P[b] * u + P[c] * v - o[0], y = P[a + 1] * w + P[b + 1] * u + P[c + 1] * v - o[1], z = P[a + 2] * w + P[b + 2] * u + P[c + 2] * v - o[2], d = Math.hypot(x, y, z), k = casilla(x, y, z, d); if (mayor ? d > r[k] : d < r[k]) r[k] = d; }
  }
  return r;
}
const giroDe = (x: number, z: number) => Math.floor((Math.atan2(x, z) / DA) + A * 1.5) % A, PISOS = 60, ALTO_PISO = 0.005;
/** Lo mismo que `radar`, por debajo del centro: radio de costado para cada piso de altura. */
function anillos(t: Tapa, o: number[], mayor: boolean, r: Float32Array): void {
  const P = t.pos; for (let e = 0; e < t.tri.length; e += 3) {
    const a = t.tri[e] * 3, b = t.tri[e + 1] * 3, c = t.tri[e + 2] * 3; if (P[a + 1] > o[1] && P[b + 1] > o[1] && P[c + 1] > o[1]) continue;
    const n = Math.min(24, Math.ceil(Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2])) / 0.004));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, v = j / n, w = 1 - u - v, y = o[1] - P[a + 1] * w - P[b + 1] * u - P[c + 1] * v; if (y < 0 || y >= PISOS * ALTO_PISO) continue; const x = P[a] * w + P[b] * u + P[c] * v - o[0], z = P[a + 2] * w + P[b + 2] * u + P[c + 2] * v - o[2], d = Math.hypot(x, z), k = Math.floor(y / ALTO_PISO) * A + giroDe(x, z); if (mayor ? d > r[k] : d < r[k]) r[k] = d; }
  }
}
export const casilla = (x: number, y: number, z: number, d: number) => Math.min(B - 1, Math.floor(Math.acos(Math.max(-1, Math.min(1, y / d))) / DB)) * A + (Math.floor((Math.atan2(x, z) / DA) + A * 1.5) % A);
let cabeza: Uint16Array | null = null;
/** Mete el pelo debajo de lo que se lleva en la cabeza. Pasado el borde vuelve a abrirse de a poco. `pos`: puntos del pelo, se cambian en el lugar. */
export function bajoSombrero(pos: Float32Array, cantidad: number, tapas: Tapa[], c: Cuerpo): void {
  if (!tapas.length) return; let tope = -9, z0 = 9, z1 = -9; for (let i = 0; i < NB; i++) if (c.base[i * 3 + 1] > 1.7) { tope = Math.max(tope, c.pos[i * 3 + 1]); z0 = Math.min(z0, c.pos[i * 3 + 2]); z1 = Math.max(z1, c.pos[i * 3 + 2]); }
  const o = [0, tope - 0.105, (z0 + z1) / 2], bajo = o[1] - 0.05, L = new Float32Array(A * B).fill(9); for (const t of tapas) radar(t, o, bajo, false, L);
  if (!cabeza) { const l: number[] = []; for (let e = 0; e < c.triForma.length; e += 3) if (c.base[c.triForma[e] * 3 + 1] > 1.6 && c.triForma[e] < NB) l.push(c.triForma[e], c.triForma[e + 1], c.triForma[e + 2]); cabeza = Uint16Array.from(l); }
  const S = radar({ pos: c.pos, tri: cabeza }, o, bajo, true);
  // El límite se contagia a las direcciones vecinas, cada vez más flojo: así no queda una zanja en el borde
  const D = Float32Array.from(L, (x) => (x < 9 ? 0 : 9));
  for (let v = 0; v < 2; v++) for (const s of [1, -1]) for (let q = 0; q < A * B; q++) { const k = s > 0 ? q : A * B - 1 - q, b = (k / A) | 0, a = k % A, m = Math.sin((b + 0.5) * DB); for (const [x, y] of [[-s, 0], [0, -s], [-s, -s], [s, -s]]) { const f = b + y; if (f < 0 || f >= B) continue; const g = L[f * A + ((a + x + A) % A)]; const l = Math.hypot(x * DA * m, y * DB); if (g < 9) L[k] = Math.min(L[k], g * (1 + ABRE * l)); D[k] = Math.min(D[k], D[f * A + ((a + x + A) % A)] + l); } }
  // Lejos del borde el pelo queda libre: el largo no se toca
  for (let k = 0; k < L.length; k++) L[k] *= 1 + (D[k] / 0.42) ** 3;
  // Debajo del centro se mide de costado y por altura: el pelo sale del borde y vuelve a abrirse sin subir ni hacer un escalón
  const H = new Float32Array(A * PISOS).fill(9), K = new Float32Array(A * PISOS); for (const t of tapas) anillos(t, o, false, H); anillos({ pos: c.pos, tri: cabeza }, o, true, K);
  const E = Float32Array.from(H, (x) => (x < 9 ? 0 : 9)); for (let a = 0; a < A; a++) { const k = (B / 2 - 1) * A + a; if (L[k] < H[a]) { H[a] = L[k]; E[a] = D[k]; } }
  for (let b = 0; b < PISOS; b++) { for (let v = 0; v < 2; v++) for (const s of [1, -1]) for (let q = 0; q < A; q++) { const a = s > 0 ? q : A - 1 - q, f = b * A + ((a - s + A) % A), k = b * A + a; H[k] = Math.min(H[k], H[f] * (1 + ABRE * DA)); E[k] = Math.min(E[k], E[f] + DA); } if (b) for (let a = 0; a < A; a++) { const k = b * A + a, f = k - A; H[k] = Math.min(H[k], H[f] + ALTO_PISO * 0.7); E[k] = Math.min(E[k], E[f] + ALTO_PISO / 0.1); } }
  for (let k = 0; k < H.length; k++) H[k] *= 1 + (E[k] / 1.1) ** 3;
  // Bien adentro, donde el sombrero apoya en la cabeza, el pelo no se ve nunca: se cierra en un punto. Aplastado quedaría de canto y asomaría en puntitos
  const V = Uint8Array.from(D, (x, k) => (x === 0 && S[k] && L[k] - S[k] < 0.035 ? 1 : 0)), W = V.slice(); for (let k = 0; k < V.length; k++) { const b = (k / A) | 0, a = k % A, an = Math.min(24, Math.ceil(2 / Math.sin((b + 0.5) * DB))); for (let y = -2; W[k] && y <= 2; y++) { const f = b + y; if (f >= B) W[k] = 0; else if (f >= 0) for (let x = -an; x <= an; x++) if (!V[f * A + ((a + x + A) % A)]) { W[k] = 0; break; } } }
  for (let i = 0; i < cantidad * 3; i += 3) { const x = pos[i] - o[0], y = pos[i + 1] - o[1], z = pos[i + 2] - o[2], d = Math.hypot(x, y, z); if (d < 1e-4) continue; if (y < 0) { const b = Math.floor(-y / ALTO_PISO); if (b >= PISOS) continue; const k = b * A + giroDe(x, z), h = Math.hypot(x, z), l = Math.min(Math.max(K[k] ? K[k] + 0.0008 : 0.05, H[k] - 0.0042), H[k] - (E[k] ? 0 : 0.003)); if (h > l) { pos[i] = o[0] + (x * l) / h; pos[i + 2] = o[2] + (z * l) / h; } continue; } const k = casilla(x, y, z, d); if (W[k]) { pos[i] = o[0]; pos[i + 1] = o[1]; pos[i + 2] = o[2]; continue; } const lim = Math.min(Math.max(S[k] ? S[k] + 0.0008 : 0.06, L[k] - 0.0042), L[k] - (D[k] ? 0 : 0.003)); if (d <= lim) continue; const e = lim / d; pos[i] = o[0] + x * e; pos[i + 1] = o[1] + y * e; pos[i + 2] = o[2] + z * e; }
}
