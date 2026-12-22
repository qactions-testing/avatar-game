import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Capas } from '../prendas/prenda.ts';

export const SECTORES = ['flequillo', 'izquierda', 'derecha'] as const;
export type Sector = (typeof SECTORES)[number];
/** Largo en metros; volumen y onda, de 0 a 1. */
export interface Mecha { largo: number; volumen: number; onda: number; color: string }
export type Peinado = Record<Sector, Mecha>;
interface Raiz { v: number; sector: number; alto: number; azar: number }
const SEG = 22, ANCHO = 3;

/** ¿El punto (en cuerpo base) es cuero cabelludo? Línea de nacimiento según el ángulo alrededor de la cabeza. */
export function cuero(c: Cuerpo, x: number, y: number, z: number): number {
  const [, oy, oz] = c.ojos, cy = oy + 0.012, cz = oz - 0.1, a = Math.abs(Math.atan2(x, z - cz)) * (180 / Math.PI);
  // Altura de la línea: frente, sien, por detrás de la oreja, nuca
  const L: [number, number][] = [[0, 0.07], [28, 0.066], [46, 0.045], [62, 0.022], [82, 0.02], [98, 0.012], [112, -0.03], [140, -0.075], [180, -0.085]];
  let h = L[L.length - 1][1]; for (let i = 1; i < L.length; i++) if (a <= L[i][0]) { const [a0, h0] = L[i - 1], [a1, h1] = L[i]; h = h0 + ((a - a0) / (a1 - a0)) * (h1 - h0); break; }
  return (y - cy - h) / 0.012;
}
const RAYA = 0.018;

/** Genera tiras de pelo desde guías sobre el cuero cabelludo, sector por sector. */
export class Pelo {
  readonly raices: Raiz[] = [];
  readonly pos: Float32Array; readonly normal: Float32Array; readonly uv: Float32Array; readonly sector: Float32Array; readonly tri: Uint32Array;
  /** Tapa del cráneo: cuánto se pinta de color de pelo cada vértice de piel. */
  readonly casco = new Float32Array(NB);
  constructor(c: Cuerpo) {
    const cand: number[] = [], [, oy, oz] = c.ojos, B = c.base;
    for (let i = 0; i < NB; i++) { if (!c.cabeza[i] || B[i * 3 + 1] < oy - 0.12) continue; const k = cuero(c, B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); this.casco[i] = Math.max(0, Math.min(1, k * 0.7 + 0.3)); if (k > 0.1) cand.push(i); }
    // Reparto parejo: se toma un punto solo si está lejos de los ya elegidos. Sin azar: el mismo pelo siempre
    const orden = cand.map((v) => ({ v, r: azar(v) })).sort((a, b) => a.r - b.r);
    for (const { v, r } of orden) {
      const x = B[v * 3], y = B[v * 3 + 1], z = B[v * 3 + 2];
      if (this.raices.some((q) => Math.hypot(B[q.v * 3] - x, B[q.v * 3 + 1] - y, B[q.v * 3 + 2] - z) < 0.0115)) continue;
      const frente = z > oz - 0.055 && y > oy + 0.07 && Math.abs(x) < 0.055;
      this.raices.push({ v, sector: frente ? 0 : x > RAYA ? 1 : 2, alto: Math.max(0, Math.min(1, (y - (oy - 0.08)) / 0.2)), azar: r });
    }
    this.raices.sort((a, b) => a.alto - b.alto);
    const n = this.raices.length, F = SEG + 1;
    this.pos = new Float32Array(n * F * ANCHO * 3); this.normal = new Float32Array(n * F * ANCHO * 3); this.uv = new Float32Array(n * F * ANCHO * 2); this.sector = new Float32Array(n * F * ANCHO);
    const tri: number[] = [];
    for (let r = 0; r < n; r++) for (let s = 0; s < F; s++) for (let a = 0; a < ANCHO; a++) {
      const i = (r * F + s) * ANCHO + a; const m = Math.floor(this.raices[r].azar * 4);
      this.uv[i * 2] = (m + (a / (ANCHO - 1)) * 0.96 + 0.02) / 4; this.uv[i * 2 + 1] = (s / SEG) * 0.8; this.sector[i] = this.raices[r].sector;
      if (s < SEG && a < ANCHO - 1) tri.push(i, i + 1, i + ANCHO, i + 1, i + ANCHO + 1, i + ANCHO);
    }
    this.tri = new Uint32Array(tri);
  }

  /** Altura y profundidad de la coronilla: marco que sigue el pelo. */
  private corona = -1;
  tope(c: Cuerpo): [number, number] { if (this.corona < 0) { this.corona = 0; for (let i = 0; i < NB; i++) if (c.base[i * 3 + 1] > c.base[this.corona * 3 + 1]) this.corona = i; } const t = this.corona; return [c.pos[t * 3 + 1], c.pos[t * 3 + 2]]; }
  generar(c: Cuerpo, capas: Capas, p: Peinado): void {
    const P = c.pos, N = c.normal, [, oyb, ozb] = c.ojos, B = c.base;
    // Marco de la cabeza actual: se mide con el vértice más alto
    let tope = 0; for (let i = 0; i < NB; i++) if (B[i * 3 + 1] > B[tope * 3 + 1]) tope = i;
    const subY = P[tope * 3 + 1] - B[tope * 3 + 1], subZ = P[tope * 3 + 2] - B[tope * 3 + 2], oy = oyb + subY, oz = ozb + subZ, cx = 0, cz = oz - 0.1;
    const G = new Float64Array((SEG + 1) * 3), M = new Float64Array((SEG + 1) * 3);
    this.raices.forEach((r, k) => {
      const m = p[SECTORES[r.sector]], i = r.v * 3, lado = r.sector === 0 ? (B[i] > RAYA ? 1 : -1) : r.sector === 1 ? 1 : -1;
      let x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2];
      const atras = Math.max(0, Math.min(1, (cz + 0.02 - z) / 0.08)), fle = r.sector === 0;
      // Dirección de peinado: de la raya hacia el costado; en la nuca, hacia abajo
      let dx = lado * (fle ? 0.95 : 1 - atras * 0.93), dy = fle ? -0.25 : -0.35 - atras * 0.7, dz = fle ? 0.25 : -0.42 + atras * 0.2;
      const largo = Math.max(0.012, m.largo * (fle ? 0.85 + r.azar * 0.3 : 0.86 + 0.14 * r.alto + (r.azar - 0.5) * 0.1)), ds = largo / SEG;
      const capa = 0.006 + r.alto * (0.006 + m.volumen * 0.022) + r.azar * 0.003;
      const fase = Math.floor(r.azar * 7) * 0.9 + lado, ancho0 = 0.0105 + r.azar * 0.004;
      for (let s = 0; s <= SEG; s++) {
        const t = s / SEG, rec = s * ds; G[s * 3] = x; G[s * 3 + 1] = y; G[s * 3 + 2] = z; M[s * 3] = nx; M[s * 3 + 1] = ny; M[s * 3 + 2] = nz;
        // Caída: al principio manda el peinado; después, el peso
        const g = Math.min(1, rec / 0.16) * 0.55 * Math.min(1, ds / 0.02) + 0.02; dy -= g;
        if (rec > 0.07) { dx *= 0.84; dz *= 0.84; }
        const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; x += dx * ds; y += dy * ds; z += dz * ds;
        const b = c.grilla.cercano(x, y, z, 0.07);
        if (b >= 0) {
          const j = b * 3, h = (x - P[j]) * N[j] + (y - P[j + 1]) * N[j + 1] + (z - P[j + 2]) * N[j + 2], min = Math.min(capa, 0.002 + rec * 0.35) + capas.alto[b];
          if (h < min) { const f = min - h; x += N[j] * f; y += N[j + 1] * f; z += N[j + 2] * f; const v = dx * N[j] + dy * N[j + 1] + dz * N[j + 2]; if (v < 0) { dx -= v * N[j]; dy -= v * N[j + 1]; dz -= v * N[j + 2]; }
            // Sobre el hombro el pelo cae hacia adelante o hacia atrás, no hacia afuera
            if (y < oy - 0.15) { dx *= 0.55; dz += (z > cz + 0.01 ? 0.35 : -0.35); } }
        }
        // La cara queda despejada, salvo para el flequillo
        if (!fle && z > cz + 0.02 && y < oy + 0.075 && y > oy - 0.16) { const lim = 0.071 - Math.max(0, oy - 0.03 - y) * 0.12 + capa * 0.5; if (x * lado < lim) x += (lado * lim - x) * 0.6; }
        if (fle && y < oy + 0.012 && Math.abs(x) < 0.06) x += lado * 0.006;
        if (y < 0.01) y = 0.01;
        const qx = x - cx, qz = z - (y > oy - 0.13 ? cz : cz + 0.02), q = Math.hypot(qx, qz) || 1, up = Math.max(0, Math.min(1, (y - oy - 0.02) / 0.09));
        nx = (qx / q) * (1 - up * 0.6); nz = (qz / q) * (1 - up * 0.6); ny = up; const ln = Math.hypot(nx, ny, nz); nx /= ln; ny /= ln; nz /= ln;
        void t;
      }
      for (let s = 0; s <= SEG; s++) {
        const a = Math.max(0, s - 1) * 3, b = Math.min(SEG, s + 1) * 3, j = s * 3, t = s / SEG, rec = s * ds;
        let tx = G[b] - G[a], ty = G[b + 1] - G[a + 1], tz = G[b + 2] - G[a + 2]; const lt = Math.hypot(tx, ty, tz) || 1; tx /= lt; ty /= lt; tz /= lt;
        let sx = ty * M[j + 2] - tz * M[j + 1], sy = tz * M[j] - tx * M[j + 2], sz = tx * M[j + 1] - ty * M[j]; const ls = Math.hypot(sx, sy, sz) || 1; sx /= ls; sy /= ls; sz /= ls;
        const am = m.onda * Math.min(1, rec / 0.14) * 0.016, o = Math.sin(rec * 38 + fase) * am, o2 = Math.cos(rec * 38 + fase) * am * 0.6, w = ancho0 * (0.75 + 0.6 * Math.min(1, t * 3)) * (1 - 0.45 * t * t);
        for (let e = 0; e < ANCHO; e++) {
          const u = e / (ANCHO - 1) * 2 - 1, q = ((k * (SEG + 1) + s) * ANCHO + e) * 3, cv = (1 - u * u) * w * 0.35;
          for (let h = 0; h < 3; h++) {
            const S = [sx, sy, sz][h], nn = M[j + h]; this.pos[q + h] = G[j + h] + S * (u * w + o) + nn * (cv + o2 + am * 0.6);
            this.normal[q + h] = nn + S * (u * 0.35 + Math.cos(rec * 38 + fase) * m.onda * 0.35);
          }
        }
      }
    });
  }
}
function azar(n: number): number { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
