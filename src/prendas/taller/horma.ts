import { NB, type Cuerpo } from '../../cuerpo/cuerpo.ts';
import { Maniqui } from '../../marcas/adaptar.ts';
import { Pano, suave, type P3 } from './pano.ts';

const S = 72, PASO = 0.01, ALTO = 1.5;
/** Puntos fijos del cuerpo base, en metros. */
export const CUELLO = 1.475, CINTURA = 1.155, CADERA = 0.93, TIRO = 0.822, RODILLA = 0.5, CODO = 0.27, MUNECA = 0.575;

/** El cuerpo base visto por un taller: contorno por altura, brazos y piernas medidos. */
export class Horma {
  readonly man: Maniqui; /** Contorno tirante del torso y las piernas juntas, por altura y dirección. */ private r: Float32Array; private z: Float32Array; private filas = Math.ceil(ALTO / PASO) + 1;
  readonly brazo: Float32Array; readonly s: Float32Array; readonly pierna: Float32Array; private A: Float64Array; private mano: number[][]; private pie: [number, number][];
  readonly c: Cuerpo;
  constructor(real: Cuerpo) {
    // Se corta sobre la misma piel lisa que después se ve
    const base = real.base.slice(); real.alisarBusto(base); const c: Cuerpo = (this.c = Object.create(real, { base: { value: base }, reposo: { value: base } }) as Cuerpo); this.man = new Maniqui(c); const A = (this.A = c.articulaciones(true)), B = c.base, W = c.pesos; this.mano = [c.mano0(0), c.mano0(1)]; this.pie = [c.tobillo(0), c.tobillo(1)]; this.brazo = new Float32Array(NB); this.s = new Float32Array(NB); this.pierna = new Float32Array(NB);
    for (let i = 0; i < NB; i++) { this.brazo[i] = (W[i * 6] + W[i * 6 + 1] + W[i * 6 + 2] + W[i * 6 + 3]) / 255; this.pierna[i] = (W[i * 6 + 4] + W[i * 6 + 5]) / 255; this.s[i] = this.largoBrazo([B[i * 3], B[i * 3 + 1], B[i * 3 + 2]]); }
    void A; const F = this.filas, T = c.triForma; this.r = new Float32Array(F * S); this.z = new Float32Array(F); const mn = new Float32Array(F).fill(9), mx = new Float32Array(F).fill(-9), pts: number[][] = Array.from({ length: F }, () => []);
    for (let t = 0; t < T.length; t += 3) { const v = [T[t], T[t + 1], T[t + 2]]; if (v.some((i) => this.brazo[i] > 0.35 || i >= NB)) continue; const y = v.map((i) => B[i * 3 + 1]); for (let f = Math.max(0, Math.ceil(Math.min(...y) / PASO)); f * PASO <= Math.max(...y) && f < F; f++) for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], ya = B[a * 3 + 1], yb = B[b * 3 + 1], h = f * PASO; if ((ya - h) * (yb - h) > 0 || ya === yb) continue; const u = (h - ya) / (yb - ya), x = B[a * 3] * (1 - u) + B[b * 3] * u, z = B[a * 3 + 2] * (1 - u) + B[b * 3 + 2] * u; if (h < 0.06 && z > 0.06) continue; pts[f].push(x, z); mn[f] = Math.min(mn[f], z); mx[f] = Math.max(mx[f], z); } }
    for (let f = 0; f < F; f++) this.z[f] = (mn[f] + mx[f]) / 2; for (let f = F - 1; f >= 0; f--) if (mn[f] > mx[f]) this.z[f] = this.z[f + 1] ?? 0.02; for (let n = 0; n < 6; n++) { const q = this.z.slice(); for (let f = 1; f < F - 1; f++) this.z[f] = (q[f - 1] + 2 * q[f] + q[f + 1]) / 4; }
    // Envolvente convexa: la tela no entra en los huecos
    for (let f = 0; f < F; f++) { const p = pts[f], z0 = this.z[f]; for (let s = 0; s < S; s++) { let m = 0; const a = (s / S) * 2 * Math.PI, ux = Math.sin(a), uz = Math.cos(a); for (let k = 0; k < p.length; k += 2) m = Math.max(m, p[k] * ux + (p[k + 1] - z0) * uz); this.r[f * S + s] = m; } // función de apoyo
      const h = this.r.slice(f * S, f * S + S); for (let s = 0; s < S; s++) { let m = 9; for (let k = -17; k <= 17; k++) { const c1 = Math.cos((k / S) * 2 * Math.PI); if (c1 > 0.05) m = Math.min(m, h[(s + k + S) % S] / c1); } this.r[f * S + s] = m; } }
  }
  /** Centro del cuerpo a esa altura. */
  centro(y: number): number { const f = Math.max(0, Math.min(this.filas - 1.001, y / PASO)), a = Math.floor(f); return this.z[a] * (1 - f + a) + this.z[a + 1] * (f - a); }
  /** Radio del contorno a esa altura y en esa dirección (0 adelante, π/2 izquierda). */
  radio(y: number, ang: number): number { const f = Math.max(0, Math.min(this.filas - 1.001, y / PASO)), a = Math.floor(f), g = (((ang / (2 * Math.PI)) % 1) + 1) * S, s = Math.floor(g), u = f - a, w = g - s, r = (i: number, j: number) => this.r[i * S + (j % S)]; return (1 - u) * ((1 - w) * r(a, s) + w * r(a, s + 1)) + u * ((1 - w) * r(a + 1, s) + w * r(a + 1, s + 1)); }
  /** Metros recorridos desde el hombro, por el codo, hasta el punto. */
  largoBrazo(q: P3): number {
    const { A } = this, l = q[0] >= 0 ? 0 : 1, H = [0, 1, 2].map((k) => A[l * 3 + k]), C = [0, 1, 2].map((k) => A[6 + l * 3 + k]), M = this.mano[l], e = C.map((v, k) => v - H[k]), g = M.map((v, k) => v - C[k]), a = Math.hypot(...e), b = Math.hypot(...g), t2 = g.reduce((v, d, k) => v + (d / b) * (q[k] - C[k]), 0); return t2 > 0 ? a + t2 : Math.min(a, e.reduce((v, d, k) => v + (d / a) * (q[k] - H[k]), 0));
  }
  /** Punto del eje del brazo a `s` metros del hombro, y su dirección. */
  ejeBrazo(l: number, s: number): { o: P3; d: P3 } { const { A } = this, H = [0, 1, 2].map((k) => A[l * 3 + k]), C = [0, 1, 2].map((k) => A[6 + l * 3 + k]), M = this.mano[l], a = Math.hypot(...C.map((v, k) => v - H[k])), b = Math.hypot(...M.map((v, k) => v - C[k])); const [P, d, t] = s < a ? [H, C.map((v, k) => (v - H[k]) / a), s] : [C, M.map((v, k) => (v - C[k]) / b), s - a]; return { o: P.map((v, k) => v + d[k] * t) as P3, d: d as P3 }; }
  /** Centro de la pierna a esa altura. */
  ejePierna(l: number, y: number): [number, number] { const x = this.A[12 + l * 3], z = this.A[14 + l * 3], [px, pz] = this.pie[l], t = Math.max(0, Math.min(1, (this.A[13] - y) / (this.A[13] - 0.08))); return [x + (px - x) * t, z + (pz - z) * t]; }
  /** Copia de la piel, con sus medidas, entre dos alturas. */
  piel(y0: number, y1: number, brazos: number): Pano {
    const o = new Pano(), B = this.c.base, T = this.c.triForma, sirve = (i: number) => i < NB && (this.brazo[i] > 0.4 ? this.s[i] < brazos + 0.05 && this.s[i] < MUNECA + 0.05 : B[i * 3 + 1] > y0 - 0.06 && B[i * 3 + 1] < y1 + 0.05);
    for (let i = 0; i < NB; i++) o.nuevo([B[i * 3], B[i * 3 + 1], B[i * 3 + 2]], this.brazo[i], this.s[i]); for (let t = 0; t < T.length; t += 3) if (sirve(T[t]) && sirve(T[t + 1]) && sirve(T[t + 2])) o.tri.push(T[t], T[t + 1], T[t + 2]); return o.limpiar();
  }
  /** Lado lejos del torso: los puntos de la manga no cuentan como costado. */
  static enTorso(b: number): number { return 1 - suave(0.25, 0.55, b); }
}
