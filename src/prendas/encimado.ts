import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import { normales, type Vecinos } from '../nucleo/malla.ts';

const ALCANCE = 0.025, CELDA = 0.03;
/** Orden interno de una prenda: qué parte va montada sobre cuál (cinto, tapeta, bolsillos, botones) para que se mantenga en cualquier talle. */
export class Encimado {
  /** Vértice, triángulo, pesos del punto del triángulo y separación (positiva: el vértice va por fuera). */
  private v: number[] = []; private g: number[] = []; /** De qué lado mira el triángulo. */ private s: number[] = []; private agregadas: { id: number; alto: number; rigida: boolean; vs: { i: number; a: number[][] }[]; de: Set<number> }[] = []; private libre: number[] = [];
  constructor(private p0: Float32Array, tri: Uint16Array, vec: Vecinos, brazo: Float32Array, c: Cuerpo) {
    const n = p0.length / 3, N0 = new Float32Array(c.base.length); normales(c.base, c.triForma, N0); const dir = new Float32Array(n * 3), piel = N0.length / 3;
    const xs = c.base, grilla = new Map<string, number[]>(), k0 = (x: number, y: number, z: number) => `${Math.floor(x / 0.06)},${Math.floor(y / 0.06)},${Math.floor(z / 0.06)}`;
    for (let i = 0; i < c.normal.length / 3 && i < piel; i++) { const k = k0(xs[i * 3], xs[i * 3 + 1], xs[i * 3 + 2]), l = grilla.get(k); if (l) l.push(i); else grilla.set(k, [i]); }
    for (let i = 0; i < n; i++) { let m = 1e9, b = -1; const x = p0[i * 3], y = p0[i * 3 + 1], z = p0[i * 3 + 2]; for (let R = 1; R < 5 && b < 0; R += 2) for (let a = -R; a <= R; a++) for (let e = -R; e <= R; e++) for (let f = -R; f <= R; f++) for (const q of grilla.get(k0(x + a * 0.06, y + e * 0.06, z + f * 0.06)) ?? []) { const d = (xs[q * 3] - x) ** 2 + (xs[q * 3 + 1] - y) ** 2 + (xs[q * 3 + 2] - z) ** 2; if (d < m) { m = d; b = q; } } if (b >= 0) for (let k = 0; k < 3; k++) dir[i * 3 + k] = N0[b * 3 + k]; }
    // Triángulos por celda
    const T = new Map<number, number[]>(), cl = (a: number, b: number, d: number) => (a + 100) * 1e6 + (b + 100) * 1e3 + d + 100, q = (x: number) => Math.floor(x / CELDA);
    for (let t = 0; t < tri.length; t += 3) { const l = [0, 1, 2].map((k) => { const s = [0, 1, 2].map((j) => p0[tri[t + j] * 3 + k]); return [q(Math.min(...s)), q(Math.max(...s))]; }); for (let a = l[0][0]; a <= l[0][1]; a++) for (let b = l[1][0]; b <= l[1][1]; b++) for (let d = l[2][0]; d <= l[2][1]; d++) { const k = cl(a, b, d), s = T.get(k); if (s) s.push(t); else T.set(k, [t]); } }
    const cerca = new Uint32Array(n), visto = new Uint32Array(tri.length / 3); let sello = 0; const pares: { i: number; t: number; u: number; w: number; g: number; s: number; h: number }[] = [];
    for (let i = 0; i < n; i++) {
      sello++; let f = [i]; cerca[i] = sello; for (let a = 0; a < 1; a++) { const s: number[] = []; for (const e of f) for (let j = vec.ini[e]; j < vec.ini[e + 1]; j++) if (cerca[vec.lista[j]] !== sello) { cerca[vec.lista[j]] = sello; s.push(vec.lista[j]); } f = s; }
      const x = p0[i * 3], y = p0[i * 3 + 1], z = p0[i * 3 + 2], dx = dir[i * 3], dy = dir[i * 3 + 1], dz = dir[i * 3 + 2]; if (!dx && !dy && !dz) continue; let fuera = { t: -1, u: 0, w: 0, s: 1, g: ALCANCE }, bajo = { t: -1, u: 0, w: 0, s: 1, g: -ALCANCE };
      for (let a = q(x) - 1; a <= q(x) + 1; a++) for (let b = q(y) - 1; b <= q(y) + 1; b++) for (let d = q(z) - 1; d <= q(z) + 1; d++) for (const t of T.get(cl(a, b, d)) ?? []) {
        if (visto[t / 3] === sello) continue; visto[t / 3] = sello; const A = tri[t], B = tri[t + 1], C = tri[t + 2]; if (cerca[A] === sello || cerca[B] === sello || cerca[C] === sello || Math.abs(brazo[A] - brazo[i]) > 0.5) continue;
        // Recta por el vértice en la dirección de la piel
        const ax = p0[A * 3], ay = p0[A * 3 + 1], az = p0[A * 3 + 2], e1x = p0[B * 3] - ax, e1y = p0[B * 3 + 1] - ay, e1z = p0[B * 3 + 2] - az, e2x = p0[C * 3] - ax, e2y = p0[C * 3 + 1] - ay, e2z = p0[C * 3 + 2] - az, hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-12) continue;
        const sx = x - ax, sy = y - ay, sz = z - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < -0.02 || u > 1.02) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < -0.02 || u + w > 1.02) continue; const g = -(e2x * qx + e2y * qy + e2z * qz) / det;
        if (Math.abs(g) < 0.0002 || g >= fuera.g || g <= bajo.g) continue;
        // Solo cuentan superficies que miran para el mismo lado: en un pliegue no hay orden que valga
        const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, cs = (nx * dx + ny * dy + nz * dz) / (Math.hypot(nx, ny, nz) || 1); if (Math.abs(cs) < 0.6) continue; const e = { t, u, w, s: Math.sign(cs), g: g * Math.abs(cs) }; if (g > 0) fuera = e; else bajo = e;
      }
      const alto = dx * x + dy * y + dz * z; if (fuera.t >= 0) pares.push({ i, ...fuera, h: alto }); if (bajo.t >= 0) pares.push({ i, ...bajo, h: alto });
    }
    pares.sort((a, b) => a.h - b.h); for (const e of pares) { this.v.push(e.i, tri[e.t], tri[e.t + 1], tri[e.t + 2]); this.g.push(1 - e.u - e.w, e.u, e.w, Math.sign(e.g) * Math.max(0.0012, Math.min(0.012, Math.abs(e.g)))); this.s.push(e.s); }
    // Piezas agregadas (cinto, hebilla, bolsillos, botones): cada una sigue a la tela sobre la que va cosida
    const id = new Int32Array(n).fill(-1), partes = new Map<number, number[]>(); for (let i = 0; i < n; i++) if (id[i] < 0) { const l = [i]; id[i] = i; for (let k = 0; k < l.length; k++) for (let j = vec.ini[l[k]]; j < vec.ini[l[k] + 1]; j++) if (id[vec.lista[j]] < 0) { id[vec.lista[j]] = i; l.push(vec.lista[j]); } partes.set(i, l); }
    const mayor = Math.max(...[...partes.values()].map((l) => l.length)), sobre = new Map<number, number[]>(); for (let e = 0; e < this.g.length / 4; e++) { const a = id[this.v[e * 4]]; if (this.g[e * 4 + 3] < 0 || a === id[this.v[e * 4 + 1]]) continue; const l = sobre.get(a); if (l) l.push(e); else sobre.set(a, [e]); }
    const agregada = new Uint8Array(n), lejos = (a: number, b: number) => Math.hypot(p0[a * 3] - p0[b * 3], p0[a * 3 + 1] - p0[b * 3 + 1], p0[a * 3 + 2] - p0[b * 3 + 2]);
    for (const [k, l] of partes) {
      const e = sobre.get(k); if (!e || l.length > mayor * 0.2 || e.length < l.length * 0.15) continue; for (const i of l) agregada[i] = 1;
      const m = [9, 9, 9, -9, -9, -9]; for (const j of l) for (let q = 0; q < 3; q++) { m[q] = Math.min(m[q], p0[j * 3 + q]); m[q + 3] = Math.max(m[q + 3], p0[j * 3 + q]); } const largo = Math.hypot(m[3] - m[0], m[4] - m[1], m[5] - m[2]), dura = largo < 0.03, media = largo < 0.18, aire = media ? 0.04 : 0.002;
      let alto = 0; for (const x of e) { const i = this.v[x * 4] * 3; alto += Math.hypot(p0[i], p0[i + 2]) / e.length; }
      // Lo duro cuelga de un solo punto; lo mediano (hebilla, bolsillo) promedia muchos y casi no se deforma; lo largo sigue a los tres más cercanos
      const centro = e.reduce((s, x) => { for (let q = 0; q < 3; q++) s[q] += p0[this.v[x * 4] * 3 + q] / e.length; return s; }, [0, 0, 0]), unico = dura ? e.reduce((r, x) => { const i = this.v[x * 4] * 3, d = Math.hypot(p0[i] - centro[0], p0[i + 1] - centro[1], p0[i + 2] - centro[2]); return d < r[0] ? [d, x] : r; }, [9, 0])[1] : -1;
      this.agregadas.push({ id: k, alto, rigida: media && !dura, vs: l.map((i) => ({ i, a: dura ? [[unico, 1]] : e.map((x) => [x, 1 / (lejos(i, this.v[x * 4]) + aire) ** 2]).sort((x, y) => y[1] - x[1]).slice(0, media ? 24 : 3) })), de: new Set(e.map((x) => id[this.v[x * 4 + 1]])) });
    }
    // Primero lo que va cosido a la prenda; después lo que va cosido a otra pieza agregada
    const hechas = new Set<number>(), orden: typeof this.agregadas = [], faltan = this.agregadas.sort((a, b) => a.alto - b.alto), quedan = new Set(faltan.map((x) => x.id)); while (faltan.length) { let k = faltan.findIndex((x) => [...x.de].every((d) => !quedan.has(d) || hechas.has(d) || d === x.id)); if (k < 0) k = 0; const [x] = faltan.splice(k, 1); hechas.add(x.id); orden.push(x); } this.agregadas = orden;
    for (let e = 0; e < this.g.length / 4; e++) this.libre.push(agregada[this.v[e * 4]] || agregada[this.v[e * 4 + 1]] ? 0 : 1);
  }
  get cantidad(): number { return this.g.length / 4; }
  private marco(p: Float32Array, e: number): number[] {
    const a = this.v[e * 4 + 1] * 3, b = this.v[e * 4 + 2] * 3, d = this.v[e * 4 + 3] * 3, G = this.g, o = [0, 1, 2].map((k) => G[e * 4] * p[a + k] + G[e * 4 + 1] * p[b + k] + G[e * 4 + 2] * p[d + k]), u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[d + k] - p[a + k]);
    let z = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...z) || 1, s = this.s[e]; z = z.map((q) => (q / l) * s); const lu = Math.hypot(...u) || 1, x = u.map((q) => q / lu), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return [...o, ...x, ...y, ...z];
  }
  /** Devuelve el orden a la prenda ya colocada, siempre empujando hacia afuera. */
  ordenar(p: Float32Array, cerca: Int32Array, distancia: Float32Array, vueltas = 4): void {
    const { v, g } = this, m = this.cantidad, n = [0, 0, 0], suma = new Float32Array(distancia.length);
    const mover = (i: number, d: number) => { const q = Math.min(d, 0.02 - suma[i]); if (q <= 0) return; suma[i] += q; p[i * 3] += n[0] * q; p[i * 3 + 1] += n[1] * q; p[i * 3 + 2] += n[2] * q; distancia[i] += q; };
    for (let s = 0; s < vueltas; s++) {
      for (let e = 0; e < m; e++) {
        const q = e * 4, i = v[q], x = v[q + 1] * 3, y = v[q + 2] * 3, z = v[q + 3] * 3; if (!this.libre[e] || cerca[i] < 0) continue;
        const ax = p[y] - p[x], ay = p[y + 1] - p[x + 1], az = p[y + 2] - p[x + 2], bx = p[z] - p[x], by = p[z + 1] - p[x + 1], bz = p[z + 2] - p[x + 2]; n[0] = ay * bz - az * by; n[1] = az * bx - ax * bz; n[2] = ax * by - ay * bx; const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) continue; for (let k = 0; k < 3; k++) n[k] *= this.s[e] / l;
        let d = 0; for (let k = 0; k < 3; k++) d += (p[i * 3 + k] - g[q] * p[x + k] - g[q + 1] * p[y + k] - g[q + 2] * p[z + k]) * n[k]; const G = g[q + 3]; if (Math.abs(d) > 0.05) continue;
        if (G > 0) { if (G - d > 1e-5) mover(i, G - d); } else if (d - G > 1e-5) for (let k = 1; k < 4; k++) mover(v[q + k], d - G);
      }
    }
    const B = new Map<number, number[]>(), b = [0, 0, 0];
    for (const { vs, rigida } of this.agregadas) {
      B.clear(); for (const { a } of vs) for (const [e] of a) if (!B.has(e)) { if (!this.n0.has(e)) this.n0.set(e, this.marco(this.p0, e)); B.set(e, this.marco(p, e)); }
      for (const { i, a } of vs) { b.fill(0); let w = 0; for (const [e, f] of a) { const A = this.n0.get(e)!, C = B.get(e)!, r = [0, 1, 2].map((k) => this.p0[i * 3 + k] - A[k]), l = [3, 6, 9].map((k) => r[0] * A[k] + r[1] * A[k + 1] + r[2] * A[k + 2]); for (let k = 0; k < 3; k++) b[k] += f * (C[k] + l[0] * C[3 + k] + l[1] * C[6 + k] + l[2] * C[9 + k]); w += f; } for (let k = 0; k < 3; k++) p[i * 3 + k] = b[k] / w; }
      if (rigida) this.enderezar(p, vs.map((x) => x.i), B);
    }
  }
  /** Una hebilla no se dobla: conserva su forma, girada y corrida como mejor calce, y se apoya por fuera de lo que tapa. */
  private enderezar(p: Float32Array, l: number[], B: Map<number, number[]>): void {
    const q = this.p0, a = [0, 0, 0], b = [0, 0, 0], n = l.length; for (const i of l) for (let k = 0; k < 3; k++) { a[k] += q[i * 3 + k] / n; b[k] += p[i * 3 + k] / n; }
    // Giro de mejor calce: se parte de la covariancia y se busca el cuaternión dominante
    const M = new Float64Array(9); for (const i of l) for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) M[r * 3 + s] += (q[i * 3 + r] - a[r]) * (p[i * 3 + s] - b[s]);
    const [xx, xy, xz, yx, yy, yz, zx, zy, zz] = M, K = [xx + yy + zz, yz - zy, zx - xz, xy - yx, yz - zy, xx - yy - zz, xy + yx, zx + xz, zx - xz, xy + yx, yy - xx - zz, yz + zy, xy - yx, zx + xz, yz + zy, zz - xx - yy], suma = 2 * Math.hypot(...M) + 1e-12;
    let h = [1, 0.01, 0.01, 0.01]; for (let s = 0; s < 60; s++) { const r = [0, 1, 2, 3].map((i) => suma * h[i] + K[i * 4] * h[0] + K[i * 4 + 1] * h[1] + K[i * 4 + 2] * h[2] + K[i * 4 + 3] * h[3]), g = Math.hypot(...r); h = r.map((v) => v / g); }
    const [w, x, y, z] = h, sal = [0, 0, 0]; for (const f of B.values()) for (let k = 0; k < 3; k++) sal[k] += f[9 + k]; const g = Math.hypot(...sal) || 1; let falta = 0; const nuevo = new Float64Array(n * 3);
    l.forEach((i, j) => { const u = q[i * 3] - a[0], v = q[i * 3 + 1] - a[1], s = q[i * 3 + 2] - a[2], tx = 2 * (y * s - z * v), ty = 2 * (z * u - x * s), tz = 2 * (x * v - y * u); nuevo[j * 3] = b[0] + u + w * tx + y * tz - z * ty; nuevo[j * 3 + 1] = b[1] + v + w * ty + z * tx - x * tz; nuevo[j * 3 + 2] = b[2] + s + w * tz + x * ty - y * tx; let d = 0; for (let k = 0; k < 3; k++) d += ((p[i * 3 + k] - nuevo[j * 3 + k]) * sal[k]) / g; falta = Math.max(falta, d); });
    falta = Math.min(falta, 0.015); l.forEach((i, j) => { for (let k = 0; k < 3; k++) p[i * 3 + k] = nuevo[j * 3 + k] + (sal[k] / g) * falta; });
  }
  private n0 = new Map<number, number[]>();
}
