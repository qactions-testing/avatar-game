import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import { aristasDe, normales, suavizar, type Vecinos } from '../nucleo/malla.ts';

/** Cómo se puede cortar una prenda. `suelto` y `aprieta`: cuánto cambia en los extremos del calce. */
export interface Corte { /** De dónde cuelga. */ cuelga: 'hombros' | 'cintura'; /** Metros que se separa en oversize. */ suelto: number; /** Fracción de la holgura que se quita en ajustado. */ aprieta: number; /** Holgura con el calce en el medio, de 0 a 1. */ holgura?: number; /** Qué se dobla: mangas, piernas o nada. */ dobla?: 'mangas' | 'piernas'; /** Altura del cinto en el cuerpo base: ahí la prenda queda ceñida con cualquier calce. */ cinto?: number; /** Termina en la ingle: ahí la tela va pegada y no cuelga. */ ingle?: boolean; /** Capa: cae por encima de los brazos y también se apoya en ellos. */ capa?: boolean }
export interface Entalle { /** Altura de la cintura que la tapa, en cada dirección: de ahí para abajo va metida. */ metida?: (x: number, z: number) => number; calce: number; arremangue: number; /** 0 tela blanda, 1 tela dura. */ cuerpoTela: number }
const suave = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a || 1e-9))); return t * t * (3 - 2 * t); };

/** Radio de la prenda alrededor de un eje, por altura y dirección. */
class Perfil {
  static readonly S = 32; private r: Float32Array; private filas: number;
  constructor(private tope: number, bajo: number, private paso: number) { this.filas = Math.max(2, Math.ceil((tope - bajo) / paso) + 2); this.r = new Float32Array(this.filas * Perfil.S); }
  sumar(y: number, a: number, r: number): void { const f = Math.max(0, Math.min(this.filas - 1, Math.round((this.tope - y) / this.paso))), s = Math.round((a / (2 * Math.PI) + 0.5) * Perfil.S) % Perfil.S, i = f * Perfil.S + s; if (r > this.r[i]) this.r[i] = r; }
  /** Rellena los huecos y deja caer la tela en vertical desde lo más saliente. */
  colgar(desde: number, baja = 0): void {
    const S = Perfil.S, r = this.r, F = this.filas;
    for (let f = 0; f < F; f++) { const v = r.slice(f * S, f * S + S); if (!v.some((x) => x > 0)) { if (f) r.copyWithin(f * S, (f - 1) * S, f * S); continue; } for (let s = 0; s < S; s++) if (!v[s]) { let a = 1, b = 1; while (!v[(s + a) % S]) a++; while (!v[(s - b + S * 2) % S]) b++; r[f * S + s] = (v[(s + a) % S] * b + v[(s - b + S * 2) % S] * a) / (a + b); } }
    for (let f = 1; f < F; f++) if (this.tope - f * this.paso < desde) for (let s = 0; s < S; s++) r[f * S + s] = Math.max(r[f * S + s], r[(f - 1) * S + s] - baja * this.paso);
    for (let n = 0; n < 2; n++) for (let f = 0; f < F; f++) { const v = r.slice(f * S, f * S + S); for (let s = 0; s < S; s++) r[f * S + s] = (v[(s + S - 1) % S] + 2 * v[s] + v[(s + 1) % S]) / 4; }
  }
  copiar(): Perfil { const p = Object.create(Perfil.prototype) as Perfil; Object.assign(p, this, { r: this.r.slice() }); return p; }
  /** Una tela no entra en los huecos: en cada altura queda tirante entre lo que sobresale. */
  tensar(): void {
    const S = Perfil.S, c = Array.from({ length: S + 1 }, (_, i) => Math.sin((i / S) * 2 * Math.PI)); for (let f = 0; f < this.filas; f++) { const v = this.r.slice(f * S, f * S + S); for (let s = 0; s < S; s++) { let m = v[s]; for (let a = 1; a < S / 2; a++) for (let b = 1; a + b < S / 2; b++) { const p = v[(s + a) % S], q = v[(s - b + S) % S], x = (p * q * c[a + b]) / (p * c[a] + q * c[b] || 1); if (x > m) m = x; } this.r[f * S + s] = m; } }
  }
  en(y: number, a: number): number {
    const S = Perfil.S, f = Math.max(0, Math.min(this.filas - 1.001, (this.tope - y) / this.paso)), s = (a / (2 * Math.PI) + 0.5) * S, f0 = Math.floor(f), s0 = Math.floor(s), u = f - f0, v = s - s0, g = (i: number, j: number) => this.r[i * S + (j % S)];
    return (1 - u) * ((1 - v) * g(f0, s0) + v * g(f0, s0 + 1)) + u * ((1 - v) * g(f0 + 1, s0) + v * g(f0 + 1, s0 + 1));
  }
}

/** La prenda como la ve un taller: paños en centímetros reales, orillas, mangas, calce y dobladillos. */
export class Molde {
  /** Por vértice con UV: lugar en el paño (metros), como parte del cuerpo y como parte de la manga. */
  readonly tela: Float32Array;
  /** Metros hasta la orilla más cercana y metros pasada la línea de la sisa (negativo: cuerpo de la prenda). */
  readonly orilla: Float32Array; readonly manga: Float32Array; readonly tieneMangas: boolean;
  private n: number; private aristas: Uint16Array; private isla: Uint16Array; private islas = 0; private plano: Float32Array; private plano0: Float32Array; private vecUV: { ini: Uint32Array; lista: Uint16Array }; private largo: Float32Array; private tmp: Float32Array; private nor: Float32Array; private brazo: Float32Array; private pierna: Float32Array;

  constructor(uv: Float32Array, private mapa: Uint16Array, private tri: Uint16Array, private triForma: Uint16Array, private vec: Vecinos, private neutra: Float32Array, private pesos0: Float32Array, borde: Set<number>, c: Cuerpo) {
    const n = (this.n = neutra.length / 3), m = mapa.length; this.tela = new Float32Array(m * 4); this.plano = new Float32Array(m * 2); this.plano0 = new Float32Array(m * 2); this.tmp = new Float32Array(Math.max(m * 2, n * 3)); this.nor = new Float32Array(n * 3);
    this.brazo = new Float32Array(n); this.pierna = new Float32Array(n); for (let i = 0; i < n; i++) { this.brazo[i] = (pesos0[i * 6] + pesos0[i * 6 + 1] + pesos0[i * 6 + 2] + pesos0[i * 6 + 3]) / 255; this.pierna[i] = (pesos0[i * 6 + 4] + pesos0[i * 6 + 5]) / 255; }
    this.aristas = aristasDe(tri).aristas; const { ini, lista } = (this.vecUV = this.armarVecinos(m)); this.largo = new Float32Array(lista.length);
    // Paños: partes de la malla unidas en el despliegue
    this.isla = new Uint16Array(m).fill(65535); for (let i = 0; i < m; i++) if (this.isla[i] === 65535) { const p = [i]; this.isla[i] = this.islas; while (p.length) { const v = p.pop()!; for (let j = ini[v]; j < ini[v + 1]; j++) if (this.isla[lista[j]] === 65535) { this.isla[lista[j]] = this.islas; p.push(lista[j]); } } this.islas++; }
    this.orilla = this.distancias(this.bordes(borde)); this.manga = new Float32Array(n); let max = 0; const A = c.articulaciones(true);
    for (let i = 0; i < n; i++) { const l = neutra[i * 3] >= 0 ? 0 : 1, h = l * 3, k = 6 + l * 3; let e = [A[k] - A[h], A[k + 1] - A[h + 1], A[k + 2] - A[h + 2]]; const d = Math.hypot(...e); e = e.map((x) => x / d); const s = (neutra[i * 3] - A[h]) * e[0] + (neutra[i * 3 + 1] - A[h + 1]) * e[1] + (neutra[i * 3 + 2] - A[h + 2]) * e[2]; this.manga[i] = Math.min(s - 0.005, (this.brazo[i] - 0.4) * 0.12); if (this.brazo[i] > 0.9) max = Math.max(max, s); }
    this.tieneMangas = max > 0.06; if (!this.tieneMangas) this.manga.fill(-1);
    this.plano.set(uv); for (let i = 1; i < m * 2; i += 2) this.plano[i] = 1 - uv[i]; this.desplegar(neutra, 40, true);
  }
  private armarVecinos(m: number): { ini: Uint32Array; lista: Uint16Array } { const A = this.aristas, ini = new Uint32Array(m + 1); for (let i = 0; i < A.length; i++) ini[A[i] + 1]++; for (let i = 0; i < m; i++) ini[i + 1] += ini[i]; const p = ini.slice(), lista = new Uint16Array(A.length); for (let i = 0; i < A.length; i += 2) { lista[p[A[i]]++] = A[i + 1]; lista[p[A[i + 1]]++] = A[i]; } return { ini, lista }; }
  /** Orillas de verdad: los agujeritos sueltos de la malla original no llevan ribete ni costura. */
  private bordes(borde: Set<number>): Set<number> {
    const { ini, lista } = this.vec, p = this.neutra, r = new Set<number>(), vistos = new Set<number>();
    for (const a of borde) { if (vistos.has(a)) continue; const g = [a]; vistos.add(a); const mn = [9, 9, 9], mx = [-9, -9, -9]; for (let q = 0; q < g.length; q++) { const i = g[q]; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[i * 3 + k]); mx[k] = Math.max(mx[k], p[i * 3 + k]); } for (let j = ini[i]; j < ini[i + 1]; j++) if (borde.has(lista[j]) && !vistos.has(lista[j])) { vistos.add(lista[j]); g.push(lista[j]); } } if (Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) > 0.05) for (const i of g) r.add(i); }
    return r;
  }
  private distancias(borde: Set<number>): Float32Array {
    const d = new Float32Array(this.n).fill(1), p = this.neutra, { ini, lista } = this.vec; let f = [...borde]; for (const i of f) d[i] = 0;
    for (let k = 0; k < 12 && f.length; k++) { const s = new Set<number>(); for (const i of f) for (let j = ini[i]; j < ini[i + 1]; j++) { const q = lista[j], l = d[i] + Math.hypot(p[i * 3] - p[q * 3], p[i * 3 + 1] - p[q * 3 + 1], p[i * 3 + 2] - p[q * 3 + 2]); if (l < d[q] - 1e-5) { d[q] = l; s.add(q); } } f = [...s]; }
    return d;
  }

  /** Rehace el paño para que cada hilo mida lo que mide en el cuerpo: el estampado no se estira, entra más tela. */
  desplegar(p: Float32Array, pasos = 36, nuevo = false): void {
    const { mapa, plano: q, isla, tela, tri } = this, { ini, lista } = this.vecUV, m = mapa.length, L = this.largo, K = this.islas;
    for (let i = 0; i < m; i++) { const a = mapa[i] * 3; for (let j = ini[i]; j < ini[i + 1]; j++) { const b = mapa[lista[j]] * 3; L[j] = Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]); } }
    if (nuevo) {
      const r = new Float64Array(K), u = new Float64Array(K), area = new Float64Array(K);
      for (let i = 0; i < m; i++) for (let j = ini[i]; j < ini[i + 1]; j++) { r[isla[i]] += L[j]; u[isla[i]] += Math.hypot(q[i * 2] - q[lista[j] * 2], q[i * 2 + 1] - q[lista[j] * 2 + 1]); }
      for (let t = 0; t < tri.length; t += 3) { const a = tri[t] * 2, b = tri[t + 1] * 2, c = tri[t + 2] * 2; area[isla[tri[t]]] += (q[b] - q[a]) * (q[c + 1] - q[a + 1]) - (q[c] - q[a]) * (q[b + 1] - q[a + 1]); }
      for (let i = 0; i < m; i++) { const k = isla[i], e = u[k] > 1e-9 ? r[k] / u[k] : 1; q[i * 2] *= area[k] < 0 ? -e : e; q[i * 2 + 1] *= e; }
    }
    // Siempre se parte del paño original: el resultado no depende de por dónde pasó el control
    const x = this.tmp, z = this.plano0; if (!nuevo) q.set(z);
    for (let s = 0; s < pasos; s++) {
      // El cambio se reparte parejo entre vecinos: en una panza la tela cede sin hacer zigzag
      if (!nuevo && s % 3 === 2 && s < pasos - 2) { for (let i = 0; i < m; i++) { const a = ini[i], b = ini[i + 1]; let sx = 0, sy = 0; for (let j = a; j < b; j++) { const o = lista[j] * 2; sx += q[o] - z[o]; sy += q[o + 1] - z[o + 1]; } const g = b - a || 1, dx = q[i * 2] - z[i * 2], dy = q[i * 2 + 1] - z[i * 2 + 1]; x[i * 2] = z[i * 2] + dx + (b > a ? 0.5 * (sx / g - dx) : 0); x[i * 2 + 1] = z[i * 2 + 1] + dy + (b > a ? 0.5 * (sy / g - dy) : 0); } q.set(x.subarray(0, m * 2)); }
      for (let i = 0; i < m; i++) { const a = ini[i], b = ini[i + 1]; let sx = 0, sy = 0; for (let j = a; j < b; j++) { const o = lista[j] * 2, dx = q[i * 2] - q[o], dy = q[i * 2 + 1] - q[o + 1], d = Math.sqrt(dx * dx + dy * dy); const f = d > 1e-7 ? Math.min(3, L[j] / d) - 1 : 0; sx += dx * f; sy += dy * f; } const g = b - a || 1; x[i * 2] = q[i * 2] + (0.6 * sx) / g; x[i * 2 + 1] = q[i * 2 + 1] + (0.6 * sy) / g; }
      q.set(x.subarray(0, m * 2));
    }
    if (nuevo) z.set(q);
    // Cada paño se orienta con el hilo vertical y se alinea con el centro del cuerpo; las mangas, con el brazo
    normales(p, this.triForma, this.nor);
    for (const manga of [0, 1]) {
      if (manga && !this.tieneMangas) break; const G = K * (manga ? 2 : 1), C = new Float64Array(G), S = new Float64Array(G), U = new Float64Array(G), V = new Float64Array(G), W = new Float64Array(G), g = (i: number) => (manga ? isla[i] * 2 + (p[mapa[i] * 3] >= 0 ? 0 : 1) : isla[i]), peso = (i: number) => (manga ? Math.max(0, Math.sign(this.manga[mapa[i]])) : this.manga[mapa[i]] > 0 ? 0 : 1), h = (i: number) => (manga ? -this.manga[mapa[i]] : p[mapa[i] * 3 + 1]);
      for (let i = 0; i < m; i++) { const w = peso(i); if (!w) continue; for (let j = ini[i]; j < ini[i + 1]; j++) { const o = lista[j]; if (!peso(o)) continue; const d = h(i) - h(o); S[g(i)] += (q[i * 2] - q[o * 2]) * d; C[g(i)] += (q[i * 2 + 1] - q[o * 2 + 1]) * d; } }
      for (let k = 0; k < G; k++) { const l = Math.hypot(C[k], S[k]); if (l < 1e-12) { C[k] = 1; S[k] = 0; } else { C[k] /= l; S[k] /= l; } }
      for (let i = 0; i < m; i++) { const k = g(i), a = q[i * 2] * C[k] - q[i * 2 + 1] * S[k], b = q[i * 2] * S[k] + q[i * 2 + 1] * C[k], f = mapa[i] * 3; tela[i * 4 + manga * 2] = a; tela[i * 4 + manga * 2 + 1] = b; const w = peso(i); if (!w) continue; W[k] += w; U[k] += manga ? a : a - (this.nor[f + 2] >= 0 ? p[f] : -p[f]); V[k] += manga ? b - h(i) : b - p[f + 1]; }
      for (let i = 0; i < m; i++) { const k = g(i); if (W[k]) { tela[i * 4 + manga * 2] -= U[k] / W[k]; tela[i * 4 + manga * 2 + 1] -= V[k] / W[k]; } }
    }
  }

  /** Calce y dobladillos sobre la prenda ya ajustada al cuerpo, en reposo. `apoyo`: el punto de piel de cada vértice. */
  entallar(p: Float32Array, apoyo: Float32Array, k: Corte, pedido: Entalle, c: Cuerpo, pesos: Float32Array): void {
    const o = k.holgura ?? 0, e = { ...pedido, calce: o + pedido.calce * (pedido.calce > 0 ? 1 - o : 1 + o) };
    const n = this.n, A = c.articulaciones(), nor = this.nor; pesos.set(this.pesos0); let tope = -9, bajo = 9; for (let i = 1; i < n * 3; i += 3) { if (p[i] > tope) tope = p[i]; if (p[i] < bajo) bajo = p[i]; }
    if (e.calce < 0) { const cr = A[13] - 0.03, falda = k.dobla !== 'piernas' && !k.ingle; for (let i = 0; i < n; i++) { const f = 1 + k.aprieta * e.calce * (falda && this.brazo[i] < 0.4 ? 1 - 0.85 * suave(cr + 0.06, cr - 0.12, p[i * 3 + 1]) : 1); /* una pollera no se ajusta a los pies */ for (let j = i * 3; j < i * 3 + 3; j++) p[j] = apoyo[j] + (p[j] - apoyo[j]) * f; } }
    const libre = (i: number) => { const z = k.cinto === undefined || e.calce <= 0 ? 1 : 0.1 + 0.9 * suave(0.04, 0.13, Math.abs(this.neutra[i * 3 + 1] - k.cinto)); if (!e.metida) return z; const m = e.metida(p[i * 3], p[i * 3 + 2]); return z * suave(m - 0.005, m + 0.11, p[i * 3 + 1]); };
    // El faldón guardado se junta adentro: no puede llegar más abajo que la prenda que lo tapa
    if (e.metida) for (let i = 0; i < n; i++) { if (this.brazo[i] > 0.4) continue; const m = e.metida(p[i * 3], p[i * 3 + 2]) - 0.08, y = p[i * 3 + 1]; if (y < m) p[i * 3 + 1] = m - (m - y) * 0.25; }
    if (e.calce > 0) {
      normales(p, this.triForma, nor); for (let s = 0; s < 4; s++) suavizar(nor, 3, this.vec, this.tmp, 0.6);
      const amp = k.suelto * e.calce * (0.75 + 0.25 * e.cuerpoTela), base = k.cuelga === 'cintura' ? [0.03, 0.2] : [0.05, 0.2];
      for (let i = 0; i < n; i++) { const b = this.brazo[i], y = p[i * 3 + 1], q = Math.max(b, suave(base[0], base[1], tope - y)); const f = amp * q * (b > 0.5 ? 0.75 : libre(i) * (1 - 0.7 * suave(0.02, 0.1, b))); /* en la axila el torso no se infla: ahí está el brazo */ p[i * 3] += nor[i * 3] * f; p[i * 3 + 1] += nor[i * 3 + 1] * f * (b > 0.5 ? 0.8 : 0.15); p[i * 3 + 2] += nor[i * 3 + 2] * f; }
    }
    // Caída: con tela blanda y al cuerpo acompaña; con tela dura o suelta, cuelga derecho desde lo más saliente
    // El eje sigue al cuerpo en cada altura: con mucha panza, un eje recto quedaría fuera del pecho
    const Z = Math.ceil((tope - bajo) / 0.04) + 2, a0 = new Float32Array(Z).fill(9), a1 = new Float32Array(Z).fill(-9); for (let i = 0; i < n; i++) if (this.brazo[i] < 0.3) { const f = Math.round((tope - p[i * 3 + 1]) / 0.04), z = p[i * 3 + 2]; a0[f] = Math.min(a0[f], z); a1[f] = Math.max(a1[f], z); }
    let medio = Array.from(a0, (v, f) => (v + a1[f]) / 2); for (let f = 0; f < Z; f++) if (a0[f] > a1[f]) { let g = f; while (g < Z && a0[g] > a1[g]) g++; const u = f ? medio[f - 1] : medio[g] ?? 0, v = g < Z ? medio[g] : u; for (let q = f; q < g; q++) medio[q] = u + ((v - u) * (q - f + 1)) / (g - f + 1); f = g; }
    for (let s = 0; s < 3; s++) medio = medio.map((v, f) => (medio[Math.max(0, f - 1)] + 2 * v + medio[Math.min(Z - 1, f + 1)]) / 4);
    const centro = (y: number): [number, number] => { const f = Math.max(0, Math.min(Z - 1.001, (tope - y) / 0.04)), g = Math.floor(f); return [0, medio[g] * (1 - f + g) + medio[g + 1] * (f - g)]; };
    const cr = A[13] - 0.03, dosPiernas = k.dobla === 'piernas' || !!k.ingle, flojo = Math.max(0, e.calce), justo = Math.max(0, -e.calce), fuerza = (1 - 0.85 * justo) * (1 - flojo * (0.45 - 0.35 * e.cuerpoTela)), baja = (0.6 - 0.45 * e.cuerpoTela) * (1 + 2 * justo) * (1 - flojo) ** 1.5;
      const colgar = (quien: (i: number) => number, eje: (y: number) => [number, number], desde: number, piso: number, tenso = false, alto = desde) => {
        const P = new Perfil(tope, piso, 0.025); const E = this.aristas, M = this.mapa;
        // Se recorre cada arista y no solo sus puntas: así no quedan filas vacías en mallas abiertas
        for (let e = 0; e < E.length; e += 2) { const a = M[E[e]], b = M[E[e + 1]]; if (quien(a) <= 0 || quien(b) <= 0) continue; const l = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]), m = Math.max(1, Math.ceil(l / 0.012)); for (let s = 0; s < m; s++) { const f = s / m, y = p[a * 3 + 1] * (1 - f) + p[b * 3 + 1] * f, [x0, z0] = eje(y), x = p[a * 3] * (1 - f) + p[b * 3] * f - x0, z = p[a * 3 + 2] * (1 - f) + p[b * 3 + 2] * f - z0; P.sumar(y, Math.atan2(x, z), Math.hypot(x, z)); } }
        P.colgar(-9); const P0 = P.copiar(); if (tenso) P.tensar(); P.colgar(desde, baja); for (let i = 0; i < n; i++) { const g = quien(i); if (g <= 0) continue; const y = p[i * 3 + 1], [x0, z0] = eje(y), x = p[i * 3] - x0, z = p[i * 3 + 2] - z0, r = Math.hypot(x, z) || 1e-6, t = Math.atan2(x, z), d = Math.max(0, P.en(y, t) - P0.en(y, t)) * fuerza * g * libre(i) * suave(-0.02, 0.1, alto - y); p[i * 3] += (x / r) * d; p[i * 3 + 2] += (z / r) * d; }
      };
      if (!dosPiernas) colgar((i) => 1 - Math.min(1, this.brazo[i] * 2.5), centro, tope - (k.cuelga === 'cintura' ? 0.03 : 0.16), bajo, true, tope - (k.cuelga === 'cintura' ? 0.03 : 0.05));
      else {
        colgar((i) => suave(cr - 0.01, cr + 0.06, p[i * 3 + 1]) * (1 - Math.min(1, this.brazo[i] * 2.5)) /* las mangas no son torso */, centro, tope - 0.03, cr, true);
        if (e.calce > 0 && !k.ingle) for (const s of [0, 1]) { const g = s ? -1 : 1, j = 12 + s * 3, [tx, tz] = c.tobillo(s); colgar((i) => (p[i * 3] * g > 0 ? suave(cr + 0.02, cr - 0.1, p[i * 3 + 1]) : 0), (y) => { const t = Math.max(0, Math.min(1, (A[j + 1] - y) / (A[j + 1] - 0.08))); return [A[j] + (tx - A[j]) * t, A[j + 2] + (tz - A[j + 2]) * t]; }, cr - 0.05, bajo);
        for (let i = 0; i < n; i++) if (this.pierna[i] > 0.5 && this.neutra[i * 3] * g > 0.004 && p[i * 3] * g < 0.003) p[i * 3] = 0.003 * g; }
      }
    if (k.cuelga !== 'cintura') this.tender(p, cr);
    // La cintura del pantalón y la pollera agarra al cuerpo
    if (k.cuelga === 'cintura') for (let i = 0; i < n; i++) { const f = 1 - suave(0.015, 0.05, this.orilla[i]); if (f <= 0 || p[i * 3 + 1] < cr + 0.04) continue; const d = [0, 1, 2].map((q) => p[i * 3 + q] - apoyo[i * 3 + q]), l = Math.hypot(...d), m = 0.009 + 0.012 * flojo; if (l > m) for (let q = 0; q < 3; q++) p[i * 3 + q] -= d[q] * (1 - m / l) * f; }
    if (e.arremangue > 0.01 && k.dobla) for (const s of [0, 1]) this.doblar(p, s, k.dobla, e.arremangue, A, c, pesos);
  }
  /** La tela cruza los pliegues del cuerpo en vez de meterse: debajo del busto y de la panza queda tendida. */
  private tender(p: Float32Array, cr: number): void {
    const { ini, lista } = this.vec, l: number[] = []; for (let i = 0; i < this.n; i++) if (this.brazo[i] < 0.12 && this.neutra[i * 3 + 2] > 0 && this.neutra[i * 3 + 1] > cr + 0.05 && this.neutra[i * 3 + 1] < 1.36 && this.orilla[i] > 0.004) l.push(i);
    for (let s = 0; s < 40; s++) for (const i of l) {
      const a = ini[i], b = ini[i + 1], q = i * 3; if (b - a < 3) continue; let x = 0, y = 0, z = 0, m = 0; for (let j = a; j < b; j++) { const o = lista[j] * 3, dx = p[o] - p[q], dy = p[o + 1] - p[q + 1], dz = p[o + 2] - p[q + 2]; x += dx; y += dy; z += dz; m += Math.sqrt(dx * dx + dy * dy + dz * dz); }
      const g = b - a, r = Math.hypot(p[q], p[q + 2] + 0.06) || 1, f = ((x * p[q] + z * (p[q + 2] + 0.06)) / r) / g - (2.2 * m * m) / (g * g); if (f <= 0) continue; const w = Math.min(0.6, ((f * g) / m) * 10) / g; p[q] += x * w; p[q + 1] += y * w; p[q + 2] += z * w;
    }
  }
  /** Dobla la manga o la botamanga hacia arriba: la tela sobrante queda enrollada en un puño. */
  private doblar(p: Float32Array, s: number, que: 'mangas' | 'piernas', cuanto: number, A: Float64Array, c: Cuerpo, pesos: Float32Array): void {
    const g = s ? -1 : 1, brazo = que === 'mangas', h = brazo ? s * 3 : 12 + s * 3, O = [A[h], A[h + 1], A[h + 2]], quien: number[] = []; let M: number[], F: number[];
    if (brazo) { const k = 6 + s * 3; M = [A[k], A[k + 1], A[k + 2]]; F = c.mano0(s); } else { const [x, z] = c.tobillo(s); F = [x, 0.08, z]; M = O.map((v, i) => (v + F[i]) / 2); }
    const uni = (a: number[], b: number[]) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return { d: d.map((v) => v / l), l }; }, a = uni(O, M), b = uni(M, F);
    const eje = (t: number) => (t < a.l ? a.d.map((v, i) => O[i] + v * t) : b.d.map((v, i) => M[i] + v * (t - a.l))), T = new Float32Array(this.n); let fin = 0;
    for (let i = 0; i < this.n; i++) { if ((brazo ? this.brazo[i] < 0.6 : this.pierna[i] < 0.6) || this.neutra[i * 3] * g < 0) continue; const x = [0, 1, 2].map((k) => p[i * 3 + k]), t2 = b.d.reduce((v, d, k) => v + d * (x[k] - M[k]), 0); T[i] = t2 > 0 ? a.l + t2 : a.d.reduce((v, d, k) => v + d * (x[k] - O[k]), 0); quien.push(i); if (T[i] > fin) fin = T[i]; }
    const minimo = brazo ? Math.min(fin - 0.02, 0.13) : a.l * 1.05, puno = brazo ? 0.042 : 0.05, t1 = fin - cuanto * (fin - minimo), desde = t1 - puno; if (fin - t1 < 0.006) return;
    // Ancho de la prenda donde queda el puño
    let r = 0, w = 0; for (const i of quien) { const d = Math.abs(T[i] - desde); if (d < 0.035) { const e = eje(T[i]); r += Math.hypot(p[i * 3] - e[0], p[i * 3 + 1] - e[1], p[i * 3 + 2] - e[2]) * (0.036 - d); w += 0.036 - d; } } if (!w) return; r /= w;
    for (const i of quien) { if (T[i] <= desde) continue; const f = (T[i] - desde) / (fin - desde), t = desde + puno * f, e0 = eje(T[i]), e1 = eje(t), d = [0, 1, 2].map((k) => p[i * 3 + k] - e0[k]), l = Math.hypot(...d) || 1, R = r + 0.0035 + 0.006 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.08)), 0.5); for (let k = 0; k < 3; k++) p[i * 3 + k] = e1[k] + (d[k] / l) * R;
      if (brazo) { const q = i * 6 + s, ant = pesos[q + 2] * suave(a.l - 0.03, a.l + 0.03, t); pesos[q] += pesos[q + 2] - ant; pesos[q + 2] = ant; } }
  }
}
