import { Grilla } from '../../cuerpo/grilla.ts';
import type { Maniqui } from '../../marcas/adaptar.ts';

export type P3 = [number, number, number];
export const suave = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a || 1e-9))); return t * t * (3 - 2 * t); };
export const resta = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mas = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cruz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const uni = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Tela sobre el cuerpo base: se corta con curvas, se subdivide y se le cosen piezas. */
export class Pano {
  /** Posición. */ p: number[] = []; /** Peso del brazo (0 a 1). */ b: number[] = []; /** Metros desde el hombro, a lo largo del brazo. */ s: number[] = []; /** 0 cuerpo de la prenda, 1 detalle. */ z: number[] = []; /** Dibujo propio del molde, si trae. */ u: number[] = []; /** De qué corte viene cada orilla. */ m: number[] = [];
  tri: number[] = []; /** Partes de otra tela dentro del mismo paño: dónde y qué tono (1 detalle, 0,3 igual con costura). */ partes: { f: (q: P3, b: number, s: number) => number; z: number }[] = []; /** Hasta qué triángulo valen las partes. */ hasta = 0; /** Puntos propios que se cosen a puntos de la tela de abajo. */ cosido: [number, number][] = [];
  get n(): number { return this.b.length; }
  en(i: number): P3 { return [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]; }
  poner(i: number, q: P3): void { this.p[i * 3] = q[0]; this.p[i * 3 + 1] = q[1]; this.p[i * 3 + 2] = q[2]; }
  nuevo(q: P3, b = 0, s = 0, z = 0, u = -1, v = -1, marca = 0): number { this.p.push(q[0], q[1], q[2]); this.b.push(b); this.s.push(s); this.z.push(z); this.u.push(u, v); this.m.push(marca); return this.n - 1; }
  private entre(i: number, j: number, t: number): number { const m = (a: number[], k = 1, o = 0) => a[i * k + o] * (1 - t) + a[j * k + o] * t; return this.nuevo([m(this.p, 3), m(this.p, 3, 1), m(this.p, 3, 2)], m(this.b), m(this.s), this.z[i], m(this.u, 2), m(this.u, 2, 1), this.m[i] === this.m[j] ? this.m[i] : 0); }

  /** Se queda con la parte donde `f` es positiva; el borde sigue la curva f = 0 y no la malla. */
  cortar(f: (i: number) => number, marca = 0): this {
    const F = Array.from({ length: this.n }, (_, i) => f(i)), T = this.tri; if (!F.some((v) => v < 0)) return this;
    // Lo que cae casi sobre un punto lo corre hasta la curva: así no quedan astillas
    const corrido = new Set<number>(), arista = (a: number, b: number) => { if (F[a] * F[b] >= 0) return; const t = F[a] / (F[a] - F[b]), k = t < 0.22 ? a : t > 0.78 ? b : -1; if (k < 0 || corrido.has(k)) return; const [x, y] = [this.en(a), this.en(b)]; corrido.add(k); this.poner(k, [0, 1, 2].map((q) => x[q] * (1 - t) + y[q] * t) as P3); for (const A of [this.b, this.s]) A[k] = A[a] * (1 - t) + A[b] * t; if (this.u[k * 2] >= 0) for (const o of [0, 1]) this.u[k * 2 + o] = this.u[a * 2 + o] * (1 - t) + this.u[b * 2 + o] * t; F[k] = 0; if (marca) this.m[k] = marca; };
    for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) arista(T[t + k], T[t + ((k + 1) % 3)]);
    const medio = new Map<number, number>(), corte = (a: number, b: number) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let n = medio.get(k); if (n === undefined) { n = this.entre(a, b, F[a] / (F[a] - F[b])); F[n] = 0; if (marca) this.m[n] = marca; medio.set(k, n); } return n; }, S: number[] = [];
    for (let t = 0; t < T.length; t += 3) {
      const q = [T[t], T[t + 1], T[t + 2]]; if (!q.some((v) => F[v] > 0)) continue; const r: number[] = []; for (let k = 0; k < 3; k++) { const a = q[k], b = q[(k + 1) % 3]; if (F[a] >= 0) r.push(a); if (F[a] * F[b] < 0) r.push(corte(a, b)); }
      if (r.length === 4 && Math.hypot(...resta(this.en(r[0]), this.en(r[2]))) > Math.hypot(...resta(this.en(r[1]), this.en(r[3])))) S.push(r[0], r[1], r[3], r[1], r[2], r[3]); else for (let k = 1; k < r.length - 1; k++) S.push(r[0], r[k], r[k + 1]);
    }
    this.tri = S; return this.limpiar();
  }
  /** Parte los triángulos por la curva sin sacar nada: a cada lado puede ir otra tela. */
  partir(f: (q: P3, b: number, s: number) => number, z: number, guias: ((q: P3, b: number, s: number) => number)[] = [f]): this { for (const g of guias) this.rayar(g); this.partes.push({ f, z }); return this; }
  private rayar(f: (q: P3, b: number, s: number) => number): void {
    const g = (i: number) => f(this.en(i), this.b[i], this.s[i]), o = this.copia(); const F = Array.from({ length: this.n }, (_, i) => g(i)); if (!F.some((v) => v > 0)) return; const T = this.tri;
    // Se corren los puntos cercanos a la curva, salvo en las orillas
    const fijo = new Set(this.orillas().flat()); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + ((k + 1) % 3)]; if (F[a] * F[b] >= 0) continue; const u = F[a] / (F[a] - F[b]), v = u < 0.5 ? a : b; if (Math.abs(F[v]) > 0.0008 || fijo.has(v)) continue; const x = o.en(a), y = o.en(b); this.poner(v, [0, 1, 2].map((q) => x[q] * (1 - u) + y[q] * u) as P3); F[v] = 0; fijo.add(v); }
    const medio = new Map<number, number>(), S: number[] = []; const corte = (a: number, b: number) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let n = medio.get(k); if (n === undefined) { n = this.entre(a, b, F[a] / (F[a] - F[b])); F[n] = 0; medio.set(k, n); } return n; };
    for (let t = 0; t < T.length; t += 3) { const q = [T[t], T[t + 1], T[t + 2]]; if (!(q.some((v) => F[v] > 0) && q.some((v) => F[v] < 0))) { S.push(...q); continue; } for (const lado of [1, -1]) { const r: number[] = []; for (let k = 0; k < 3; k++) { const a = q[k], b = q[(k + 1) % 3]; if (F[a] * lado >= 0) r.push(a); if (F[a] * F[b] < 0) r.push(corte(a, b)); } for (let k = 1; k < r.length - 1; k++) S.push(r[0], r[k], r[k + 1]); } }
    this.tri = S;
  }
  /** Tono de un triángulo según las partes. */
  tono(t: number): number { let z = Math.max(this.z[this.tri[t]], this.z[this.tri[t + 1]], this.z[this.tri[t + 2]]); if (t < this.hasta) { const [a, b, c] = [this.tri[t], this.tri[t + 1], this.tri[t + 2]], q = [0, 1, 2].map((k) => (this.p[a * 3 + k] + this.p[b * 3 + k] + this.p[c * 3 + k]) / 3) as P3, br = (this.b[a] + this.b[b] + this.b[c]) / 3, s = (this.s[a] + this.s[b] + this.s[c]) / 3; for (const e of this.partes) if (e.f(q, br, s) > 0) z = e.z; } return z; }
  /** Tira los puntos que ya no usa nadie. */
  limpiar(): this {
    const id = new Int32Array(this.n).fill(-1), q: number[] = []; this.tri = this.tri.map((v) => { if (id[v] < 0) { id[v] = q.length; q.push(v); } return id[v]; }); const de = (a: number[], k: number) => q.flatMap((v) => a.slice(v * k, v * k + k)); this.p = de(this.p, 3); this.u = de(this.u, 2); this.b = de(this.b, 1); this.s = de(this.s, 1); this.z = de(this.z, 1); this.m = de(this.m, 1); return this;
  }
  /** Se queda solo con los pedazos grandes: un corte puede dejar islitas sueltas. */
  mayor(fraccion = 0.12): this {
    const de = new Int32Array(this.n).map((_, i) => i), r = (i: number): number => { while (de[i] !== i) i = de[i] = de[de[i]]; return i; }, c = new Map<number, number>(); for (let t = 0; t < this.tri.length; t += 3) for (const k of [1, 2]) de[r(this.tri[t + k])] = r(this.tri[t]); for (let t = 0; t < this.tri.length; t += 3) { const k = r(this.tri[t]); c.set(k, (c.get(k) ?? 0) + 1); }
    const m = Math.max(...c.values()) * fraccion; if (![...c.values()].some((v) => v < m)) return this; const S: number[] = []; for (let t = 0; t < this.tri.length; t += 3) if (c.get(r(this.tri[t]))! >= m) S.push(this.tri[t], this.tri[t + 1], this.tri[t + 2]); this.tri = S; return this.limpiar();
  }
  /** Parte las aristas más largas que `max`, que puede depender del lugar. */
  dividir(max: number | ((q: P3) => number), vueltas = 3): this {
    for (let v = 0; v < vueltas; v++) {
      const T = this.tri, S: number[] = [], medio = new Map<number, number>(); let hubo = false;
      const m = (a: number, b: number): number => { const A = this.en(a), B = this.en(b), l = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), x = typeof max === 'number' ? max : max([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]); if (l <= x) return -1; hubo = true; const k = a < b ? a * 1e6 + b : b * 1e6 + a; let n = medio.get(k); if (n === undefined) medio.set(k, (n = this.entre(a, b, 0.5))); return n; };
      for (let t = 0; t < T.length; t += 3) { let q = [T[t], T[t + 1], T[t + 2]], e = [m(q[0], q[1]), m(q[1], q[2]), m(q[2], q[0])]; const n = e.filter((x) => x >= 0).length;
        if (!n) S.push(...q); else if (n === 3) S.push(q[0], e[0], e[2], e[0], q[1], e[1], e[2], e[1], q[2], e[0], e[1], e[2]); else { while (n === 1 ? e[0] < 0 : e[2] >= 0) { q = [q[1], q[2], q[0]]; e = [e[1], e[2], e[0]]; } if (n === 1) S.push(q[0], e[0], q[2], e[0], q[1], q[2]); else S.push(q[0], e[0], q[2], e[0], e[1], q[2], e[0], q[1], e[1]); } }
      if (!hubo) break; this.tri = S;
    }
    return this;
  }
  vecinos(): number[][] { const s: Set<number>[] = Array.from({ length: this.n }, () => new Set()), T = this.tri; for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { s[T[t + k]].add(T[t + ((k + 1) % 3)]); s[T[t + ((k + 1) % 3)]].add(T[t + k]); } return s.map((x) => [...x]); }
  /** Orillas, cada una como lista ordenada de puntos con la tela a la izquierda. */
  orillas(): number[][] {
    const sig = new Map<number, number>(), T = this.tri, usa = new Set<number>(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) usa.add(T[t + k] * 1e6 + T[t + ((k + 1) % 3)]);
    for (const e of usa) { const a = Math.floor(e / 1e6), b = e % 1e6; if (!usa.has(b * 1e6 + a)) sig.set(a, b); }
    const r: number[][] = [], visto = new Set<number>(); for (const a of sig.keys()) { if (visto.has(a)) continue; const l: number[] = []; let i: number | undefined = a; while (i !== undefined && !visto.has(i)) { visto.add(i); l.push(i); i = sig.get(i); } if (l.length > 2) r.push(l); } return r;
  }
  /** Tramo de orilla que dejó un corte. Cerrado, vuelve a su primer punto. */
  camino(marca: number): { l: number[]; cerrado: boolean } | null {
    let r: { l: number[]; cerrado: boolean } | null = null; for (const o of this.orillas()) { const si = o.map((v) => this.m[v] === marca), n = o.length; if (si.every(Boolean)) { if (!r || n > r.l.length) r = { l: o, cerrado: true }; continue; } for (let a = 0; a < n; a++) { if (!si[a] || si[(a + n - 1) % n]) continue; let k = 0; while (si[(a + k) % n]) k++; const l = Array.from({ length: k + 2 }, (_, j) => o[(a + j - 1 + n) % n]); if (k > 1 && (!r || l.length > r.l.length)) r = { l, cerrado: false }; } } return r;
  }
  /** Empareja la superficie. Las orillas solo se emparejan entre sí: conservan el corte. */
  suavizar(pasos: number, peso = 0.5, donde?: (i: number) => number): this {
    const V = this.vecinos(), orilla = new Map<number, number[]>(); for (const l of this.orillas()) l.forEach((v, k) => orilla.set(v, [l[(k + l.length - 1) % l.length], l[(k + 1) % l.length]])); const W = donde && Array.from({ length: this.n }, (_, i) => donde(i));
    for (let s = 0; s < pasos; s++) { const q = this.p.slice(); for (let i = 0; i < this.n; i++) { const v = orilla.get(i) ?? V[i], g = v.length, w = peso * (W ? W[i] : 1) * (orilla.has(i) ? 0.6 : 1); if (!g || !w) continue; for (let k = 0; k < 3; k++) { let x = 0; for (const j of v) x += this.p[j * 3 + k]; q[i * 3 + k] += (x / g - q[i * 3 + k]) * w; } } this.p = q; } return this;
  }
  normales(): P3[] {
    const N: P3[] = Array.from({ length: this.n }, () => [0, 0, 0]), T = this.tri; for (let t = 0; t < T.length; t += 3) { const a = this.en(T[t]), x = cruz(resta(this.en(T[t + 1]), a), resta(this.en(T[t + 2]), a)); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) N[T[t + k]][j] += x[j]; } return N.map(uni);
  }
  /** Saca de la piel lo que quedó adentro o demasiado cerca. */
  separar(man: Maniqui, sep: number, vueltas = 2, tipo: 'arriba' | 'abajo' = 'arriba'): this {
    for (let v = 0; v < vueltas; v++) for (let i = 0; i < this.n; i++) { const q = this.en(i), [m, h] = man.cerca(tipo, q[0], q[1], q[2], this.b[i], 0.12); if (m >= 0 && h < sep) this.poner(i, mas(q, man.normal(m) as P3, sep - h)); } return this;
  }
  /** Cose otra tela al lado, sin unir puntos. */
  sumar(o: Pano): this { const d = this.n; this.p.push(...o.p); this.b.push(...o.b); this.s.push(...o.s); this.z.push(...o.z); this.u.push(...o.u); this.m.push(...o.m); const c = new Map(o.cosido); for (const v of o.tri) this.tri.push(c.get(v) ?? v + d); return this; }
  copia(): Pano { const o = new Pano(); o.p = this.p.slice(); o.b = this.b.slice(); o.s = this.s.slice(); o.z = this.z.slice(); o.u = this.u.slice(); o.m = this.m.slice(); o.tri = this.tri.slice(); return o; }

  /** Superficie entre filas de puntos. `cerrada`: la última columna vuelve a la primera. Sin `hueco`, todo tapado. */
  tejer(filas: number[][], cerrada: boolean, hueco?: (f: number, c: number) => boolean): void {
    const m = filas[0].length; for (let f = 0; f + 1 < filas.length; f++) for (let c = 0; c < (cerrada ? m : m - 1); c++) { if (hueco?.(f, c)) continue; const d = (c + 1) % m, [a, b, x, y] = [filas[f][c], filas[f][d], filas[f + 1][c], filas[f + 1][d]]; if ((f + c) % 2) this.tri.push(a, x, b, b, x, y); else this.tri.push(a, x, y, a, y, b); }
  }
  /** Da vuelta los triángulos agregados desde `t0` si miran al revés de lo que dice `afuera`. */
  orientar(t0: number, afuera: (q: P3) => P3): void { let s = 0; const T = this.tri; for (let t = t0; t < T.length; t += 3) { const a = this.en(T[t]), x = cruz(resta(this.en(T[t + 1]), a), resta(this.en(T[t + 2]), a)); s += punto(x, afuera(a)); } if (s < 0) for (let t = t0; t < T.length; t += 3) [T[t + 1], T[t + 2]] = [T[t + 2], T[t + 1]]; }
}

/** Superficie de una tela ya armada, para apoyarle cosas encima. */
export class Apoyo {
  private g = new Grilla(0.03); private N: P3[]; private P: Float32Array;
  constructor(private t: Pano, private filtro?: (i: number) => boolean) { this.N = t.normales(); this.P = Float32Array.from(t.p); if (this.filtro) for (let i = 0; i < t.n; i++) if (!this.filtro(i)) this.P[i * 3] = 9; this.g.armar(this.P, t.n); }
  /** Punto de la tela más cercano (sobre el plano local), su normal y su índice. */
  en(q: P3, radio = 0.2): { q: P3; n: P3; i: number } | null {
    const i = this.g.cercano(q[0], q[1], q[2], radio); if (i < 0) return null;
    // Promedio de vecinos por distancia: el apoyo no salta de un punto a otro
    const c = this.t.en(i), n = this.N[i], d = punto(resta(q, c), n); return { q: mas(q, n, -d), n, i };
  }
}
