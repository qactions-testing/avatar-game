import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import { Grilla } from '../cuerpo/grilla.ts';
import { suavizar } from '../nucleo/malla.ts';
import type { Prenda } from '../prendas/prenda.ts';
import { enBrazo, type Esqueleto } from './esqueleto.ts';

/** Cuatro huesos por punto y su peso, de 0 a 255. */
export interface Atadura { i: Uint8Array; w: Uint8Array }
const nueva = (n: number): Atadura => ({ i: new Uint8Array(n * 4), w: new Uint8Array(n * 4) });
const copiar = (de: { huesoI: Uint8Array; huesoW: Uint8Array }, v: number, a: Atadura, o: number) => { for (let k = 0; k < 4; k++) { a.i[o * 4 + k] = de.huesoI[v * 4 + k]; a.w[o * 4 + k] = de.huesoW[v * 4 + k]; } };
/** Se queda con los cuatro huesos que más pesan. */
function elegir(d: Float32Array, a: Atadura, o: number): void {
  let t = 0; for (let k = 0; k < 4; k++) { let m = 0, x = 0; for (let h = 0; h < d.length; h++) if (d[h] > x) { x = d[h]; m = h; } a.i[o * 4 + k] = m; a.w[o * 4 + k] = 0; if (x > 0) { t += PES[k] = x; d[m] = 0; } else PES[k] = 0; }
  let s = 0; for (let k = 1; k < 4; k++) s += a.w[o * 4 + k] = Math.round((PES[k] / t) * 255); a.w[o * 4] = 255 - s;
}
const PES = [0, 0, 0, 0];
export const deCuerpo = (c: Cuerpo): Atadura => { const a = nueva(c.mapa.length); for (let v = 0; v < c.mapa.length; v++) copiar(c, c.mapa[v], a, v); return a; };
/** Cada punto de la prenda sigue a los puntos de piel sobre los que se hizo. Si se la corrió de lugar, a los que tiene cerca ahora. */
export function dePrenda(p: Prenda, c: Cuerpo, e: Esqueleto, corrida: boolean, falda: boolean): Atadura {
  const n = p.cantidad, H = e.n, a = nueva(n), D = new Float32Array(n * H), { ref, peso } = p.apoyos(); const sumar = (o: number, v: number, f: number) => { for (let k = 0; k < 4; k++) D[o * H + c.huesoI[v * 4 + k]] += (f * c.huesoW[v * 4 + k]) / 255; };
  for (let i = 0; i < n; i++) { const b = corrida ? c.grilla.cercano(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], 0.2) : -1; if (b >= 0) sumar(i, b, 1); else for (let k = 0; k < 3; k++) sumar(i, ref[i * 3 + k], Math.max(0, peso[i * 3 + k])); }
  // Una pollera es una sola tela: lo que pasa de una pierna a la otra se reparte, así no se parte al medio
  if (falda) {
    const piernas = [...e.id.entries()].filter(([k]) => /^(muslo|pierna|pie|puntera)/.test(k)).map(([, v]) => v), m = piernas.length + 1, x = new Float32Array(n * m), t = new Float32Array(n * m), y0 = e.j[e.id.get('muslo1.l')!][1], raiz = e.id.get('raiz')!, ancho = Math.abs(e.j[e.id.get('muslo1.l')!][0]);
    for (let i = 0; i < n; i++) { piernas.forEach((h, k) => { x[i * m + k] = D[i * H + h]; }); x[i * m + m - 1] = D[i * H + raiz]; }
    for (let k = 0; k < 24; k++) suavizar(x, m, p.vec, t, 0.6);
    for (let i = 0; i < n; i++) {
      const y = p.pos[i * 3 + 1]; if (y > y0 + 0.04) continue; let antes = 0, s = 0; for (let k = 0; k < m; k++) s += x[i * m + k]; for (const h of piernas) antes += D[i * H + h]; antes += D[i * H + raiz]; if (s < 1e-4) continue;
      // Cuánto le toca a cada lado, según qué tan al costado está
      const q = Math.max(0, Math.min(1, p.pos[i * 3] / ancho / 2 + 0.5)), izq = q * q * (3 - 2 * q); let si = 0, sd = 0; piernas.forEach((_, k) => { if (k < piernas.length / 2) si += x[i * m + k]; else sd += x[i * m + k]; }); const j = si + sd;
      piernas.forEach((h, k) => { const es = k < piernas.length / 2, propio = es ? si : sd; D[i * H + h] = (antes / s) * (propio > 1e-4 ? (x[i * m + k] / propio) * j * (es ? izq : 1 - izq) : 0); }); D[i * H + raiz] = (antes / s) * x[i * m + m - 1];
    }
  }
  // La tela reparte el doblez más que la piel: menos pliegues duros en la axila y el codo
  if (falda && !corrida) { const t = new Float32Array(n * H); for (let k = 0; k < 5; k++) suavizar(D, H, p.vec, t, 0.5); }
  for (let i = 0; i < n; i++) elegir(D.subarray(i * H, i * H + H), a, i); return a;
}
/** Para cada punto de la prenda de adentro, el de la de afuera que lo tapa, o -1. */
export function bajoDe(p: Prenda, q: Prenda, c: Cuerpo, radio = 0.07): Int32Array {
  const r = new Int32Array(p.cantidad).fill(-1), brazo = (x: Prenda, i: number) => x.cerca[i] >= 0 && enBrazo(c, x.cerca[i]); for (const b of [false, true]) { const l: number[] = []; for (let i = 0; i < q.cantidad; i++) if (brazo(q, i) === b) l.push(i); if (!l.length) continue; const P = new Float32Array(l.length * 3); l.forEach((i, n) => { for (let k = 0; k < 3; k++) P[n * 3 + k] = q.vista[i * 3 + k]; }); const g = new Grilla(0.03); g.armar(P, l.length); for (let i = 0; i < p.cantidad; i++) if (brazo(p, i) === b) { const n = g.cercano(p.vista[i * 3], p.vista[i * 3 + 1], p.vista[i * 3 + 2], radio); if (n >= 0) r[i] = l[n]; } } return r;
}
/** Lo de adentro se dobla igual que lo que lo tapa: así no se cruzan. */
export function heredar(a: Atadura, de: Atadura, m: Int32Array): void { m.forEach((v, i) => { if (v >= 0) for (let k = 0; k < 4; k++) { a.i[i * 4 + k] = de.i[v * 4 + k]; a.w[i * 4 + k] = de.w[v * 4 + k]; } }); }
/** El pelo sale de la cabeza y, a medida que baja, descansa sobre el torso. */
export function dePelo(pos: Float32Array, n: number, e: Esqueleto): Atadura {
  const a = nueva(n), I = (k: string) => e.id.get(k)!, cab = I('cabeza'), cue = I('cuello'), tor = I('torax'), col = I('columna2'), y0 = e.j[cab][1] - 0.02, y1 = e.j[cue][1] - 0.05, y2 = e.j[col][1] + 0.12, d = new Float32Array(e.n);
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], h = Math.max(0, Math.min(1, (y - y1) / (y0 - y1))), s = h * h * (3 - 2 * h), b = Math.max(0, Math.min(1, (y2 - y) / 0.2)); d[cab] = s; d[tor] = (1 - s) * (1 - b); d[col] = (1 - s) * b; elegir(d, a, i); d.fill(0); } return a;
}
/** Joyas: las chicas van enteras con la piel que tienen al lado; las que dan una vuelta siguen punto por punto. */
export function dePieza(pos: Float32Array, n: number, c: Cuerpo, a: Atadura, desde: number, modo: string, e: Esqueleto): void {
  const fijo = e.id.get(modo); if (fijo !== undefined) { for (let i = desde; i < desde + n; i++) { a.i[i * 4] = fijo; a.w[i * 4] = 255; } return; }
  const cerca = (x: number, y: number, z: number) => Math.max(0, c.grilla.cercano(x, y, z, 0.4)), mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < n * 3; i++) { mn[i % 3] = Math.min(mn[i % 3], pos[i]); mx[i % 3] = Math.max(mx[i % 3], pos[i]); }
  if (modo === 'rigida') { let v = 0, d = 9; for (let i = 0; i < n; i += 1 + (n >> 6)) { const x = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], b = cerca(x[0], x[1], x[2]), q = Math.hypot(...x.map((k, j) => k - c.pos[b * 3 + j])); if (q < d) { d = q; v = b; } } for (let i = 0; i < n; i++) copiar(c, v, a, desde + i); return; }
  if (modo === 'sigue') { for (let i = 0; i < n; i++) copiar(c, cerca(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), a, desde + i); return; }
  // Un bolso cuelga del hombro: acompaña al torso y a la cadera, no al brazo ni a la pierna
  const d = new Float32Array(e.n), T = e.id.get('torax')!, C = e.id.get('columna1')!, R = e.id.get('raiz')!; for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], t = Math.max(0, Math.min(1, (y - e.j[C][1]) / (e.j[T][1] - e.j[C][1]))), r = Math.max(0, Math.min(1, (e.j[C][1] - y) / 0.1)); d[T] = t; d[R] = (1 - t) * r; d[C] = (1 - t) * (1 - r); elegir(d, a, desde + i); d.fill(0); }
}

/** El cuerpo ya posado, para que nada se le meta adentro. */
export class CuerpoPosado {
  readonly pos = new Float32Array(NB * 3); readonly normal = new Float32Array(NB * 3); private brazos = new Grilla(0.025); private resto = new Grilla(0.025); private idB: number[] = []; private idR: number[] = []; /** Lo más alto y lo más lejos del eje. */ tope = 0; ancho = 0;
  constructor(private c: Cuerpo, private m: Float32Array) { for (let v = 0; v < NB; v++) (enBrazo(c, v) ? this.idB : this.idR).push(v); }
  armar(): void {
    const c = this.c, x = [0, 0, 0]; this.tope = this.ancho = 0; for (let v = 0; v < NB; v++) { aplicar(this.m, c.huesoI, c.huesoW, v, c.pos, v, x, 1); for (let k = 0; k < 3; k++) this.pos[v * 3 + k] = x[k]; this.tope = Math.max(this.tope, x[1]); this.ancho = Math.max(this.ancho, Math.hypot(x[0], x[2])); aplicar(this.m, c.huesoI, c.huesoW, v, c.normal, v, x, 0); const l = Math.hypot(x[0], x[1], x[2]) || 1; for (let k = 0; k < 3; k++) this.normal[v * 3 + k] = x[k] / l; }
    for (const [g, l] of [[this.brazos, this.idB], [this.resto, this.idR]] as const) { const p = new Float32Array(l.length * 3); l.forEach((v, i) => { for (let k = 0; k < 3; k++) p[i * 3 + k] = this.pos[v * 3 + k]; }); g.armar(p, l.length); }
  }
  /** Ancho que se ve desde un giro, en grados. */
  anchoDe(giro: number): number { const s = Math.sin((giro * Math.PI) / 180), k = Math.cos((giro * Math.PI) / 180); let m = 0; for (let v = 0; v < NB; v++) m = Math.max(m, Math.abs(this.pos[v * 3] * k - this.pos[v * 3 + 2] * s)); return m * 2; }
  cerca(x: number, y: number, z: number, brazo: boolean, r = 0.07): number { const i = (brazo ? this.brazos : this.resto).cercano(x, y, z, r); return i < 0 ? -1 : (brazo ? this.idB : this.idR)[i]; }
}
/** Lleva un punto (h = 1) o una dirección (h = 0) a la pose. */
export function aplicar(m: Float32Array, I: Uint8Array, W: Uint8Array, a: number, p: ArrayLike<number>, v: number, s: number[], h: number): void {
  const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; s[0] = s[1] = s[2] = 0; for (let k = 0; k < 4; k++) { const f = W[a * 4 + k] / 255; if (!f) continue; const o = I[a * 4 + k] * 12; for (let i = 0; i < 3; i++) s[i] += f * (m[o + i * 4] * x + m[o + i * 4 + 1] * y + m[o + i * 4 + 2] * z + h * m[o + i * 4 + 3]); }
}
/** Corrimiento, en la postura base, que saca cada punto de adentro del cuerpo posado. Conserva la separación que la prenda ya tenía. */
export function despegar(pos: Float32Array, n: number, a: Atadura, m: Float32Array, c: Cuerpo, q: CuerpoPosado, o: { cerca?: ArrayLike<number>; prenda?: Prenda; minimo: number; alto?: Float32Array; /** Lo que va entero con este hueso no se toca. */ saltar?: number; vueltas?: number }): Float32Array {
  const X = new Float32Array(n * 3), D = new Float32Array(n * 3), t = new Float32Array(n * 3), s = [0, 0, 0], quiere = new Float32Array(n), br = new Uint8Array(n), no = new Uint8Array(n), vueltas = o.vueltas ?? 4;
  for (let i = 0; i < n; i++) {
    if (o.saltar !== undefined && a.i[i * 4] === o.saltar && a.w[i * 4] > 250) { no[i] = 1; continue; }
    aplicar(m, a.i, a.w, i, pos, i, s, 1); for (let k = 0; k < 3; k++) X[i * 3 + k] = s[k]; const b = o.cerca ? o.cerca[i] : -1; br[i] = b >= 0 && enBrazo(c, b) ? 1 : 0;
    // Lo que en la base ya iba pegado o apretado contra la piel sigue igual
    let r = o.minimo; if (b >= 0) { const d = (pos[i * 3] - c.pos[b * 3]) * c.normal[b * 3] + (pos[i * 3 + 1] - c.pos[b * 3 + 1]) * c.normal[b * 3 + 1] + (pos[i * 3 + 2] - c.pos[b * 3 + 2]) * c.normal[b * 3 + 2]; r = Math.max(-0.002, Math.min(0.014, d * 0.8)); } quiere[i] = r;
  }
  for (let v = 0; v < vueltas; v++) {
    for (let i = 0; i < n; i++) {
      if (no[i]) continue; const x = X[i * 3] + D[i * 3], y = X[i * 3 + 1] + D[i * 3 + 1], z = X[i * 3 + 2] + D[i * 3 + 2], b = q.cerca(x, y, z, !!br[i]); if (b < 0) continue; const N = q.normal, P = q.pos, d = (x - P[b * 3]) * N[b * 3] + (y - P[b * 3 + 1]) * N[b * 3 + 1] + (z - P[b * 3 + 2]) * N[b * 3 + 2], f = quiere[i] + (o.alto?.[b] ?? 0) - d; if (f <= 0 || f > 0.09) continue; for (let k = 0; k < 3; k++) D[i * 3 + k] += N[b * 3 + k] * f;
    }
    if (v < vueltas - 1 && o.prenda) { t.set(D); suavizar(D, 3, o.prenda.vec, t, 0.5); suavizar(D, 3, o.prenda.vec, t, 0.5); }
  }
  // De vuelta a la postura base: el dibujo aplica los huesos después
  for (let i = 0; i < n; i++) { const d = [D[i * 3], D[i * 3 + 1], D[i * 3 + 2]]; if (!d[0] && !d[1] && !d[2]) continue; const R = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const f = a.w[i * 4 + k] / 255, w = a.i[i * 4 + k] * 12; if (f) for (let e = 0; e < 9; e++) R[e] += f * m[w + (e / 3 | 0) * 4 + (e % 3)]; }
    // Los giros mezclados casi no se deforman: la traspuesta alcanza como inversa
    for (let k = 0; k < 3; k++) D[i * 3 + k] = R[k] * d[0] + R[3 + k] * d[1] + R[6 + k] * d[2]; }
  return D;
}
