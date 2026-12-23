import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import { NB } from '../cuerpo/cuerpo.ts';
import type { HuesoIndice } from '../nucleo/binario.ts';
import type { BrazoPose, Dedos, PiernaPose, Pose } from './poses.ts';

/* La pose es una deformación final: el juego calcula todo parado derecho y recién al dibujar se mueven los huesos.
   Cada hueso guarda un giro respecto de su padre; en la postura base todos valen cero. */
export type V3 = [number, number, number]; export type Q4 = [number, number, number, number];
const RAD = Math.PI / 180;
export const resta = (a: ArrayLike<number>, b: ArrayLike<number>): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const suma = (a: ArrayLike<number>, b: ArrayLike<number>, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const por = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: ArrayLike<number>, b: ArrayLike<number>): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const largo = (a: ArrayLike<number>) => Math.hypot(a[0], a[1], a[2]);
const uno = (a: ArrayLike<number>): V3 => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const sin = (a: V3, n: V3): V3 => suma(a, n, -por(a, n));
export const eje = (e: ArrayLike<number>, grados: number): Q4 => { const u = uno(e), s = Math.sin((grados * RAD) / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos((grados * RAD) / 2)]; };
export const mult = (a: Q4, b: Q4): Q4 => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const inverso = (a: Q4): Q4 => [-a[0], -a[1], -a[2], a[3]];
export const llevar = (q: Q4, v: ArrayLike<number>): V3 => { const t = cruz(q, v).map((x) => 2 * x) as V3, c = cruz(q, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; };
const NADA: Q4 = [0, 0, 0, 1];
export function entre(a: Q4, b: Q4, t: number): Q4 { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s; const w = Math.acos(Math.min(1, d)), k = Math.sin(w), x = k < 1e-4 ? 1 - t : Math.sin((1 - t) * w) / k, y = (k < 1e-4 ? t : Math.sin(t * w) / k) * s, r = a.map((v, i) => v * x + b[i] * y), l = Math.hypot(...r); return r.map((v) => v / l) as Q4; }
/** Giros en x (hacia adelante), y (hacia su izquierda) y z (se inclina hacia su derecha), en grados. */
const euler = (g: readonly number[] | undefined, k = 1): Q4 => (g ? mult(mult(eje([0, 1, 0], g[1] * k), eje([1, 0, 0], g[0] * k)), eje([0, 0, 1], g[2] * k)) : NADA);
/** Giro que lleva el par (dirección, bisagra) de reposo al pedido. Las dos direcciones son perpendiculares. */
function marco(a: V3, h: V3, a0: V3, h0: V3): Q4 {
  a = uno(a); a0 = uno(a0); h = uno(sin(h, a)); h0 = uno(sin(h0, a0)); const c = cruz(a, h), c0 = cruz(a0, h0), m = (i: number, j: number) => a[i] * a0[j] + h[i] * h0[j] + c[i] * c0[j], t = m(0, 0) + m(1, 1) + m(2, 2);
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; }
  const i = m(0, 0) > m(1, 1) ? (m(0, 0) > m(2, 2) ? 0 : 2) : m(1, 1) > m(2, 2) ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m(i, i) - m(j, j) - m(k, k)) * 2, q: Q4 = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (m(j, i) + m(i, j)) / s; q[k] = (m(k, i) + m(i, k)) / s; q[3] = (m(k, j) - m(j, k)) / s; return q;
}
/** Giro más corto entre dos direcciones. */
function corto(a: V3, b: V3): Q4 { a = uno(a); b = uno(b); const c = cruz(a, b), d = por(a, b); if (d < -0.9999) return [1, 0, 0, 0]; const q: Q4 = [c[0], c[1], c[2], 1 + d], l = Math.hypot(...q); return q.map((x) => x / l) as Q4; }
/** Parte `f` de la torsión de `fin` alrededor del eje: reparte el giro a lo largo del hueso. `inclina`: además toma toda su inclinación. */
function repartir(padre: Q4, fin: Q4, e: V3, f: number, inclina = true): Q4 { const r = mult(inverso(padre), fin), u = uno(e), d = por(r, u); let t: Q4 = [u[0] * d, u[1] * d, u[2] * d, r[3]]; const l = Math.hypot(...t); t = l < 1e-6 ? NADA : (t.map((x) => x / l) as Q4); const g = entre(NADA, t, f); return mult(padre, inclina ? mult(mult(r, inverso(t)), g) : g); }

/** Postura resuelta para un cuerpo: giro local de cada hueso y corrimiento de la cadera. */
export interface Postura { giros: Q4[]; cadera: V3 }
/** Cuánto está doblada cada falange en la mano base, de índice a meñique (igual que en exportar.py). */
const SUELTA = [[17, 23, 30, 35], [30, 34, 37, 36], [13, 15, 16, 16]], PUNIO = [58, 62, 40];

export class Esqueleto {
  readonly n: number; readonly padre: number[]; readonly id: Map<string, number>; /** Articulaciones en la postura base. */ readonly j: V3[] = []; private c!: Cuerpo; private puntos = new Map<string, number>(); private bulto: number[] = [];
  constructor(private huesos: HuesoIndice[]) { this.n = huesos.length; this.padre = huesos.map((h) => h.padre); this.id = new Map(huesos.map((h, i) => [h.id, i])); }
  /** Toma las articulaciones del cuerpo actual, que ya está en la postura base. */
  medir(c: Cuerpo): void { this.c = c; this.huesos.forEach((h, i) => { const s: V3 = [0, 0, 0]; for (const v of h.v) for (let k = 0; k < 3; k++) s[k] += c.pos[v * 3 + k] / h.v.length; this.j[i] = s; }); if (!this.bulto.length) for (let v = 0; v < NB; v += 3) if (!enBrazo(c, v) && c.base[v * 3 + 1] > 0.35 && c.base[v * 3 + 1] < 1.45) this.bulto.push(v); }
  quieta(): Postura { return { giros: this.huesos.map(() => [...NADA]), cadera: [0, 0, 0] }; }
  static mezcla(a: Postura, b: Postura, t: number): Postura { return { giros: a.giros.map((q, i) => entre(q, b.giros[i], t)), cadera: [0, 1, 2].map((k) => a.cadera[k] + (b.cadera[k] - a.cadera[k]) * t) as V3 }; }
  /** Matrices de 3×4 por hueso, por filas: de la postura base a la pedida. `aire`, de -1 a 1, es la respiración. */
  matrices(p: Postura, m: Float32Array, aire = 0): void {
    const Q: Q4[] = [], P: V3[] = []; for (let i = 0; i < this.n; i++) {
      const a = this.padre[i], id = this.huesos[i].id; let g = p.giros[i], e = 0; if (aire) { if (id === 'columna2') g = mult(g, eje([1, 0, 0], -aire * 0.55)); else if (id === 'cabeza') g = mult(g, eje([1, 0, 0], aire * 0.5)); else if (id.startsWith('clavicula')) g = mult(g, eje([0, 0, 1], aire * (id.endsWith('l') ? 0.7 : -0.7))); else if (id.startsWith('brazo1')) g = mult(eje([1, 0, 0], aire * 0.5), g); else if (id === 'torax') e = aire * 0.007; }
      Q[i] = a < 0 ? g : mult(Q[a], g); P[i] = a < 0 ? suma(this.j[i], p.cadera) : suma(P[a], llevar(Q[a], resta(this.j[i], this.j[a])));
      const [x, y, z, w] = Q[i], R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], o = i * 12;
      for (let k = 0; k < 3; k++) { for (let q = 0; q < 3; q++) m[o + k * 4 + q] = R[k * 3 + q] * (1 + (q === 2 ? e : 0)); m[o + k * 4 + 3] = P[i][k] - m[o + k * 4] * this.j[i][0] - m[o + k * 4 + 1] * this.j[i][1] - m[o + k * 4 + 2] * this.j[i][2]; }
    }
  }
  /** Vértice de la piel más cercano a un punto del cuerpo base: el mismo lugar en cualquier talle. */
  private vertice(p: V3): number { const k = p.join(); let m = this.puntos.get(k); if (m === undefined) { const B = this.c.base; let d = 9; m = 0; for (let v = 0; v < NB; v++) { const q = Math.hypot(B[v * 3] - p[0], B[v * 3 + 1] - p[1], B[v * 3 + 2] - p[2]); if (q < d) { d = q; m = v; } } this.puntos.set(k, m); } return m; }

  /** Acomoda una pose a este cuerpo: los pies quedan en el piso y las manos llegan a donde se apoyan. `alto`: grosor de la ropa sobre cada punto de la piel. */
  resolver(p: Pose, alto?: Float32Array): Postura {
    // El brazo que sostiene algo se queda como está
    const S = this.c.sostiene; if (S[0] || S[1]) p = { ...p, brazos: { i: S[0] ? {} : p.brazos?.i, d: S[1] ? {} : p.brazos?.d } };
    const r = this.quieta(), G = r.giros, I = (n: string) => this.id.get(n)!, J = (n: string) => this.j[I(n)], Q: Q4[] = [], P: V3[] = [];
    const mundo = (n: string, q: Q4) => { const i = I(n), a = this.padre[i]; Q[i] = q; G[i] = a < 0 ? q : mult(inverso(Q[a]), q); P[i] = a < 0 ? suma(this.j[i], r.cadera) : suma(P[a], llevar(Q[a], resta(this.j[i], this.j[a]))); };
    const local = (n: string, g: Q4) => { const a = this.padre[I(n)]; mundo(n, a < 0 ? g : mult(Q[a], g)); };
    const punto = (n: string, x: V3): V3 => suma(P[I(n)], llevar(Q[I(n)], resta(x, J(n))));
    const esc = (this.c.alto || 1.7) / 1.7, cm = (x = 0) => (x * esc) / 100;
    // ----- Piernas: primero dónde apoya cada pie, después cuánto baja la cadera para que lleguen
    const raiz = euler(p.cadera?.giro); r.cadera = [cm(p.cadera?.mover?.[0]), 0, cm(p.cadera?.mover?.[2])];
    const pies = (['l', 'r'] as const).map((l, n) => {
      const s = n ? -1 : 1, q: PiernaPose = (n ? p.piernas?.d : p.piernas?.i) ?? {}, tob = J(`pie.${l}`), bola = J(`puntera.${l}`), talon = q.talon ?? 0, giro = mult(eje([0, 1, 0], s * (q.giro ?? 0)), eje([1, 0, 0], (q.punta ?? 0) + talon));
      const quiere = suma([bola[0] + s * cm(q.pie?.[0]), bola[1] + cm(q.alto), bola[2] + cm(q.pie?.[1])], llevar(giro, resta(tob, bola))); return { l, s, q, giro, talon, tobillo: quiere };
    });
    const L = (l: string) => { const a = J(`muslo1.${l}`), b = J(`pierna1.${l}`), c = J(`pie.${l}`); return { a: largo(resta(b, a)), b: largo(resta(c, b)) }; };
    mundo('raiz', raiz); let baja = 0; for (const e of pies) { if (e.q.alto) continue; const { a, b } = L(e.l), h = punto('raiz', J(`muslo1.${e.l}`)), d = Math.hypot(h[0] - e.tobillo[0], h[2] - e.tobillo[2]), m = (a + b) * 0.9985; baja = Math.min(baja, e.tobillo[1] + Math.sqrt(Math.max(0.01, m * m - d * d)) - h[1]); }
    r.cadera[1] = baja + cm(p.cadera?.mover?.[1]); mundo('raiz', raiz);
    for (const e of pies) {
      const { l, s, q } = e, { a, b } = L(l), H0 = J(`muslo1.${l}`), K0 = J(`pierna1.${l}`), A0 = J(`pie.${l}`), H = punto('raiz', H0); let d = resta(e.tobillo, H); const D = Math.min(largo(d), (a + b) * 0.9995), u = uno(d); d = suma([0, 0, 0], u, D);
      const f0 = resta(J(`puntera.${l}`), A0), abre = Math.atan2(f0[0], f0[2]) / RAD, frente = llevar(mult(eje([0, 1, 0], s * ((q.giro ?? 0) * 0.6 + (q.rodilla ?? 0)) + abre * 0.6), raiz), [0, 0, 1]), polo = uno(sin(frente, u)), x = (a * a - b * b + D * D) / (2 * D), y = Math.sqrt(Math.max(0, a * a - x * x));
      const K = suma(suma(H, u, x), polo, y), t = resta(K, H), c = resta(suma(H, d), K), h = cruz(u, polo), t0 = resta(K0, H0), c0 = resta(A0, K0), p0 = llevar(eje([0, 1, 0], abre * 0.6), [0, 0, 1]), Qm = marco(t, h, t0, cruz(t0, p0)), Qc = marco(c, h, c0, cruz(c0, p0));
      mundo(`muslo1.${l}`, repartir(Q[0], Qm, t0, 0.5)); mundo(`muslo2.${l}`, Qm); mundo(`pierna1.${l}`, Qc); mundo(`pierna2.${l}`, repartir(Qc, e.giro, c0, 0.5, false)); mundo(`pie.${l}`, e.giro); local(`puntera.${l}`, eje([1, 0, 0], -e.talon));
    }
    // ----- Tronco y cabeza
    for (const n of ['columna1', 'columna2', 'torax']) local(n, euler(p.torso, 1 / 3)); local('cuello', euler(p.cabeza, 0.4)); local('cabeza', euler(p.cabeza, 0.6));
    // ----- Brazos
    const T = I('torax'), M = new Float32Array(this.n * 12), piel = (v: number) => { const c = this.c, k = v * 4, s: V3 = [0, 0, 0], n: V3 = [0, 0, 0], x = [c.pos[v * 3], c.pos[v * 3 + 1], c.pos[v * 3 + 2]], w = [c.normal[v * 3], c.normal[v * 3 + 1], c.normal[v * 3 + 2]]; for (let e = 0; e < 4; e++) { const f = c.huesoW[k + e] / 255; if (!f) continue; const o = c.huesoI[k + e] * 12; for (let i = 0; i < 3; i++) { s[i] += f * (M[o + i * 4] * x[0] + M[o + i * 4 + 1] * x[1] + M[o + i * 4 + 2] * x[2] + M[o + i * 4 + 3]); n[i] += f * (M[o + i * 4] * w[0] + M[o + i * 4 + 1] * w[1] + M[o + i * 4 + 2] * w[2]); } } return { p: s, n: uno(n) }; };
    this.matrices(r, M); let bulto: { p: V3; n: V3; g: number }[] | null = null;
    for (const [l, s] of [['l', 1], ['r', -1]] as const) {
      const q: BrazoPose = (s > 0 ? p.brazos?.i : p.brazos?.d) ?? {}, S0 = J(`brazo1.${l}`), E0 = J(`ante1.${l}`), W0 = J(`mano.${l}`), U0 = resta(E0, S0), F0 = resta(W0, E0), a = largo(U0), b = largo(F0), h0 = uno(cruz(U0, F0));
      const M0 = resta(J(`dedo31.${l}`), W0), nud = resta(J(`dedo21.${l}`), J(`dedo51.${l}`)); let N0 = uno(cruz(M0, nud)); if (N0[0] * s > 0) N0 = N0.map((x) => -x) as V3;
      const dir = (v: readonly number[]): V3 => llevar(Q[T], [v[0] * s, v[1], v[2]]); let U = dir([U0[0] * s, U0[1], U0[2]]), F = dir([F0[0] * s, F0[1], F0[2]]), man: V3 | null = q.mano ? uno(dir(q.mano)) : null, pal: V3 | null = q.palma ? dir(q.palma) : null;
      const hombro = (u: V3) => { const e = Math.acos(Math.max(-1, Math.min(1, -por(uno(u), llevar(Q[T], [0, 1, 0]))))) / RAD; local(`clavicula.${l}`, mult(eje([0, 0, 1], s * (Math.max(0, e - 50) * 0.26 + (q.hombro ?? 0))), eje([0, 1, 0], -s * (q.adelante ?? 0)))); return punto(`clavicula.${l}`, S0); };
      if (q.en) {
        const v = this.vertice([q.en[0] * s * (q.cruza ? -1 : 1), q.en[1], q.en[2]].map((x) => x / 100) as V3), t = piel(v), sale = Math.min(0.05, alto?.[v] ?? 0) + 0.012 + cm(q.sale); man ??= uno(dir([-0.3, -0.4, 0.8])); const n = pal ? uno(pal).map((x) => -x) as V3 : t.n; man = uno(sin(man, n)); pal = n.map((x) => -x) as V3;
        const w = suma(suma(t.p, n, sale), man, -largo(M0) * (q.palmaEn ?? 0.75)); let S = hombro(dir([0.8, -0.8, 0])); const codo = dir(q.codo ?? [1, -0.2, -0.6]);
        for (let k = 0; k < 2; k++) { const d = resta(w, S), D = Math.min(largo(d), (a + b) * 0.998), u = uno(d), o = uno(sin(codo, u)), x = (a * a - b * b + D * D) / (2 * D), y = Math.sqrt(Math.max(0, a * a - x * x)); U = suma(suma([0, 0, 0], u, x), o, y); F = resta(suma([0, 0, 0], u, D), U); if (!k) S = hombro(U); }
      } else { if (q.brazo) U = dir(q.brazo); if (q.ante) F = dir(q.ante); else if (q.brazo) F = llevar(corto(dir([U0[0] * s, U0[1], U0[2]]), U), F); }
      const armar = () => {
        const S = hombro(U); void S; const c = cruz(uno(U), uno(F)), cl = I(`clavicula.${l}`), h: V3 = largo(c) > 0.12 ? uno(c) : llevar(corto(llevar(Q[cl], U0), U), llevar(Q[cl], h0)), Qu = marco(U, h, U0, h0), Qf = marco(F, h, F0, h0); let Qh = Qf;
        if (man) Qh = marco(man, pal ?? llevar(Qf, N0), M0, N0); if (q.muneca) Qh = mult(Qh, mult(eje(nud, s * q.muneca[0]), eje(N0, s * q.muneca[1])));
        mundo(`brazo1.${l}`, repartir(Q[cl], Qu, U0, 0.4)); mundo(`brazo2.${l}`, Qu); mundo(`ante1.${l}`, repartir(Qf, Qh, F0, 0.25, false)); mundo(`ante2.${l}`, repartir(Qf, Qh, F0, 0.7, false)); mundo(`mano.${l}`, Qh);
      }; armar();
      // Un brazo suelto se abre lo justo para no atravesar la cadera ni la ropa
      if (!q.en) {
        bulto ??= this.bulto.map((v) => ({ ...piel(v), g: Math.min(0.06, alto?.[v] ?? 0) })); const lejos: [string, V3, number][] = [[`mano.${l}`, suma(W0, M0, 1), 0.022], [`mano.${l}`, suma(W0, M0, 1.8), 0.018], [`ante2.${l}`, W0, 0.028], [`ante1.${l}`, suma(E0, F0, 0.5), 0.036], [`ante1.${l}`, E0, 0.042]], abre = eje(llevar(Q[T], [0, 0, 1]), s * 1.5);
        for (let k = 0; k < 24; k++) { let choca = false; for (const [n, x0, g] of lejos) { const x = punto(n, x0); let m = 9, e = bulto[0]; for (const t of bulto) { const d = Math.abs(t.p[0] - x[0]) + Math.abs(t.p[1] - x[1]) + Math.abs(t.p[2] - x[2]); if (d < m) { m = d; e = t; } } if (m < 0.2 && por(resta(x, e.p), e.n) < g + e.g) { choca = true; break; } } if (!choca) break; U = llevar(abre, U); F = llevar(abre, F); if (man) man = llevar(abre, man); if (pal) pal = llevar(abre, pal); armar(); }
      }
      this.dedos(l, s, q.dedos ?? {}, nud, N0, local);
    }
    return r;
  }
  /** Cierra los dedos de una mano sobre una postura dada, sin tocar el resto. */
  cerrar(p: Postura, l: string, s: number, d: Dedos): void { const J = (n: string) => this.j[this.id.get(n)!], W0 = J(`mano.${l}`), nud = resta(J(`dedo21.${l}`), J(`dedo51.${l}`)); let N0 = uno(cruz(resta(J(`dedo31.${l}`), W0), nud)); if (N0[0] * s > 0) N0 = N0.map((x) => -x) as V3; this.dedos(l, s, d, nud, N0, (n, g) => { p.giros[this.id.get(n)!] = g; }); }
  private dedos(l: string, s: number, d: Dedos, nud: V3, N0: V3, local: (n: string, g: Q4) => void): void {
    const J = (n: string) => this.j[this.id.get(n)!], fl = d.flex ?? [0, 0, 0, 0], ab = d.abrir ?? 0;
    for (let f = 2; f <= 5; f++) for (let k = 1; k <= 3; k++) { const x = fl[f - 2], g = eje(nud, s * (x >= 0 ? x * PUNIO[k - 1] : x * SUELTA[k - 1][f - 2])); local(`dedo${f}${k}.${l}`, k > 1 ? g : mult(eje(N0, s * ab * [-9, -2, 5, 12][f - 2]), g)); }
    const p = d.pulgar ?? 0; for (let k = 1; k <= 3; k++) { const c = J(`dedo1${k}.${l}`), e = k < 3 ? resta(J(`dedo1${k + 1}.${l}`), c) : resta(c, J(`dedo12.${l}`)); local(`dedo1${k}.${l}`, eje(cruz(e, resta(J(`dedo32.${l}`), c)), p * [22, 30, 38][k - 1])); }
  }
}
export const enBrazo = (c: Cuerpo, v: number): boolean => c.pesos[v * 6] + c.pesos[v * 6 + 1] + c.pesos[v * 6 + 2] + c.pesos[v * 6 + 3] > 128;
