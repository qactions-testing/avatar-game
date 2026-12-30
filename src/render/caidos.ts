import * as THREE from 'three';
import type { Pelo, Trozo } from '../pelo/pelo.ts';

const LUGARES = 90, FILAS = 40, POR = FILAS * 5, INDICES = FILAS * 30, VIDA = 1.35, ACHICA = 0.28, GRAVEDAD = 3.4, TERMINAL = 1.9;
interface Vuelo { n: number; t: number; c: [number, number, number]; v: [number, number, number]; eje: [number, number, number]; gira: number }
/** Mechones recién cortados que caen. Son copias de lo que se veía, con su color y su rulo; duran poco más de un segundo y no son parte del personaje. */
export class Caidos {
  private pos = new Float32Array(LUGARES * POR * 3); private normal = new Float32Array(LUGARES * POR * 3); private uv = new Float32Array(LUGARES * POR * 2); private color = new Uint8Array(LUGARES * POR * 4); private tri = new Uint16Array(LUGARES * INDICES);
  /** Forma de cada trozo alrededor de su centro. */ private forma = new Float32Array(LUGARES * POR * 3); private hacia = new Float32Array(LUGARES * POR * 3);
  private vuelos: (Vuelo | null)[] = new Array(LUGARES).fill(null); private sigue = 0; readonly malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Trozos soltados desde que se abrió el juego. */ total = 0;
  constructor(material: THREE.ShaderMaterial) {
    const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', this.pos, 3], ['normal', this.normal, 3], ['uv', this.uv, 2]] as const) g.setAttribute(k, new THREE.BufferAttribute(a, m).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.color, 4, true).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(this.tri, 1).setUsage(THREE.DynamicDrawUsage));
    this.malla = new THREE.Mesh(g, material); this.malla.frustumCulled = false; this.malla.visible = false;
  }
  get vivos(): number { return this.vuelos.reduce((s, v) => s + (v ? 1 : 0), 0); }
  /** Suelta hasta `max` trozos, repartidos entre todos los que se cortaron. */
  soltar(p: Pelo, l: Trozo[], max: number): void {
    const cuantos = Math.min(l.length, max, LUGARES); if (!cuantos) return; const { cz } = p.marco;
    for (let q = 0; q < cuantos; q++) {
      const { v0, filas, ancho: A, desde } = l[Math.floor((q * l.length) / cuantos)], total = filas - desde, salto = A === 3 ? Math.max(1, Math.ceil(total / 14)) : 1, F: number[] = []; for (let f = desde; f < filas && F.length < FILAS; f += salto) F.push(f); if (F.length < 2) continue;
      const s = this.sigue; this.sigue = (s + 1) % LUGARES; const b = s * POR, n = F.length * A, c: Vuelo['c'] = [0, 0, 0]; F.forEach((f, i) => { for (let k = 0; k < A; k++) { const o = v0 + f * A + k, d = b + i * A + k; for (let e = 0; e < 3; e++) { this.forma[d * 3 + e] = p.pos[o * 3 + e]; this.hacia[d * 3 + e] = p.normal[o * 3 + e]; c[e] += p.pos[o * 3 + e] / n; } this.uv[d * 2] = p.uv[o * 2]; this.uv[d * 2 + 1] = p.uv[o * 2 + 1]; /* color de justo antes del corte: lo de abajo está marcado en rosa */ const j = v0 + Math.max(0, desde - 1) * A + k; for (let e = 0; e < 3; e++) this.color[d * 4 + e] = p.color[(p.marcando ? j : o) * 4 + e]; this.color[d * 4 + 3] = p.color[o * 4 + 3]; } });
      for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) this.forma[(b + i) * 3 + e] -= c[e];
      const I = this.tri, i0 = s * INDICES; let w = i0; for (let f = 0; f < F.length - 1; f++) for (let k = 0; k < (A === 5 ? 5 : A - 1); k++) { const a = b + f * A + k, d = b + f * A + ((k + 1) % A); I[w++] = a; I[w++] = d; I[w++] = a + A; I[w++] = d; I[w++] = d + A; I[w++] = a + A; } I.fill(0, w, i0 + INDICES);
      const z = Math.hypot(c[0], c[2] - cz) || 1, r = () => Math.random() - 0.5, eje: Vuelo['eje'] = [r(), r() * 0.4, r()], le = Math.hypot(...eje) || 1; this.vuelos[s] = { n, t: -Math.random() * 0.1, c, v: [(c[0] / z) * 0.22 + r() * 0.16, 0.08 + r() * 0.1, ((c[2] - cz) / z) * 0.22 + r() * 0.16], eje: [eje[0] / le, eje[1] / le, eje[2] / le], gira: 1.2 + Math.random() * 2.6 }; this.total++;
    }
    for (const k of ['uv', 'color']) this.malla.geometry.getAttribute(k).needsUpdate = true; this.malla.geometry.index!.needsUpdate = true; this.malla.visible = true; this.avanzar(0);
  }
  /** Mueve lo que cae. Devuelve si queda algo en el aire. */
  avanzar(dt: number): boolean {
    if (!this.malla.visible) return false; let hay = false; const X = this.pos, N = this.normal;
    this.vuelos.forEach((v, s) => {
      if (!v) return; v.t += dt; if (v.t > VIDA) { this.vuelos[s] = null; this.tri.fill(0, s * INDICES, (s + 1) * INDICES); this.malla.geometry.index!.needsUpdate = true; return; } hay = true;
      if (v.t > 0) { v.v[1] = Math.max(-TERMINAL, v.v[1] - GRAVEDAD * dt); if (v.c[1] < 0.03) v.v = [0, 0, 0]; for (let e = 0; e < 3; e++) v.c[e] += v.v[e] * dt; v.c[1] = Math.max(0.02, v.c[1]); }
      const g = v.gira * Math.max(0, v.t), cs = Math.cos(g), sn = Math.sin(g), m = Math.min(1, (VIDA - v.t) / ACHICA), [a, b, c] = v.eje, u = 1 - cs, M = [cs + a * a * u, a * b * u - c * sn, a * c * u + b * sn, b * a * u + c * sn, cs + b * b * u, b * c * u - a * sn, c * a * u - b * sn, c * b * u + a * sn, cs + c * c * u];
      for (let i = s * POR; i < s * POR + v.n; i++) { const j = i * 3; for (let e = 0; e < 3; e++) { const k = e * 3; X[j + e] = v.c[e] + (this.forma[j] * M[k] + this.forma[j + 1] * M[k + 1] + this.forma[j + 2] * M[k + 2]) * m; N[j + e] = this.hacia[j] * M[k] + this.hacia[j + 1] * M[k + 1] + this.hacia[j + 2] * M[k + 2]; } if (X[j + 1] < 0.002) X[j + 1] = 0.002; }
    });
    for (const k of ['position', 'normal']) this.malla.geometry.getAttribute(k).needsUpdate = true; this.malla.visible = hay; return hay;
  }
  limpiar(): void { this.vuelos.fill(null); this.tri.fill(0); this.malla.geometry.index!.needsUpdate = true; this.malla.visible = false; }
}
