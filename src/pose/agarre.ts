import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import type { HuesoIndice } from '../nucleo/binario.ts';
import { cruz, eje, Esqueleto, por, resta, type V3 } from './esqueleto.ts';
import type { Dedos } from './poses.ts';

/** Cómo se sostiene algo: cuántos grados sube el antebrazo (25: colgado; 90: horizontal), hacia dónde apunta lo que se agarra (x hacia afuera) y los dedos. */
export interface Toma { codo: number; vara?: V3; dedos?: Dedos }
/** Mano que sostiene: gira la muñeca y cierra los dedos con los mismos huesos de las poses. Vale para la piel y para la ropa. */
export class Agarre {
  private e: Esqueleto; private m: Float32Array; private lado = new Uint8Array(0); private toca: Uint8Array;
  constructor(private huesos: HuesoIndice[]) { this.nombres = huesos.map((h) => h.id); this.e = new Esqueleto(huesos); this.m = new Float32Array(huesos.length * 12); this.toca = Uint8Array.from(huesos, (h) => (/^(ante|mano|dedo)/.test(h.id) ? (h.id.endsWith('.l') ? 1 : 2) : 0)); }
  /** Articulaciones del cuerpo base, y el nombre de cada hueso. */
  readonly nombres: string[]; private quietas: Map<string, V3> | null = null;
  enBase(c: Cuerpo): Map<string, V3> { if (!this.quietas) { this.quietas = new Map(); for (const h of this.huesos) { const s: V3 = [0, 0, 0]; for (const v of h.v) for (let k = 0; k < 3; k++) s[k] += c.base[v * 3 + k] / h.v.length; this.quietas.set(h.id, s); } } return this.quietas; }
  /** Prepara los giros a partir del cuerpo ya parado. */
  armar(c: Cuerpo, T: readonly (Toma | null)[]): void {
    const e = this.e, J = (n: string) => e.j[e.id.get(n)!]; e.medir(c); const p = e.quieta(), G = p.giros; T.forEach((t, k) => {
      if (!t) return; const l = k ? 'r' : 'l', s = k ? -1 : 1, W = J(`mano.${l}`), F = resta(W, J(`ante2.${l}`)), lf = Math.hypot(...F), u = F.map((x) => x / lf) as V3, nud = resta(J(`dedo21.${l}`), J(`dedo51.${l}`));
      if (t.vara) { const plano = (v: V3): V3 => { const d = por(v, u); return [v[0] - u[0] * d, v[1] - u[1] * d, v[2] - u[2] * d]; }, a = plano(nud), b = plano([t.vara[0] * s, t.vara[1], t.vara[2]]), g = Math.max(-110, Math.min(110, (Math.atan2(por(cruz(a, b), u), por(a, b)) * 180) / Math.PI)); G[e.id.get(`ante2.${l}`)!] = eje(u, g * 0.5); G[e.id.get(`mano.${l}`)!] = eje(u, g * 0.5); }
      e.cerrar(p, l, s, t.dedos ?? {});
    }); e.matrices(p, this.m);
  }
  /** Mueve los puntos en el lugar. `ref` y `w`: de qué tres puntos de la piel sale cada uno. */
  mover(c: Cuerpo, T: readonly (Toma | null)[], p: Float32Array, n: number, ref?: ArrayLike<number>, w?: ArrayLike<number>): void {
    if (!this.lado.length) { this.lado = new Uint8Array(c.huesoI.length / 4); for (let i = 0; i < c.huesoI.length; i++) if (c.huesoW[i]) this.lado[i >> 2] |= this.toca[c.huesoI[i]]; }
    const M = this.m, I = c.huesoI, W = c.huesoW, L = this.lado, activo = (T[0] ? 1 : 0) | (T[1] ? 2 : 0), por3 = ref ? 3 : 1; for (let i = 0; i < n; i++) {
      let si = 0; for (let k = 0; k < por3; k++) { const v = ref ? ref[i * 3 + k] : i; if (v < L.length) si |= L[v]; } if (!(si & activo)) continue;
      const q = i * 3, x = p[q], y = p[q + 1], z = p[q + 2]; let a = 0, b = 0, d = 0, t = 0; for (let k = 0; k < por3; k++) { const v = ref ? ref[q + k] : i, f = w ? w[q + k] : 1; if (!f || v >= L.length) continue; for (let h = v * 4; h < v * 4 + 4; h++) { const g = (f * W[h]) / 255; if (!g) continue; const o = I[h] * 12; t += g; a += g * (M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]); b += g * (M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]); d += g * (M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]); } }
      if (t > 0.01) { p[q] = a / t; p[q + 1] = b / t; p[q + 2] = d / t; }
    }
  }
  /** Lugar de lo que sostiene la mano `k`: centro del puño, dirección de la vara (hacia el pulgar) y palma, con el cuerpo de ahora.
      El centro es el hueco entre la palma y los dedos donde entra una vara de radio `r`, lo más hondo posible. */
  puno(c: Cuerpo, k: number, r = 0.006): { o: V3; y: V3; z: V3; codo: V3; muneca: V3 } {
    const e = this.e, l = k ? 'r' : 'l'; e.medir(c); /* las guías de las articulaciones no se mueven con la piel: se llevan acá a su lugar */
    const J = (n: string): V3 => { const i = e.id.get(n)!, q = e.j[i], M = this.m, o = i * 12; if (!c.sostiene[k]) return q; const y = q[1] - c.piso; return [M[o] * q[0] + M[o + 1] * y + M[o + 2] * q[2] + M[o + 3], M[o + 4] * q[0] + M[o + 5] * y + M[o + 6] * q[2] + M[o + 7] + c.piso, M[o + 8] * q[0] + M[o + 9] * y + M[o + 10] * q[2] + M[o + 11]]; };
    const uno = (v: V3): V3 => { const d = Math.hypot(...v); return [v[0] / d, v[1] / d, v[2] / d]; }, med = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const n1 = med(J(`dedo21.${l}`), J(`dedo51.${l}`)), y = uno(resta(J(`dedo21.${l}`), J(`dedo51.${l}`))), W: V3 = [...J(`mano.${l}`)], f = resta(n1, W), d = por(f, y), a = uno([f[0] - y[0] * d, f[1] - y[1] * d, f[2] - y[2] * d]); let z = cruz(y, a); const dedos = resta(med(J(`dedo33.${l}`), J(`dedo43.${l}`)), med(J(`dedo31.${l}`), J(`dedo41.${l}`))); if (por(dedos, z) < 0) z = [-z[0], -z[1], -z[2]];
    const largo = Math.hypot(...resta(n1, W)), Q: number[] = [], nor = c.normal; for (let v = 0; v < NB; v++) { const h = this.nombres[c.huesoI[v * 4]]; if (!h.endsWith(l) || !/^(mano|dedo[2-5])/.test(h)) continue; const q = resta([c.pos[v * 3], c.pos[v * 3 + 1], c.pos[v * 3 + 2]], n1), m: V3 = [nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]]; if (Math.abs(por(q, y)) < 0.035) Q.push(por(q, a), por(q, z), por(q, y), por(m, a), por(m, z), por(m, y)); }
    let mejor = -9, o: V3 = n1; for (let i = -16; i <= 22; i++) for (let j = 1; j <= 26; j++) {
      const s = (i * largo) / 40, t = (j * largo) / 40; let libre = 1, rumbos = 0; for (let q = 0; q < Q.length; q += 6) { const u = Q[q] - s, w = Q[q + 1] - t, d = u * u + w * w; libre = Math.min(libre, d); if (d < 0.0014) rumbos |= 1 << Math.floor(((Math.atan2(w, u) + Math.PI) / 6.2832) * 11.999); }
      /* rodeado por la mano, y justo: ni se clava ni queda en el aire */ let falta = 12; for (let b = rumbos; b; b &= b - 1) falta--; const nota = -Math.abs(Math.sqrt(libre) - r - 0.0006) * 4 - Math.max(0, falta - 1) * 0.008 - t * 0.2 - Math.abs(s) * 0.1; if (nota <= mejor) continue;
      let hondo = false; for (const h of [-0.02, 0, 0.02]) { let cerca = 1, por1 = 0; for (let q = 0; q < Q.length; q += 6) { const u = s - Q[q], w = t - Q[q + 1], x = h - Q[q + 2], d = u * u + w * w + x * x; if (d < cerca) { cerca = d; por1 = u * Q[q + 3] + w * Q[q + 4] + x * Q[q + 5]; } } if (por1 < 0) hondo = true; } if (hondo) continue;
      mejor = nota; o = [n1[0] + a[0] * s + z[0] * t, n1[1] + a[1] * s + z[1] * t, n1[2] + a[2] * s + z[2] * t];
    }
    return { o, y, z, codo: [...J(`ante1.${l}`)], muneca: W };
  }
}
