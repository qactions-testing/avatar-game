/** Taller de joyas: cuerpos simples (cintas, tubos, cuentas, piedras, placas) que se suman en una sola malla. */
export type V3 = [number, number, number];
export const mas = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const menos = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const por = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const largo = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unir = (a: V3, si: V3 = [0, 1, 0]): V3 => { const l = largo(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [...si]; };
export const mezcla = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Gira `v` alrededor del eje unitario `e`. */
export function girar(v: V3, e: V3, rad: number): V3 { const c = Math.cos(rad), s = Math.sin(rad), d = por(e, v) * (1 - c), x = cruz(e, v); return [v[0] * c + x[0] * s + e[0] * d, v[1] * c + x[1] * s + e[1] * d, v[2] * c + x[2] * s + e[2] * d]; }
/** Lugar y orientación: x a la derecha, y hacia arriba, z hacia afuera. */
export interface Marco { o: V3; x: V3; y: V3; z: V3 }
export const en = (m: Marco, x: number, y: number, z: number): V3 => [m.o[0] + m.x[0] * x + m.y[0] * y + m.z[0] * z, m.o[1] + m.x[1] * x + m.y[1] * y + m.z[1] * z, m.o[2] + m.x[2] * x + m.y[2] * y + m.z[2] * z];
export const correr = (m: Marco, x: number, y: number, z: number): Marco => ({ ...m, o: en(m, x, y, z) });
/** Marco con `z` dado y `y` lo más parecido posible a `arriba`. */
export function marco(o: V3, z: V3, arriba: V3): Marco { let y = mas(arriba, z, -por(arriba, z)); if (largo(y) < 1e-3) y = mas([0, 0, 1], z, -z[2]); y = unir(y); return { o, x: cruz(y, z), y, z }; }

/** Con qué se pinta: color de 0 a 255 y comportamiento de la luz. */
export interface Pintura { color: V3; satinado: number; dureza: number; terciopelo: number; metal: number; trama: number; paso: number; contraste: number; /** De 0 (no se ve) a 1. */ alfa?: number }
/** Hilo: cómo es lo que da la vuelta. */
export type Estilo = { de: 'cinta'; ancho: number; grosor: number } | { de: 'tubo' | 'cadena' | 'cuentas'; r: number };

export class Obra {
  pos: number[] = []; normal: number[] = []; color: number[] = []; brillo: number[] = []; hilo: number[] = []; tri: number[] = [];
  pintura!: Pintura; /** Opacidad de lo que se suma, si no es la del material. */ alfa: number | null = null;
  get vertices(): number { return this.pos.length / 3; }
  /** Suma una malla. Dos caras que forman un ángulo mayor que `canto` (coseno) no comparten la luz. */
  malla(P: V3[], T: number[], canto = 0.75, uv?: number[]): void {
    const n = T.length / 3, N = new Float32Array(n * 3), c = new Uint32Array(P.length + 1); for (const v of T) c[v + 1]++; for (let i = 0; i < P.length; i++) c[i + 1] += c[i]; const p = c.slice(), de = new Uint32Array(T.length);
    for (let t = 0; t < n; t++) { const a = P[T[t * 3]], b = P[T[t * 3 + 1]], d = P[T[t * 3 + 2]], q = cruz(menos(b, a), menos(d, a)); for (let k = 0; k < 3; k++) { N[t * 3 + k] = q[k]; de[p[T[t * 3 + k]]++] = t; } }
    const ya: Map<string, number>[] = [], L = new Float32Array(n); for (let t = 0; t < n; t++) L[t] = Math.hypot(N[t * 3], N[t * 3 + 1], N[t * 3 + 2]) || 1e-12; const { color: C, satinado, dureza, terciopelo, metal, trama, paso, contraste } = this.pintura, alfa = Math.round(255 * (this.alfa ?? this.pintura.alfa ?? 1));
    for (let t = 0; t < n; t++) { if (L[t] < 1e-14) continue; const A = t * 3; for (let k = 0; k < 3; k++) {
      const v = T[A + k]; let x = 0, y = 0, z = 0; for (let j = c[v]; j < c[v + 1]; j++) { const B = de[j] * 3, q = (N[A] * N[B] + N[A + 1] * N[B + 1] + N[A + 2] * N[B + 2]) / L[t] / L[de[j]]; if (q > canto) { x += N[B]; y += N[B + 1]; z += N[B + 2]; } }
      const l = Math.hypot(x, y, z) || 1, m = (ya[v] ??= new Map()), clave = `${((x / l) * 50) | 0},${((y / l) * 50) | 0},${((z / l) * 50) | 0}`; let i = m.get(clave);
      if (i === undefined) { i = this.vertices; m.set(clave, i); this.pos.push(...P[v]); this.normal.push(x / l, y / l, z / l); this.color.push(C[0], C[1], C[2], alfa); this.brillo.push(satinado * 255, dureza * 255, terciopelo * 255, metal * 255); this.hilo.push(uv ? trama : 0, uv ? uv[v * 2] / paso : 0, uv ? uv[v * 2 + 1] / paso : 0, contraste); }
      this.tri.push(i);
    } }
  }
  /** Une anillos de igual cantidad de puntos. `tapas` cierra las puntas. */
  anillos(R: V3[][], cerrado: boolean, tapas = true, canto = 0.75, conUv = false, abierta = false): void {
    const m = R[0].length, P = R.flat(), T: number[] = [], n = R.length; for (let i = 0; i < (cerrado ? n : n - 1); i++) for (let j = 0; j < (abierta ? m - 1 : m); j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = ((i + 1) % n) * m + j, d = ((i + 1) % n) * m + ((j + 1) % m); T.push(a, b, d, a, d, c); }
    if (!cerrado && tapas) for (const [i, s] of [[0, 1], [n - 1, 0]]) { const o = P.length; P.push(R[i].reduce((a, b) => mas(a, b, 1 / m), [0, 0, 0] as V3)); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); if (s) T.push(o, b, a); else T.push(o, a, b); } }
    let uv: number[] | undefined; if (conUv) { uv = []; let u = 0; for (let i = 0; i < n; i++) { if (i) u += largo(menos(R[i][0], R[i - 1][0])); let v = 0; for (let j = 0; j < m; j++) { uv.push(u, v); v += largo(menos(R[i][(j + 1) % m], R[i][j])); } } while (uv.length < P.length * 2) uv.push(u, 0); }
    this.malla(P, T, canto, uv);
  }
  /** Lleva una sección (x a lo ancho, y hacia afuera) a lo largo de una línea. */
  barrido(P: V3[], N: V3[], cerrado: boolean, seccion: (i: number) => [number, number][], canto = 0.75, conUv = false): void { this.anillos(P.map((p, i) => { const { n, a } = ejes(P, N, i, cerrado); return seccion(i).map(([x, y]) => mas(mas(p, a, x), n, y)); }), cerrado, true, canto, conUv); }
  /** Línea convertida en cinta, tubo, cadena o cuentas. Las cuentas y eslabones se reparten para que la vuelta cierre justo. */
  hilar(P: V3[], N: V3[], cerrado: boolean, e: Estilo): void {
    if (e.de === 'cinta') { const s = redondeada(e.ancho / 2, e.grosor / 2, Math.min(e.ancho, e.grosor) * 0.3, 1); this.barrido(P, N, cerrado, () => s, 0.7, true); return; }
    if (e.de === 'tubo') { const s = circulo(8).map(([x, y]) => [x * e.r, y * e.r] as [number, number]); this.barrido(P, N, cerrado, () => s); return; }
    const total = medir(P, cerrado);
    if (e.de === 'cuentas') { const n = Math.max(1, Math.round(total / (e.r * 2.04))); for (const { p, n: z } of repartir(P, N, cerrado, n)) this.esfera({ ...marco(p, z, [0, 1, 0]) }, [e.r, e.r, e.r], 7, 5); return; }
    // Eslabones: uno acostado y uno de canto
    const paso = e.r * 3.1, n = Math.max(2, Math.round(total / paso / 2) * 2), k = (total / n / paso) || 1;
    for (const [i, { p, n: z, t }] of repartir(P, N, cerrado, n).entries()) { const x = t, y0 = cruz(z, x), y = i % 2 ? z : y0, zz = i % 2 ? y0 : z; this.eslabon({ o: p, x, y, z: zz }, e.r * 2.25 * k, e.r * 1.25, e.r * 0.42); }
  }
  eslabon(m: Marco, a: number, b: number, r: number): void { const n = 8, P: V3[] = [], N: V3[] = []; for (let i = 0; i < n; i++) { const g = (i / n) * 2 * Math.PI; P.push(en(m, Math.cos(g) * a, Math.sin(g) * b, 0)); N.push(m.z); } const s: [number, number][] = [[r, 0], [0, r], [-r, 0], [0, -r]]; this.barrido(P, N, true, () => s, 0.2); }
  esfera(m: Marco, r: V3, a = 10, b = 7, canto = 0.3): void {
    const P: V3[] = [en(m, 0, r[1], 0)], T: number[] = []; for (let j = 1; j < b; j++) for (let i = 0; i < a; i++) { const f = (j / b) * Math.PI, g = (i / a) * 2 * Math.PI; P.push(en(m, Math.sin(f) * Math.cos(g) * r[0], Math.cos(f) * r[1], -Math.sin(f) * Math.sin(g) * r[2])); } P.push(en(m, 0, -r[1], 0)); const u = P.length - 1, q = (j: number, i: number) => 1 + (j - 1) * a + (i % a);
    for (let i = 0; i < a; i++) { T.push(0, q(1, i), q(1, i + 1), u, q(b - 1, i + 1), q(b - 1, i)); for (let j = 1; j < b - 1; j++) T.push(q(j, i), q(j + 1, i), q(j + 1, i + 1), q(j, i), q(j + 1, i + 1), q(j, i + 1)); } this.malla(P, T, canto);
  }
  /** Aro o arco en el plano (x, y) del marco. De `desde` a `hasta`, en vueltas. */
  aro(m: Marco, R: number, r: number, n = 28, desde = 0, hasta = 1, lados = 8): void { const lleno = hasta - desde > 0.999, k = Math.max(3, Math.round(n * (hasta - desde))), P: V3[] = [], N: V3[] = []; for (let i = 0; i < (lleno ? k : k + 1); i++) { const g = (desde + ((hasta - desde) * i) / k) * 2 * Math.PI, x = Math.cos(g), y = Math.sin(g); P.push(en(m, x * R, y * R, 0)); N.push(unir(menos(en(m, x, y, 0), m.o))); } const s = circulo(lados).map(([x, y]) => [x * r, y * r] as [number, number]); this.barrido(P, N, lleno, () => s); }
  /** Piedra tallada: corona con facetas y pabellón hacia adentro. */
  gema(m: Marco, r: number, ry = r, n = 8): void { const nivel = (k: number, z: number, g0: number) => Array.from({ length: n }, (_, i): V3 => { const g = ((i + g0) / n) * 2 * Math.PI; return en(m, Math.cos(g) * r * k, Math.sin(g) * ry * k, z * r); }); const P = [...nivel(0.6, 0.62, 0), ...nivel(1, 0.26, 0.5), ...nivel(1, 0.14, 0.5), en(m, 0, 0, 0.62 * r), en(m, 0, 0, -0.5 * r)], T: number[] = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = i, b = j, c = n + i, d = n + j, e = 2 * n + i, f = 2 * n + j; T.push(3 * n, a, b, a, c, b, b, c, d, c, e, f, c, f, d, 3 * n + 1, f, e); } this.malla(P, T, 0.985); }
  /** Lámina con el contorno dado (se ve entero desde su centro), con canto biselado. Va de z = 0 a z = `alto`. */
  placa(m: Marco, borde: [number, number][], alto: number, bisel = alto * 0.3, combado = 0): void {
    const c = borde.reduce((s, [x, y]) => [s[0] + x / borde.length, s[1] + y / borde.length], [0, 0]), radio = Math.max(...borde.map(([x, y]) => Math.hypot(x - c[0], y - c[1]))), capa = (z: number, d: number) => borde.map(([x, y]): V3 => { const k = 1 - d / Math.max(1e-6, Math.hypot(x - c[0], y - c[1])); return en(m, c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, z); });
    const R = [capa(0, bisel), capa(bisel, 0), capa(alto - bisel, 0), capa(alto, bisel)]; if (combado) R.push(capa(alto + combado * 0.75, radio * 0.5)); this.anillos(R, false, false, 0.8); const n = borde.length, P = [...R[0], ...R[R.length - 1], en(m, c[0], c[1], 0), en(m, c[0], c[1], alto + combado)], T: number[] = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push(2 * n, j, i, 2 * n + 1, n + i, n + j); } this.malla(P, T, 0.8);
  }
}
export const circulo = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI), Math.sin((i / n) * 2 * Math.PI)]);
/** Contorno de un rectángulo de esquinas redondas, en sentido antihorario. */
export function redondeada(a: number, b: number, r: number, n = 4): [number, number][] { const s: [number, number][] = []; r = Math.min(r, a, b); for (const [sx, sy, g0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const g = ((g0 + i / n) * Math.PI) / 2; s.push([sx * (a - r) + Math.cos(g) * r, sy * (b - r) + Math.sin(g) * r]); } return s; }
export const corazon = (r: number): [number, number][] => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * Math.PI + 0.01; return [(-r * 16 * -(Math.sin(t) ** 3)) / 16, (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16] as [number, number]; }).reverse();
export const estrella = (r: number, n = 5): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const g = Math.PI / 2 + (i / n) * Math.PI, k = i % 2 ? r * 0.45 : r; return [Math.cos(g) * k, Math.sin(g) * k]; });
export const gota = (r: number): [number, number][] => Array.from({ length: 20 }, (_, i) => { const g = (i / 20) * 2 * Math.PI - Math.PI / 2, y = Math.sin(g), k = y > 0 ? 1 - y * 0.55 : 1; return [Math.cos(g) * r * 0.72 * k, y * r * (y > 0 ? 1.35 : 0.85)]; });

export function ejes(P: V3[], N: V3[], i: number, cerrado: boolean): { t: V3; n: V3; a: V3 } { const u = P.length, p = P[cerrado ? (i + u - 1) % u : Math.max(0, i - 1)], q = P[cerrado ? (i + 1) % u : Math.min(u - 1, i + 1)], t = unir(menos(q, p)), n = unir(mas(N[i], t, -por(N[i], t))); return { t, n, a: cruz(n, t) }; }
export function medir(P: V3[], cerrado: boolean): number { let l = 0; for (let i = 1; i < P.length; i++) l += largo(menos(P[i], P[i - 1])); return cerrado ? l + largo(menos(P[0], P[P.length - 1])) : l; }
/** `n` lugares a igual distancia sobre la línea. */
export function repartir(P: V3[], N: V3[], cerrado: boolean, n: number): { p: V3; n: V3; t: V3 }[] {
  const total = medir(P, cerrado), paso = total / (cerrado ? n : Math.max(1, n - 1)), r: { p: V3; n: V3; t: V3 }[] = []; let i = 0, hecho = 0, u = P.length; const tramo = (k: number) => largo(menos(P[(k + 1) % u], P[k]));
  let l = tramo(0); for (let k = 0; k < n; k++) { const d = Math.min(k * paso, total - 1e-9); while (hecho + l < d && i < u - (cerrado ? 1 : 2)) { hecho += l; l = tramo(++i); } const w = Math.max(0, Math.min(1, (d - hecho) / (l || 1))), j = (i + 1) % u; r.push({ p: mezcla(P[i], P[j], w), n: unir(mezcla(N[i], N[j], w)), t: unir(menos(P[j], P[i])) }); }
  return r;
}
