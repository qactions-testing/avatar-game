/** Zapatero: arma un par de zapatos a partir de una receta. Se modela sobre el pie apoyado y el juego dobla después el pie y el zapato
 *  con la misma cuenta (Cuerpo.doblar): por eso el taco, que se dibuja ya doblado, se «endereza» acá.
 *  Marco del pie izquierdo: s hacia la punta, u hacia el dedo chico (+) o el gordo (−), y hacia arriba, en metros. */
import { NB, type Cuerpo } from '../../cuerpo/cuerpo.ts';
import { Grilla } from '../../cuerpo/grilla.ts';
import type { Campos, IndicePieza } from '../../nucleo/binario.ts';

type P = [number, number, number]; type Q = [number, number]; type Zona = 0 | 1 | 2 | 3 | 4;
/** 0 capellada, 1 suela, 2 detalle, 3 pieza del mismo tono, 4 parte oscura. */
export interface RecetaZapato {
  /** Grados que sube el talón. */ giro?: number;
  suela: { /** Lo que sobresale, mm. */ borde?: number; /** Grosor adelante y atrás, mm. */ grosor: number; atras?: number; /** Cuánto trepa por el costado: talón, medio, punta. */ sube?: [number, number, number]; /** Taco corrido: el fondo es plano de punta a talón. */ corrida?: boolean; panza?: number; ola?: number; dientes?: number; /** Alto de los dientes, mm. */ diente?: number; soga?: boolean; levanta?: number; /** Cámaras a la vista. */ burbujas?: boolean; zona?: Zona };
  taco?: { tipo: 'aguja' | 'bloque' | 'cubano' | 'carretel' | 'embudo' | 'bajo'; ancho?: number; largo?: number; atras?: number };
  horma?: { punta?: number; largo?: number; cuadrada?: number; cintura?: number };
  /** Sin capellada es una sandalia. Alturas en mm: talón, costado, empeine y punta. `frente`: hasta dónde llega el escote, mm desde el tobillo. */
  capellada?: { talon: number; costado: number; medio?: number; empeine: number; frente: number; ancho?: number; /** Sin talón: parte de la vuelta que cubre desde la punta. */ abre?: number; e?: number; zona?: Zona; ribete?: number; aire?: number };
  /** Alto en mm. `aire`: separación de la pierna, abajo y arriba. */ cana?: { alto: number; aire?: [number, number]; boca?: 'recta' | 'texana' | 'atras'; pliegues?: number };
  puntera?: { largo: number; zona?: Zona; ancho?: number }; contrafuerte?: { alto: number; ancho: number; zona?: Zona }; ojalera?: { ancho: number; zona?: Zona }; banda?: { desde: number; hasta: number; v?: number; zona?: Zona }; mocasin?: { ancho: number; largo: number };
  cordones?: { filas: number; desde: number; hasta: number; ancho?: number; mono?: boolean; gordos?: boolean }; lengueta?: { alto: number; gorda?: number; ancho?: number; zona?: Zona };
  /** Tiras cosidas sobre la capellada: entre qué alturas (0 suela, 1 boca) y qué parte de la vuelta. */ antifaz?: { v: Q; ancho: number; zona?: Zona; hebilla?: boolean }[];
  elastico?: { ancho: number; desde: number }; cierre?: 'adentro' | 'afuera' | 'atras' | 'frente'; tirador?: boolean; piel?: number; agujeros?: number; mono?: number; borlas?: boolean; flecos?: number;
  /** Tiras que cruzan el pie: s en mm, inclinación, ancho en mm. */ tiras?: { s: number; dy?: number; ancho: number; zona?: Zona; hebilla?: boolean; gorda?: number }[];
  /** Vueltas al tobillo o la pierna: alto y ancho en mm. */ pulseras?: { y: number; ancho: number; hebilla?: boolean; zona?: Zona; baja?: number }[]; talonera?: { y: number; ancho: number; s?: number; zona?: Zona }; /** Tira por el medio del empeine, de s a la altura y. */ centro?: { s: number; y: number; ancho: number; zona?: Zona }; dedo?: boolean; plantilla?: Zona;
}
const RAD = Math.PI / 180, st = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); }, mez = (a: number, b: number, t: number) => a + (b - a) * t;
const suma = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], entre = (a: P, b: P, t: number): P => [mez(a[0], b[0], t), mez(a[1], b[1], t), mez(a[2], b[2], t)], cruz = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = (a: P): P => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const inter = (x: number, k: Q[]): number => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return mez(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0] || 1)); return k[k.length - 1][1]; };
/** Contorno convexo, antihorario. */
function cascara(p: Q[]): Q[] {
  const o = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), media = (l: Q[]) => { const h: Q[] = []; for (const q of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...media(o), ...media(o.reverse())];
}
const agrandar = (h: Q[], e: number, m = 180): Q[] => Array.from({ length: m }, (_, i) => { const a = (i / m) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a); let b = h[0], bd = -9; for (const q of h) { const d = q[0] * x + q[1] * y; if (d > bd) { bd = d; b = q; } } return [b[0] + x * e, b[1] + y * e]; });
/** `n` puntos a distancias iguales. */
function repartir<T extends number[]>(p: T[], n: number, cerrado = false): T[] {
  const l = cerrado ? [...p, p[0]] : p, L = [0]; for (let i = 1; i < l.length; i++) L.push(L[i - 1] + Math.hypot(...l[i].map((v, k) => v - l[i - 1][k]))); const T = L[L.length - 1], r: T[] = []; let j = 1;
  for (let i = 0; i < n; i++) { const t = (T * i) / (cerrado ? n : n - 1); while (j < l.length - 1 && L[j] < t) j++; const f = (t - L[j - 1]) / (L[j] - L[j - 1] || 1); r.push(l[j - 1].map((v, k) => mez(v, l[j][k], f)) as T); } return r;
}
/** Pasa por todas las vueltas con suavidad. */
function curva(L: P[][], T: number[]): P[][] {
  return T.map((t) => { const i = Math.min(L.length - 2, Math.floor(t)), u = t - i; return L[0].map((_, c) => { const b = L[i][c], d = L[i + 1][c], a = i ? L[i - 1][c] : suma(suma(b, b), d, -1), e = i + 2 < L.length ? L[i + 2][c] : suma(suma(d, d), b, -1); return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * u * u * u)) as P; }); });
}
const M = 28, C = 2 * M;

/** Medidas del pie base, una sola vez: horma sin huecos entre los dedos y contornos de la pierna. */
class Pie {
  tob: P; dir: Q; bola: number; alto: number; nube: P[]; H: P[] = []; N: P[] = []; planta: Q[]; largo: Q; private g = new Grilla(0.012); private piernas = new Map<number, Q[]>(); private tri: number[] = []; private cen = new Float32Array(0); private gt = new Grilla(0.02);
  constructor(readonly c: Cuerpo) {
    const B = c.base, v = (i: number): P => [B[i * 3], B[i * 3 + 1], B[i * 3 + 2]], a = [9, 9, 9], z = [-9, -9, -9], ta = [0, 0, 0], pu = [0, 0, 0]; let y0 = 9;
    for (let i = 0; i < NB; i++) { const p = v(i); if (p[0] <= 0 || p[1] > 0.095) continue; if (Math.abs(p[1] - 0.08) < 0.012) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[k]); z[k] = Math.max(z[k], p[k]); } if (p[1] < 0.03 && (p[2] < 0 || p[2] > 0.18)) { const m = p[2] < 0 ? ta : pu; m[0] += p[0]; m[1] += p[2]; m[2]++; y0 = Math.min(y0, p[1]); } }
    const dx = pu[0] / pu[2] - ta[0] / ta[2], dz = pu[1] / pu[2] - ta[1] / ta[2], l = Math.hypot(dx, dz), e = l / 0.2; this.dir = [dx / l, dz / l]; this.tob = [(a[0] + z[0]) / 2, y0 + ((a[1] + z[1]) / 2 - y0) * 0.94, (a[2] + z[2]) / 2]; this.bola = 0.105 * e; this.alto = y0 + 0.02 * e;
    const F: P[] = [], T = c.triForma, cen: number[] = []; for (let t = 0; t < T.length; t += 3) { const q = [v(T[t]), v(T[t + 1]), v(T[t + 2])]; if (T[t] >= NB || T[t + 1] >= NB || T[t + 2] >= NB || q.some((x) => x[0] <= 0.002 || x[1] > 0.86)) continue; this.tri.push(T[t], T[t + 1], T[t + 2]); for (let k = 0; k < 3; k++) cen.push((q[0][k] + q[1][k] + q[2][k]) / 3); const n = q[0][1] < 0.16 ? 4 : 2, L = q.map((x) => this.de(x)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) F.push([0, 1, 2].map((k) => (L[0][k] * i + L[1][k] * j + L[2][k] * (n - i - j)) / n) as P); }
    this.cen = Float32Array.from(cen); this.gt.armar(this.cen, cen.length / 3); this.nube = F; const pie = F.filter((p) => p[2] < 0.1); this.planta = cascara(pie.filter((p) => p[2] < 0.045).map((p) => [p[0], p[1]])); this.largo = [Math.min(...this.planta.map((p) => p[0])), Math.max(...this.planta.map((p) => p[0]))];
    // Cortes a lo largo del pie y a lo alto de la pierna; el radio se empareja entre vecinos y desaparecen los dedos
    const ss: number[] = [], yy: number[] = []; for (let s = 0.03; s < this.largo[1] - 0.002; s += 0.004) ss.push(s); for (let y = 0.004; y < 0.84; y += y < 0.16 ? 0.006 : 0.014) yy.push(y);
    this.lomo(ss.map((s) => pie.filter((p) => Math.abs(p[0] - s) < 0.008).map((p) => [p[1], p[2]])), (c0, i) => [ss[i], c0[0], c0[1]], 4, (_, i) => i > 1, (x) => { const u = ss[ss.length - 1]; for (const a of x) ss.push(u + 0.007 * Math.sin(a)); });
    this.lomo(yy.map((y) => F.filter((p) => Math.abs(p[2] - y) < (y < 0.16 ? 0.01 : 0.016) && (y > 0.1 || p[0] < 0.055)).map((p) => [p[0], p[1]])), (c0, i) => [c0[0], c0[1], yy[i]], 3, (p) => p[2] > 0.115 || p[0] < 0.036);
    const f = new Float32Array(this.H.length * 3); this.H.forEach((p, i) => f.set(p, i * 3)); this.g.armar(f, this.H.length);
  }
  de(p: P): P { const x = p[0] - this.tob[0], z = p[2] - this.tob[2], [a, b] = this.dir; return [x * a + z * b, x * b - z * a, p[1]]; }
  al(p: P): P { const [a, b] = this.dir; return [this.tob[0] + p[0] * a + p[1] * b, p[2], this.tob[2] + p[0] * b - p[1] * a]; }
  private lomo(K: Q[][], arma: (c: Q, i: number) => P, pasos: number, va: (p: P, i: number) => boolean, cerrar?: (angulos: number[]) => void): void {
    const m = 60; let E = K.map((k): Q => { const x = k.map((p) => p[0]), y = k.map((p) => p[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; });
    const radios = () => K.map((k, i) => { const h = repartir(cascara(k), 360, true).map((p) => [Math.atan2(p[1] - E[i][1], p[0] - E[i][0]), Math.hypot(p[0] - E[i][0], p[1] - E[i][1])] as Q).sort((a, b) => a[0] - b[0]), w: Q[] = [...h.map(([a, r]): Q => [a - 2 * Math.PI, r]), ...h, ...h.map(([a, r]): Q => [a + 2 * Math.PI, r])]; let j = 1; return Array.from({ length: m }, (_, a) => { const x = -Math.PI + (a / m) * 2 * Math.PI; while (w[j][0] < x) j++; return mez(w[j - 1][1], w[j][1], (x - w[j - 1][0]) / (w[j][0] - w[j - 1][0] || 1)); }); });
    for (let s = 0; s < pasos; s++) E = E.map((e, i) => (i && i < E.length - 1 ? [e[0] * 0.5 + (E[i - 1][0] + E[i + 1][0]) * 0.25, e[1] * 0.5 + (E[i - 1][1] + E[i + 1][1]) * 0.25] : e));
    const R0 = radios(); let R = R0; for (let s = 0; s < pasos * 3; s++) R = R.map((r, i) => (i && i < R.length - 1 ? r.map((v, a) => Math.max(R0[i][a], v * 0.5 + (R[i - 1][a] + R[i + 1][a]) * 0.25)) : r));
    // La punta se cierra redonda: sin esto no hay horma delante de los dedos
    if (cerrar) { const A = [0.35, 0.7, 1.05, 1.35, 1.52], u = R[R.length - 1], e = E[E.length - 1]; for (const a of A) { R.push(u.map((v) => v * Math.cos(a))); E.push(e); } cerrar(A); }
    const G = R.map((r, i) => r.map((v, a) => { const x = -Math.PI + (a / m) * 2 * Math.PI; return arma([E[i][0] + Math.cos(x) * v, E[i][1] + Math.sin(x) * v], i); }));
    G.forEach((l, i) => { const me = arma(E[i], i); l.forEach((p, a) => { if (!va(p, i)) return; const n = uni(cruz(suma(l[(a + 1) % m], l[(a + m - 1) % m], -1), suma(G[Math.min(G.length - 1, i + 1)][a], G[Math.max(0, i - 1)][a], -1))), o = suma(p, me, -1); this.H.push(p); this.N.push(n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [-n[0], -n[1], -n[2]] : n); }); });
  }
  cerca(p: P): number { for (const r of [0.012, 0.04, 0.12, 0.5]) { const i = this.g.cercano(p[0], p[1], p[2], r); if (i >= 0) return i; } return 0; }
  normal(p: P): P { return this.N[this.cerca(p)]; }
  alturaDe(p: P): number { const i = this.cerca(p), h = this.H[i], n = this.N[i]; return (p[0] - h[0]) * n[0] + (p[1] - h[1]) * n[1] + (p[2] - h[2]) * n[2]; }
  /** Empuja afuera de la horma lo que quede a menos de `e`. */ sacar(p: P, e: number): P { const h = this.alturaDe(p); return h < e ? suma(p, this.normal(p), Math.min(0.04, e - h)) : p; }
  pegar(p: P, e: number): P { return suma(p, this.normal(p), e - this.alturaDe(p)); }
  /** Contorno de la pierna a esa altura, de atrás hacia afuera, adelante y adentro. */
  pierna(y: number): Q[] { const k = Math.round(Math.min(0.83, y) * 200); let r = this.piernas.get(k); if (!r) this.piernas.set(k, (r = cascara(this.nube.filter((p) => Math.abs(p[2] - k / 200) < (k < 32 ? 0.01 : 0.018) && (k > 20 || p[0] < 0.06)).map((p) => [p[0], p[1]])))); return r; }
  doblar(p: P, g: number, t = g): P { let s = p[0], y = p[2]; const w = st((s * 0.45 - (y - this.tob[1])) / Math.hypot(1, 0.45) / 0.056 + 0.5), v = w * st((s - this.bola) / 0.036 + 0.5) * t, a = s - this.bola, b = y - this.alto; s = this.bola + a * Math.cos(v) - b * Math.sin(v); y = this.alto + a * Math.sin(v) + b * Math.cos(v); const k = w * g, d = y - this.tob[1]; return [s * Math.cos(k) + d * Math.sin(k), p[1], this.tob[1] - s * Math.sin(k) + d * Math.cos(k)]; }
  /** Al revés que doblar: se corrige hasta que, doblado, el punto cae donde tiene que caer. */
  enderezar(q: P, g: number): P { if (!g) return q; let x = q; for (let i = 0; i < 80; i++) { const d = this.doblar(x, g), e = suma(q, d, -1); x = suma(x, e, 0.9); if (Math.hypot(...e) < 1e-5) break; } return x; }
  /** Triángulo de piel del que se agarra un punto. */
  ancla(p: P): number { for (const r of [0.02, 0.05, 0.12, 0.4]) { const i = this.gt.cercano(p[0], p[1], p[2], r); if (i >= 0) return i * 3; } return 0; }
  triangulo(i: number): [number, number, number] { return [this.tri[i], this.tri[i + 1], this.tri[i + 2]]; }
}
const PIES = new WeakMap<Cuerpo, Pie>();

/** Extiende la capellada sobre una mesa conservando las medidas: sin esto el estampado se estira en el empeine. */
function aplanar(p: P[], uv: Q[], f: number, c: number): void {
  const A: number[] = [], add = (a: number, b: number, w: number) => A.push(a, b, Math.hypot(...suma(p[a], p[b], -1)), w);
  for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { const a = j * c + i; if (i < c - 1) add(a, a + 1, 0.5); if (j < f - 1) { add(a, a + c, 0.5); if (i < c - 1) { add(a, a + c + 1, 0.35); add(a + 1, a + c, 0.35); } } for (const d of [4, 8]) { if (i + d < c && j % 2 === 0) add(a, a + d, 0.12); if (j + d < f && i % 3 === 0) add(a, a + d * c, 0.12); } }
  for (let v = 0; v < 260; v++) for (let q = 0; q < A.length; q += 4) { const x = uv[A[q]], y = uv[A[q + 1]], dx = y[0] - x[0], dy = y[1] - x[1], l = Math.hypot(dx, dy) || 1e-6, k = ((l - A[q + 2]) / l) * A[q + 3] * 0.5; x[0] += dx * k; x[1] += dy * k; y[0] -= dx * k; y[1] -= dy * k; }
}
interface Trozo { p: P[]; t: number[]; uv: Q[]; zona: Zona }
class Obra {
  l: Trozo[] = [];
  constructor(readonly pie: Pie) {}
  /** Filas × columnas. `hacia`: para dónde mira. */
  grilla(G: P[][], zona: Zona, hacia: 'horma' | 'eje' | 'abajo' | 'arriba', cerrado = true): void {
    const f = G.length, g = cerrado ? G.map((r) => [...r, r[0]]) : G, c = g[0].length, p = g.flat(), t: number[] = [], uv: Q[] = []; let v = 0;
    for (let j = 0; j < f; j++) { let u = 0; if (j) v += g[j].reduce((s, x, i) => s + Math.hypot(...suma(x, g[j - 1][i], -1)), 0) / c; const m = g[j].reduce((s, x, i) => s + (i ? Math.hypot(...suma(x, g[j][i - 1], -1)) : 0), 0) / 2; for (let i = 0; i < c; i++) { if (i) u += Math.hypot(...suma(g[j][i], g[j][i - 1], -1)); uv.push([u - m, v]); } }
    if (zona === 0 && hacia === 'horma' && f * c > 300) aplanar(p, uv, f, c);
    for (let j = 0; j < f - 1; j++) for (let i = 0; i < c - 1; i++) { const a = j * c + i, b = a + 1, d = a + c + 1, e = a + c; t.push(a, b, d, a, d, e); }
    let s = 0; const ce = (j: number): P => { const r = G[j], q: P = [0, 0, 0]; for (const x of r) for (let k = 0; k < 3; k++) q[k] += x[k] / r.length; return q; }, E = hacia === 'eje' ? G.map((_, j) => ce(j)) : [];
    for (let k = 0; k < t.length; k += 3) { const a = p[t[k]], n = cruz(suma(p[t[k + 1]], a, -1), suma(p[t[k + 2]], a, -1)), h = hacia === 'abajo' ? ([0, 0, -1] as P) : hacia === 'arriba' ? ([0, 0, 1] as P) : hacia === 'eje' ? suma(a, E[Math.floor(t[k] / c)], -1) : this.pie.normal(a); s += n[0] * h[0] + n[1] * h[1] + n[2] * h[2]; }
    if (s < 0) for (let k = 0; k < t.length; k += 3) { const x = t[k + 1]; t[k + 1] = t[k + 2]; t[k + 2] = x; } this.l.push({ p, t, uv, zona });
  }
  /** Cierra una vuelta con anillos hacia su eje. */
  tapa(v: P[], zona: Zona, hacia: 'abajo' | 'arriba', panza = 0): void { const n = v.length, eje = v.map((q, i) => entre(q, v[(n - i) % n], 0.5)); this.grilla([0, 0.35, 0.7, 1].map((k) => v.map((q, i) => { const r = entre(q, eje[i], k); return [r[0], r[1], r[2] + panza * k] as P; })), zona, hacia); }
  tubo(l: P[], r: number | ((t: number) => number), zona: Zona, m = 5, cerrado = false, chato = 1): void {
    const n = l.length, G = l.map((p, i) => { const t = uni(suma(l[cerrado ? (i + 1) % n : Math.min(n - 1, i + 1)], l[cerrado ? (i + n - 1) % n : Math.max(0, i - 1)], -1)), h = this.pie.normal(p), a = uni(cruz(t, h)), b = cruz(a, t), R = typeof r === 'number' ? r : r(i / (n - 1)); return Array.from({ length: m }, (_, k) => { const x = (k / m) * 2 * Math.PI; return suma(suma(p, a, Math.cos(x) * R), b, Math.sin(x) * R * chato); }); }); if (cerrado) G.push(G[0]); this.grilla(G, zona, 'eje');
  }
  /** Tira con espesor apoyada sobre la horma. */
  cinta(l: P[], ancho: number | ((t: number) => number), grosor: number, zona: Zona, normales?: P[]): void {
    const n = l.length, G: P[][] = [[], [], [], [], [], []]; l.forEach((p, i) => { const t = uni(suma(l[Math.min(n - 1, i + 1)], l[Math.max(0, i - 1)], -1)), h = normales?.[i] ?? this.pie.normal(p), a = uni(cruz(h, t)), w = (typeof ancho === 'number' ? ancho : ancho(i / (n - 1))) / 2, q = (x: number, y: number) => suma(suma(p, a, x * w), h, y * grosor); [q(-1, -0.4), q(-1, 0.7), q(-0.8, 1), q(0.8, 1), q(1, 0.7), q(1, -0.4)].forEach((x, k) => G[k].push(x)); }); this.grilla(G, zona, 'horma', false);
  }
}

/** Contorno (s, u): talón, costado de afuera, punta, costado de adentro. */
function vuelta(c: Q[], n = M): Q[] {
  const l = repartir(c, 360, true), t0 = l.reduce((b, p, i) => (p[0] < l[b][0] ? i : b), 0), t1 = l.reduce((b, p, i) => (p[0] > l[b][0] ? i : b), 0), m = (a: number, b: number) => { const r: Q[] = []; for (let i = a; ; i = (i + 1) % 360) { r.push(l[i]); if (i === b) return r; } }; let x = m(t0, t1), y = m(t1, t0); const me = (r: Q[]) => r.reduce((s, p) => s + p[1], 0) / r.length;
  if (me(x) < me(y)) { const z = x; x = y.reverse(); y = z.reverse(); } return [...repartir(x, n + 1).slice(0, -1), ...repartir(y, n + 1).slice(0, -1)];
}
/** De 0 en el talón a 1 en la punta. */ const lejos = (i: number, n = C) => 1 - Math.abs((i / n) * 2 - 1);

export interface Zapato { bin: ArrayBuffer; entrada: IndicePieza; /** Zona de cada punto dibujado. */ zona: Uint8Array }
export function trozos(r: RecetaZapato, c: Cuerpo): { pie: Pie; l: Trozo[] } {
  let pie = PIES.get(c); if (!pie) PIES.set(c, (pie = new Pie(c))); const K = pie, O = new Obra(K), g = (r.giro ?? 0) * RAD, S = r.suela, mm = 0.001, [s0, s1] = K.largo, hz = r.horma ?? {}, zs: Zona = S.zona ?? 1;
  const planta = (e: number, n = M): Q[] => { const b = s1 - 0.055; return vuelta(agrandar(K.planta, e).map(([s, u]) => { const k = Math.max(0, Math.min(1, (s - b) / (s1 + e - b))), q = hz.cuadrada ?? 0; let v = u + (-0.004 - u) * (hz.punta ?? 0) * k ** 1.6; v += (Math.sign(u + 0.004) * 0.03 - v) * q * st((k - 0.35) / 0.6) * 0.8; const cin = Math.exp(-(((s - 0.05) / 0.035) ** 2)) * (hz.cintura ?? 0); return [s + (hz.largo ?? 0) * mm * k * k, v * (1 - cin) + 0.002 * cin]; }), n); };
  const con = (l: Q[], y: number | ((i: number) => number)): P[] => l.map((p, i) => [p[0], p[1], typeof y === 'number' ? y : y(i)]), borde = (S.borde ?? 4) * mm, gr = S.grosor * mm, ga = (S.atras ?? S.grosor) * mm, u3 = (S.sube ?? [0, 0, 0]).map((x) => x * mm), abierta = !r.capellada || !!r.capellada.abre;

  // ---- Suela ----
  const D = S.dientes ? 66 : 44, pl = planta(borde, D), sube = (i: number, n: number) => inter(lejos(i, n), [[0, u3[0]], [0.5, u3[1]], [0.86, u3[2]], [1, u3[2]]]) + (S.ola ? Math.sin(lejos(i, n) * 9) * S.ola * mm : 0), fondoFlat = (s: number) => -mez(ga, gr, st((s - 0.0) / (0.07))), n2 = 2 * D;
  const abajo = pl.map((p): P => (S.corrida ? [0, 0, 0] : K.doblar([p[0], p[1], fondoFlat(p[0])], g)));
  let piso: number; { const y = pl.filter((p) => p[0] > 0.09 && p[0] < s1 - 0.03).map((p) => K.doblar([p[0], p[1], 0], g)[2]); piso = Math.min(...y) - gr; }
  if (S.corrida) pl.forEach((p, i) => { const q = K.doblar([p[0], p[1], 0], g), k = Math.max(0, (p[0] - s1 + 0.045) / 0.045), t = Math.max(0, (s0 + 0.02 - p[0]) / 0.03); abajo[i] = [q[0], q[1], Math.min(q[2] - gr * 0.6, piso + (S.levanta ?? 0) * mm * (k * k + 0.4 * t * t))]; });
  const me = (s0 + s1) / 2, filas = S.soga ? 9 : S.dientes ? 8 : 6, dMax = (S.diente ?? 4) * mm;
  const lado = Array.from({ length: filas }, (_, f) => pl.map((p, i): P => {
    const t = f / (filas - 1), up = sube(i, n2), a = K.doblar([p[0], p[1], up], g), b = abajo[i], y = mez(a[2], b[2], t), sobra = y - b[2]; let e = (S.panza ?? 0) * mm * Math.sin(Math.PI * t) - (f === 0 ? 0.0008 : 0) - (f === filas - 1 ? 0.0012 : 0); if (S.soga) e += (f % 2 ? 0.0016 : -0.0006); if (S.dientes && sobra < dMax * 1.3 && f > 0) e -= (((i * S.dientes) / n2) % 1 < 0.42 ? 1 : 0) * 0.0035; if (S.burbujas) e -= t > 0.3 && t < 0.8 && p[0] < 0.05 && Math.floor(i / 5) % 2 ? 0.003 : 0;
    const x = [mez(a[0], b[0], t) - me, p[1]], l = Math.hypot(x[0] * 0.35, x[1]) || 1; return K.enderezar([me + x[0] + ((x[0] * 0.35) / l) * e, x[1] + (x[1] / l) * e, y], g);
  }));
  O.grilla(lado, zs, 'eje'); O.tapa(lado[filas - 1], zs, 'abajo');
  // Orilla de arriba hasta la capellada, y plantilla a la vista si el zapato es abierto
  if (!abierta) O.grilla([lado[0], con(planta(0.0005, D), (i) => sube(i, n2))], zs, 'arriba'); else {
    const den = planta(-0.004, D), pl0 = K.nube.filter((p) => p[2] < 0.03), eje = den.map((q, i): Q => [(q[0] + den[(n2 - i) % n2][0]) / 2, (q[1] + den[(n2 - i) % n2][1]) / 2]);
    let X = [0, 0.12, 0.28, 0.45, 0.65, 0.97].map((k) => den.map((q, i): P => { const w: Q = [mez(q[0], eje[i][0], k), mez(q[1], eje[i][1], k)]; let y = 0.012; for (const p of pl0) if ((p[0] - w[0]) ** 2 + (p[1] - w[1]) ** 2 < 0.00026) y = Math.min(y, p[2] - 0.0006); return [w[0], w[1], Math.max(-0.0005, Math.min(0.01, y))]; }));
    X = [lado[0], ...X]; for (let v = 0; v < 2; v++) X = X.map((f, j) => (j && j < X.length - 1 ? f.map((p, i) => [p[0], p[1], p[2] * 0.5 + (X[j - 1][i][2] + X[j + 1][i][2]) * 0.25] as P) : f)); O.grilla(X, r.plantilla ?? 3, 'arriba');
  }
  // ---- Taco ----
  if (r.taco) {
    const T = r.taco, n = 28, prof = (T.largo ?? 50) * mm, an0 = (T.ancho ?? 11) * mm / 2, y1 = -ga + 0.0006, base = agrandar(cascara([...planta(borde * 0.7).filter((p) => p[0] < s0 + prof), [s0 + prof, Math.min(...pl.filter((p) => p[0] < s0 + prof).map((p) => p[1])) * 0.75], [s0 + prof, Math.max(...pl.filter((p) => p[0] < s0 + prof).map((p) => p[1])) * 0.75]]), -0.0012), m = vuelta(base, n / 2), ar = con(m, y1).map((p) => K.doblar(p, g)), cx = Math.min(...ar.map((p) => p[0])), u0 = m.reduce((s, p) => s + p[1], 0) / n;
    const ancho = { aguja: 0, bloque: 1, cubano: 1, carretel: 0.55, embudo: 0.3, bajo: 1 }[T.tipo], pies = (k: number): P[] => { const a = T.tipo === 'aguja' ? an0 : Math.max(an0, prof * 0.42 * ancho), b = T.tipo === 'aguja' || T.tipo === 'embudo' ? an0 : Math.max(an0, 0.024 * ancho), x0 = cx + (T.atras ?? 8) * mm + a; return m.map((p, i) => { if (ancho === 1) { const q = 1 - (T.tipo === 'cubano' ? 0.26 : T.tipo === 'bajo' ? 0.04 : 1 - (T.ancho ?? 44) / 52); return [cx + (T.atras ?? 2) * mm + (ar[i][0] - cx) * mez(q, 1, 0.12), u0 + (p[1] - u0) * q, k]; } const w = Math.atan2(p[1] - u0, p[0] - s0 - prof / 2); return [x0 + Math.cos(w) * a, u0 + Math.sin(w) * b, k]; }); };
    const suelo = Math.min(piso, Math.min(...abajo.filter((p) => p[0] > 0.1).map((p) => p[2]))), G = Array.from({ length: 11 }, (_, j) => { const t = j / 10, f = pies(0), h = { aguja: (1 - t) ** 3, bloque: 1 - st(t * 1.4), cubano: 1 - t, carretel: (1 - st(t * 1.6)), embudo: (1 - t) ** 1.2, bajo: 1 - t }[T.tipo], hinc = T.tipo === 'carretel' ? 1 - 0.38 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 2 : 1; return ar.map((a, i): P => K.enderezar([mez(f[i][0], a[0], h), u0 + (mez(f[i][1], a[1], h) - u0) * hinc, mez(a[2], suelo, t)], g)); });
    O.grilla(G, zs, 'eje'); O.tapa(G[10], zs, 'abajo');
  }
  const hebilla = (p: P, n: P, t: P, w: number) => { const b = cruz(n, t), l: P[] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Q[]).flatMap(([x, y], i, L) => { const [x1, y1] = L[(i + 1) % 4]; return [0, 0.34, 0.67].map((k) => suma(suma(suma(p, n, 0.0034), t, mez(x, x1, k) * w * 0.62), b, mez(y, y1, k) * w * 0.72)); }); O.tubo(l, Math.max(0.0011, w * 0.13), 2, 5, true); O.tubo([-1, 0, 1].map((k) => suma(suma(p, n, 0.004), t, k * w * 0.55)), 0.0009, 2, 4); };
  // ---- Capellada ----
  let U: P[][] = [], filaB = 0; const cp = r.capellada, B0 = planta(0.0008);
  if (cp) {
    const e0 = (cp.e ?? 2) * mm, e = e0, hol = (p: P, x: number) => x + 0.0022 * st((p[0] - s1 + 0.065) / 0.03), y = (i: number) => inter(lejos(i), [[0, cp.talon * mm], [0.3, (cp.medio ?? cp.costado) * mm], [0.62, cp.costado * mm], [0.9, cp.empeine * mm - 0.002], [1, cp.empeine * mm]]) * (cp.abre && !r.talonera ? mez(0.3, 1, st((cp.abre - 1 + lejos(i)) / 0.3)) : 1), k = (cp.frente * mm - B0[0][0]) / (Math.max(...B0.map((p) => p[0])) - B0[0][0]);
    const boca = B0.map((p, i): P => K.pegar([B0[0][0] + (p[0] - B0[0][0]) * k, p[1] * (cp.ancho ?? 0.8), y(i)], e)), med = con(B0, (i) => Math.min(inter(lejos(i), [[0, 0.016], [0.8, 0.012], [0.93, 0.011], [1, 0.007]]) + (cp.aire ?? 0) * mm, y(i) * 0.4));
    const m2 = boca.map((b, i): P => { const a = med[i], k2 = r.cana ? 0.5 : 0.38; return [mez(a[0], b[0], k2), mez(a[1], b[1], k2), a[2] + (b[2] - a[2]) * 0.62]; }), V = [con(B0, -0.001), med, m2, boca]; filaB = 3;
    if (r.cana) { const N = r.cana, al = N.alto * mm, ai = (N.aire ?? [3, 6]).map((x) => x * mm), pasos = Math.max(3, Math.round(al / 0.05)); const boca2 = (i: number) => { const f = lejos(i); return N.boca === 'texana' ? 0.022 * Math.cos(f * 2 * Math.PI) - 0.012 : N.boca === 'atras' ? -0.03 * (1 - st(f * 1.6)) : 0; };
      for (let j = 1; j <= pasos; j++) { const t = j / pasos, h = boca.map((b, i) => b[2] + (al + boca2(i) - b[2]) * t), a = mez(ai[0], ai[1], t) + (N.pliegues ? Math.sin(j * 2.4) * N.pliegues * mm * (1 - t) : 0); const an = new Map<number, Q[]>(); V.push(h.map((y1, i): P => { const q = Math.round(y1 * 200) / 200; let w = an.get(q); if (!w) an.set(q, (w = vuelta(agrandar(K.pierna(q), a)))); return [w[i][0], w[i][1], y1]; })); } }
    const T: number[] = Array.from({ length: 15 }, (_, j) => (j / 14) * 3); if (r.cana) { const k = V.length - 4, m = Math.max(5, Math.min(18, Math.round((r.cana.alto - 60) / 20))); for (let j = 1; j <= m; j++) T.push(3 + (j / m) * k); } let G = curva(V, T); const F = G.length; filaB = 14;
    const emp = (veces: number, e1: number) => { for (let v = 0; v < veces; v++) { G = G.map((f, j) => (j === 0 || j === F - 1 ? f : f.map((p, i) => [0, 1, 2].map((q) => p[q] * 0.5 + (G[j - 1][i][q] + G[j + 1][i][q] + f[(i + 1) % C][q] + f[(i + C - 1) % C][q]) * 0.125) as P))); } G = G.map((f, j) => (j ? f.map((p) => K.sacar(p, hol(p, e1))) : f)); };
    G = G.map((f, j) => (j ? f.map((p) => K.sacar(p, hol(p, e))) : f)); emp(4, e); emp(2, e * 0.9); for (let v = 0; v < 6; v++) { const b = G[F - 1]; G[F - 1] = b.map((p, i) => entre(p, entre(b[(i + 1) % C], b[(i + C - 1) % C], 0.5), 0.5)); }
    U = G; const z = cp.zona ?? 0, rib = (cp.ribete ?? 1.2) * mm;
    if (cp.abre) { const w = Math.round(M * cp.abre), G2 = G.map((f) => f.slice(M - w, M + w + 1)); O.grilla(G2, z, 'horma', false); const orilla = [...G2.map((f) => f[0]).slice(1), ...G2[F - 1].slice(1, -1), ...G2.map((f) => f[2 * w]).slice(1).reverse()]; O.tubo(orilla, rib, z === 0 ? 3 : z, 5); }
    else { O.grilla(G, z, 'horma'); if (!r.piel) O.tubo(G[F - 1], rib, rib > 0.002 ? 0 : 3, rib > 0.002 ? 7 : 5, true); }
  }
  /** Punto de la capellada: `v` de la suela (0) a la boca (1), `a` de −1 a 1 con 0 en la punta. */
  const F1 = U.length - 1, en = (v: number, a: number): P => { const j = Math.max(0, Math.min(F1 - 1e-6, v * F1)), i = (((M + a * M) % C) + C) % C, j0 = Math.floor(j), i0 = Math.floor(i), x = i - i0, y = j - j0, A = U[j0][i0], B = U[j0][(i0 + 1) % C], D1 = U[j0 + 1][(i0 + 1) % C], E1 = U[j0 + 1][i0], p = x >= y ? suma(suma(A, suma(B, A, -1), x), suma(D1, B, -1), y) : suma(suma(A, suma(E1, A, -1), y), suma(D1, E1, -1), x); return v > 1 ? [p[0], p[1], p[2] + (v - 1) * 0.1] : p; };
  const N = (v: number, a: number): P => { const d = 0.03, x = uni(cruz(suma(en(v, a + d), en(v, a - d), -1), suma(en(Math.min(1, v + d), a), en(Math.max(0, v - d), a), -1))), h = K.normal(en(v, a)); return x[0] * h[0] + x[1] * h[1] + x[2] * h[2] < 0 ? [-x[0], -x[1], -x[2]] : x; }, sobre = (v: number, a: number, h: number): P => suma(en(v, a), N(v, a), h), vb = F1 > 0 ? filaB / F1 : 1;
  /** Pieza encimada: relieve de `h` con el canto cosido hacia abajo. */
  const parche = (f: (x: number, y: number) => Q, nx: number, ny: number, h: number, zona: Zona, panza = 0) => O.grilla(Array.from({ length: ny + 3 }, (_, j) => Array.from({ length: nx + 3 }, (_, i) => { const x = Math.max(0, Math.min(1, (i - 1) / nx)), y = Math.max(0, Math.min(1, (j - 1) / ny)), [v, a] = f(x, y), or = i === 0 || j === 0 || i === nx + 2 || j === ny + 2; return sobre(v, a, or ? -0.0006 : h + panza * Math.sin(Math.PI * x)); })), zona, 'horma', false);
  /** Fila del medio que está a esa distancia de la punta, en milímetros de recorrido. */
  const largoMedio = (d: number): number => { let l = 0; for (let k = 1; k <= 60; k++) { l += Math.hypot(...suma(en(k / 60, 0), en((k - 1) / 60, 0), -1)); if (l > d * mm) return k / 60; } return 1; };
  if (cp) {
    if (r.puntera) { const w = r.puntera.ancho ?? 0.36, v = largoMedio(r.puntera.largo); parche((x, y) => { const a = 2 * x - 1; return [0.02 + (v - 0.02) * Math.sqrt(Math.max(0, 1 - a * a * 0.94)) * y, a * w]; }, 36, 18, 0.0021, r.puntera.zona ?? 2); }
    if (r.mocasin) { const v0 = largoMedio(r.mocasin.largo), w = r.mocasin.ancho; O.tubo(Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * 2 - 1; return sobre(mez(vb * 0.94, v0, Math.sqrt(Math.max(0, 1 - a * a))), a * w, 0.0006); }), 0.0021, 3, 6); }
    if (r.contrafuerte) { const w = r.contrafuerte.ancho, v = r.contrafuerte.alto; parche((x, y) => { const a = 2 * x - 1; return [0.02 + (v * (1 - 0.55 * a * a) - 0.02) * y, 1 + a * w]; }, 16, 8, 0.0012, r.contrafuerte.zona ?? 3); }
    if (r.banda) { const b = r.banda; for (const q of [1, -1]) parche((x, y) => [mez(0.02, b.v ?? vb * 0.97, y), q * mez(b.desde, b.hasta, x)], 12, 12, 0.0012, b.zona ?? 2); }
    const co = r.cordones, wc = co?.ancho ?? 0.1, v0 = co ? mez(0, 1, co.desde) : 0, v1 = co ? co.hasta : 0;
    if (r.lengueta) { const L = r.lengueta, h = 0.0012, vt = 1 + L.alto / 100, w = L.ancho ?? wc * 1.05; const va = co ? v0 - 0.03 : vb * 0.7; O.grilla(Array.from({ length: 13 }, (_, j) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 2 - 1, v = mez(va, vt, j / 12), o = i === 0 || i === 8 || j === 0; const p = sobre(v, a * w, o ? -0.0004 : h + (L.gorda ?? 0) * mm * (1 - a * a) * st((v - 0.6) / 0.4)); return v > 1 ? suma(p, [0.35, 0, 0], (v - 1) * 0.1) : p; })), L.zona ?? 3, 'horma', false); }
    if (r.ojalera) for (const q of [1, -1]) parche((x, y) => [mez(v0 - 0.02, Math.min(0.985, v1 + 0.03), y), q * mez(wc, wc + r.ojalera!.ancho, x)], 3, 10, 0.0011, r.ojalera.zona ?? 3);
    if (co) { const gz = co.gordos ? 0.0024 : 0.0016, f = Array.from({ length: co.filas }, (_, k) => mez(v0, v1, k / (co.filas - 1))), hh = 0.0014 + (r.lengueta?.gorda ?? 0) * mm * 0.5, w = wc * 1.25;
      f.forEach((v, k) => { const l = (a: number, b: number, s: number) => Array.from({ length: 6 }, (_, i) => { const t = i / 5, x = 2 * t - 1; return sobre(mez(a, b, t), x * w * s, gz * 0.7 + (hh + (s > 0 ? gz : 0)) * (1 - x * x)); }); if (k === co.filas - 1) O.tubo(l(v, v, 1), gz, 2, 4, false, 0.7); else for (const s of [1, -1]) O.tubo(l(v, f[k + 1], s), gz, 2, 4, false, 0.7); });
      if (co.mono !== false) { const p0 = sobre(v1, 0, hh + gz * 2), n = N(v1, 0); for (const s of [1, -1]) { O.tubo(Array.from({ length: 10 }, (_, i) => { const t = (i / 9) * 2 * Math.PI, q = Math.sin(t / 2); return K.sacar([p0[0] + n[0] * 0.006 * q + 0.004 * Math.sin(t), p0[1] + 0.026 * q * s, p0[2] + n[2] * 0.004 * q + Math.sin(t) * 0.005 - 0.009 * q], 0.005); }), gz * 0.95, 2, 4); O.tubo(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return K.sacar([p0[0] + 0.012 * t, p0[1] + 0.018 * s * t, p0[2] - 0.036 * t ** 1.3], 0.0055); }), gz * 0.95, 2, 4); } } }
    for (const t of r.antifaz ?? []) { parche((x, y) => [mez(t.v[0], t.v[1], y), (2 * x - 1) * t.ancho], 24, 3, 0.0019, t.zona ?? 2); if (t.hebilla) { const v = (t.v[0] + t.v[1]) / 2, a = t.ancho * 0.62; hebilla(sobre(v, a, 0.001), N(v, a), uni(suma(en(v, a + 0.05), en(v, a - 0.05), -1)), 0.016); } }
    if (r.elastico) for (const q of [1, -1]) parche((x, y) => { const k = 2 * x - 1; return [mez(r.elastico!.desde, 0.995, y), q * (0.6 + k * r.elastico!.ancho * mez(0.35, 1, st(y * 1.5)))]; }, 6, 8, 0.0007, 2);
    if (r.cierre) { const a = { adentro: -0.6, afuera: 0.6, atras: 1, frente: 0 }[r.cierre], va = r.cierre === 'frente' ? vb * 0.75 : r.cierre === 'atras' ? 0.2 : vb * 0.8, l = Array.from({ length: 24 }, (_, i) => sobre(mez(va, 0.99, i / 23), a, 0.0009)); O.cinta(l, 0.007, 0.0008, 4); O.tubo(l.map((p) => suma(p, K.normal(p), 0.0011)), 0.0013, 2, 4); const p = l[21]; O.tubo([0, 1, 2, 3].map((i) => suma([p[0], p[1], p[2] - 0.004 * i], K.normal(p), 0.004)), 0.0016, 2, 5); }
    if (r.tirador) O.tubo(Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI, p = en(0.97, 1); return [p[0] - 0.0028 - 0.004 * Math.sin(t), p[1], p[2] - 0.012 + 0.012 * (1 - Math.cos(t))] as P; }), 0.0028, 2, 5);
    if (r.piel) O.tubo(repartir(U[F1], 48, true).map((p, i) => suma(suma(p, K.normal(p), r.piel! * mm * 0.35), [0, 0, 1], (Math.sin(i * 5.1) + Math.sin(i * 2.7)) * r.piel! * mm * 0.09)), (t) => r.piel! * mm * (1 + 0.12 * Math.sin(t * 160)), 2, 8, true);
    if (r.agujeros) for (const [v, a] of [[0.42, 0], [0.42, 0.16], [0.42, -0.16], [0.58, 0.08], [0.58, -0.08], [0.58, 0.25], [0.58, -0.25], [0.73, 0], [0.73, 0.18], [0.73, -0.18], [0.3, 0.09], [0.3, -0.09]].slice(0, r.agujeros) as Q[]) { const p = sobre(v, a, 0.0005), n = N(v, a), x = uni(cruz(n, [0, 1, 0])), y = cruz(n, x); O.grilla([0.0044, 0.0001].map((R) => Array.from({ length: 10 }, (_, i) => suma(suma(p, x, Math.cos(i * 0.628) * R), y, Math.sin(i * 0.628) * R))), 4, 'horma'); }
    const moñito = (v: number, a: number, L: number, z: Zona) => { const p = sobre(v, a, 0.003), n = N(v, a); for (const s of [1, -1]) O.grilla(Array.from({ length: 8 }, (_, i) => { const t = i / 7, w = L * mez(0.12, 0.42, Math.sin(t * Math.PI * 0.8)), h = Math.sin(Math.PI * t) * L * 0.2; return Array.from({ length: 8 }, (_, k) => { const b = (k / 8) * 2 * Math.PI, q: P = [p[0] + Math.cos(b) * w, p[1] + s * t * L, p[2]]; return suma(K.pegar(q, 0.003), n, h * 0.4 + Math.sin(b) * h * 0.6 + 0.0004 * Math.sin(b)); }); }), z, 'eje'); O.tubo([-1, -0.5, 0, 0.5, 1].map((k) => suma(p, [k * L * 0.16, 0, 0])), L * 0.15, z, 6, false, 0.9); };
    if (r.mono) moñito(vb * 0.93, 0, r.mono * mm, 2);
    if (r.borlas) for (const s of [1, -1]) { const p = sobre(vb * 0.88, 0, 0.004), l = [0, 1, 2, 3, 4].map((i) => K.sacar([p[0] + 0.005 * i, p[1] + s * 0.0034 * i, p[2] - 0.002 * i], 0.0048)); O.tubo(l, (t) => mez(0.0016, 0.0046, st(t * 1.6)), 2, 7); }
    if (r.flecos) { const w = 0.75; O.grilla([0, 1, 2, 3].map((j) => Array.from({ length: 49 }, (_, i) => { const a = ((i / 48) * 2 - 1) * w + 1, p = sobre(0.95, a, 0.0015 + j * 0.0012); return [p[0], p[1], p[2] - (r.flecos! * mm * j * (i % 2 ? 0.55 : 1)) / 3] as P; })), 3, 'horma', false); }
  }
  // ---- Tiras ----
  const enc = cp ? (cp.e ?? 2) * mm + 0.0022 : 0.0012, corte = (s: number, dy: number, e: number, desde = 0.002): P[] => { const k = K.H.filter((p) => Math.abs(p[0] - s - (p[2] - 0.02) * dy) < 0.006 && p[0] > 0.024 && p[2] < 0.1).map((p): Q => [p[1], p[2]]); if (k.length < 3) return []; const l = repartir(agrandar(cascara(k), e), 200, true), b = l.reduce((m, p, i) => (p[1] < l[m][1] ? i : m), 0), h = [...l.slice(b), ...l.slice(0, b)].filter((p) => p[1] > desde); return repartir(h, 21).map((p): P => [s + (p[1] - 0.02) * dy, p[0], p[1]]); };
  for (const t of r.tiras ?? []) {
    const w = t.ancho * mm, dy = t.dy ?? 0, z = t.zona ?? 0, nf = Math.max(2, Math.round(w / 0.009)), gz = (t.gorda ?? 1.6) * mm, G = Array.from({ length: nf + 1 }, (_, k) => corte(t.s * mm + (k / nf - 0.5) * w, dy, enc, cp && cp.costado < 40 ? cp.costado * mm * 0.75 : -0.002)); if (G.some((l) => !l.length)) continue;
    // De costado a costado, con espesor: baja por los cantos hasta la suela
    const nor = G.map((l) => l.map((_, i) => { const a = l[Math.min(20, i + 1)], b = l[Math.max(0, i - 1)], d = [a[1] - b[1], a[2] - b[2]], L = Math.hypot(d[0], d[1]) || 1; return [0, d[1] / L, -d[0] / L] as P; }));  const R = (k: number, h: number) => G[k].map((p, i) => suma(p, nor[k][i], h)); O.grilla([R(0, -0.0008), R(0, gz * 0.7), ...G.map((_, k) => R(k, gz)), R(nf, gz * 0.7), R(nf, -0.0008)], z, 'horma', false); if (t.hebilla) { const m = G[Math.floor(nf / 2)], i = m[3][1] > m[17][1] ? 7 : 13; hebilla(suma(m[i], nor[Math.floor(nf / 2)][i], gz * 0.8), nor[Math.floor(nf / 2)][i], uni(suma(m[i + 1], m[i - 1], -1)), Math.min(w, 0.02) * 1.05); }
  }
  for (const t of r.pulseras ?? []) { const y = t.y * mm, l0 = vuelta(agrandar(K.pierna(y), r.cana ? 0 : 0.0014)), w = t.ancho * mm, l = l0.map((p, i): P => { const h = y + (t.baja ?? 0) * mm * (lejos(i) - 0.5), q: P = [p[0], p[1], h]; if (U.length && r.cana) { const c0 = U.reduce((b, f) => (Math.abs(f[i][2] - h) < Math.abs(b[i][2] - h) ? f : b)); return [c0[i][0], c0[i][1], h]; } return y < 0.12 ? K.pegar(q, 0.0014) : q; }); let q = [...l, l[0]]; for (let v = 0; v < 2; v++) q = q.map((p, i) => entre(p, entre(q[(i + C - 1) % C], q[(i + 1) % C], 0.5), 0.5)); q[C] = q[0]; const n = q.map((_, i) => { const a = q[(i + 1) % C], b = q[(i + C - 1) % C], d = suma(a, b, -1); const m = uni([d[1], -d[0], 0]), o = suma(q[i], q[(i + M) % C], -1); return m[0] * o[0] + m[1] * o[1] < 0 ? ([-m[0], -m[1], 0] as P) : m; }); O.cinta(q, w, 0.0018, t.zona ?? 0, n); if (t.hebilla) hebilla(q[16], n[16], uni(suma(q[17], q[15], -1)), Math.min(w, 0.022) * 1.05); }
  if (r.talonera) { const T = r.talonera, y = T.y * mm, l = vuelta(agrandar(K.pierna(y), 0.0014)), s2 = (T.s ?? 40) * mm, a: P[] = []; for (let i = -M; i <= M; i++) { const p = l[((i % C) + C) % C]; if (p[0] < Math.min(0.012, s2 - 0.034)) a.push([p[0], p[1], y - (p[0] - l[0][0]) * 0.12]); } const punta = (q: number): P => { const c0 = pl.filter((p) => Math.abs(p[0] - s2) < 0.01 && p[1] * q > 0); return [s2, c0.reduce((s, p) => s + p[1], 0) / c0.length - q * 0.003, r.capellada ? cp!.costado * mm * 0.6 : 0.001]; }, z = [...a], A = repartir([...[0, 0.33, 0.66].map((t) => entre(punta(z[0][1] > 0 ? 1 : -1), z[0], t)), ...z, ...[0.34, 0.67, 1].map((t) => entre(z[z.length - 1], punta(z[z.length - 1][1] > 0 ? 1 : -1), t))], 40); let q = A.map((p, i) => (i && i < 39 ? K.pegar(p, 0.0016) : p)); for (let v = 0; v < 4; v++) q = q.map((p, i) => (i && i < 39 ? K.sacar(entre(p, entre(q[i - 1], q[i + 1], 0.5), 0.5), 0.0014) : p)); O.cinta(q, T.ancho * mm, 0.0017, T.zona ?? 0); }
  if (r.centro) { const T = r.centro, y1 = T.y * mm, l: P[] = Array.from({ length: 26 }, (_, i) => { const t = i / 25; const sA = T.s * mm; if (t < 0.45) { const s = mez(sA, 0.045, t / 0.45), k = K.H.filter((p) => Math.abs(p[0] - s) < 0.006 && Math.abs(p[1] + 0.004) < 0.012 && p[2] < 0.115); return [s, -0.004, k.length ? Math.max(...k.map((p) => p[2])) : 0.05]; } const y = mez(0.075, y1, (t - 0.45) / 0.55), h = K.pierna(y); return [Math.max(...h.map((p) => p[0])), 0, y]; }); let q = l; for (let v = 0; v < 5; v++) q = q.map((p, i) => (i && i < 25 ? entre(p, entre(q[i - 1], q[i + 1], 0.5), 0.5) : p)); q = q.map((p) => K.pegar(p, 0.0014)); for (let v = 0; v < 2; v++) q = q.map((p, i) => (i && i < 25 ? entre(p, entre(q[i - 1], q[i + 1], 0.5), 0.5) : p)); O.cinta(repartir(q, 30), T.ancho * mm, 0.0017, T.zona ?? 0); }
  if (r.dedo) { // hueco entre el dedo gordo y el segundo: donde el pie es más bajo a esa altura
    const S0 = K.bola + 0.02, k = K.nube.filter((p) => Math.abs(p[0] - S0 - 0.01) < 0.004 && p[2] > 0.004 && p[2] < 0.06); let u0 = -0.015, m = 9; for (let u = -0.028; u < -0.002; u += 0.002) { const y = Math.max(0, ...k.filter((p) => Math.abs(p[1] - u) < 0.003).map((p) => p[2])); if (y < m) { m = y; u0 = u; } }
    O.tubo([[S0 + 0.01, u0, -0.001], [S0 + 0.008, u0, 0.01], [S0 + 0.002, u0, 0.021]], 0.0026, 0, 6); }
  return { pie: K, l: O.l };
}
/** Une las partes, arma el otro pie y ata cada punto al triángulo de piel más cercano. */
export function calzar(r: RecetaZapato, c: Cuerpo): Zapato {
  const { pie, l } = trozos(r, c), mapa: number[] = [], U: number[] = [], Pn: number[] = [], tri: number[] = [], Z: number[] = [], id = new Map<string, number>(), V: P[] = [];
  for (const e of [1, -1]) for (const { p, t, uv, zona } of l) { const b = mapa.length; p.forEach((q, i) => { const w = pie.al(q); w[0] *= e; const k = `${Math.round(w[0] * 2e4)},${Math.round(w[1] * 2e4)},${Math.round(w[2] * 2e4)}`; let v = id.get(k); if (v === undefined) { v = V.length; id.set(k, v); V.push(w); } mapa.push(v); U.push(uv[i][0] + 0.5, uv[i][1]); Pn.push(uv[i][0] * e, uv[i][1]); Z.push(zona); }); for (let k = 0; k < t.length; k += 3) { const [x, y, z] = e > 0 ? [t[k], t[k + 1], t[k + 2]] : [t[k], t[k + 2], t[k + 1]], [a, d, f] = [mapa[b + x], mapa[b + y], mapa[b + z]]; if (a !== d && d !== f && a !== f) tri.push(b + x, b + y, b + z); } }
  const n = V.length, ref = new Uint16Array(n * 3), w = new Float32Array(n * 3), d = new Float32Array(n * 3), B = c.base;
  // Los de la izquierda copian a los de la derecha en espejo: cada pie usa su propia piel
  const izq = new Map<string, number>(); for (let i = 0; i < NB; i++) if (B[i * 3] < 0 && B[i * 3 + 1] < 0.9) izq.set(`${Math.round(-B[i * 3] * 2e3)},${Math.round(B[i * 3 + 1] * 2e3)},${Math.round(B[i * 3 + 2] * 2e3)}`, i);
  const espejo = (v: number): number => { const x = Math.round(B[v * 3] * 2e3), y = Math.round(B[v * 3 + 1] * 2e3), z = Math.round(B[v * 3 + 2] * 2e3); for (let r0 = 0; r0 < 2; r0++) for (let a = -r0; a <= r0; a++) for (let b = -r0; b <= r0; b++) for (let f = -r0; f <= r0; f++) { const k = izq.get(`${x + a},${y + b},${z + f}`); if (k !== undefined) return k; } return -1; }, ESP = new Map<number, number>();
  for (let i = 0; i < n; i++) { const q = V[i], e = q[0] < 0 ? -1 : 1, p: P = [q[0] * e, q[1], q[2]]; let R = pie.triangulo(pie.ancla(p)); const at = (v: number): P => [B[v * 3], B[v * 3 + 1], B[v * 3 + 2]], [A, b, f] = R.map(at), e1 = suma(b, A, -1), e2 = suma(f, A, -1), o = suma(p, A, -1), P0 = (x: P, y: P) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], d11 = P0(e1, e1), d12 = P0(e1, e2), d22 = P0(e2, e2), r1 = P0(o, e1), r2 = P0(o, e2), D = d11 * d22 - d12 * d12, y = (d22 * r1 - d12 * r2) / D, z = (d11 * r2 - d12 * r1) / D, W = [1 - y - z, y, z].map((x) => Math.max(0, Math.min(1, x))), s = W[0] + W[1] + W[2];
    if (e < 0) R = R.map((v) => { let k = ESP.get(v); if (k === undefined) { k = espejo(v); if (k < 0) k = v; ESP.set(v, k); } return k; }) as typeof R;
    for (let k = 0; k < 3; k++) { ref[i * 3 + k] = R[k]; w[i * 3 + k] = W[k] / s; } for (let k = 0; k < 3; k++) d[i * 3 + k] = (q[k] - R.reduce((a, v, j) => a + w[i * 3 + j] * B[v * 3 + k], 0)) * 10; }
  const campos: Campos = {}, partes: [number, ArrayBufferView][] = []; let largo = 0; for (const [k, x, tipo] of [['ref', ref, 'uint16'], ['w', w, 'float32'], ['d', d, 'float32'], ['uv', Float32Array.from(U), 'float32'], ['pano', Float32Array.from(Pn), 'float32'], ['mapa', Uint16Array.from(mapa), 'uint16'], ['tri', Uint16Array.from(tri), 'uint16']] as const) { campos[k] = { tipo, desde: largo, largo: x.length }; partes.push([largo, x]); largo = Math.ceil((largo + x.byteLength) / 4) * 4; }
  const bin = new ArrayBuffer(largo), X = new Uint8Array(bin); for (const [o, x] of partes) X.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), o);
  const E: IndicePieza['escalas'] = {}; (['x', 'y', 'z'] as const).forEach((j, k) => { const [a, b] = ({ x: [5399, 11998], z: [962, 5320], y: [791, 881] } as const)[j]; E[j] = [a, b, Math.abs(B[a * 3 + k] - B[b * 3 + k]) * 10]; }); return { bin, entrada: { archivo: '', campos, escalas: E, pies: true }, zona: Uint8Array.from(Z) };
}
/** Pose del pie que pide una receta. */ export const poseDe = (r: RecetaZapato) => (r.giro ? { giro: r.giro, punta: r.giro } : undefined);
