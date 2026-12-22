import { leer, type IndiceCuerpo } from '../nucleo/binario.ts';
import { normales, normalizar, suavizar, vecinos, type Vecinos } from '../nucleo/malla.ts';
import { Grilla } from './grilla.ts';

export const NB = 13380; // vértices de piel; del 13380 en adelante son guías de MakeHuman
type M3 = number[];
const RAD = Math.PI / 180;

/** Malla hm08: deformaciones en reposo, después pose. Todo en metros. */
export class Cuerpo {
  readonly base: Float32Array; readonly uv: Float32Array; readonly mapa: Uint16Array; readonly tri: Uint16Array;
  readonly color: Uint8Array; readonly pesos: Uint8Array; readonly cabeza: Uint8Array; readonly ojos: [number, number, number];
  readonly controles: string[]; readonly aristas: Uint16Array; readonly vec: Vecinos;
  /** Triángulos sobre vértices de forma (sin duplicados por UV). */
  readonly triForma: Uint16Array;
  readonly reposo: Float32Array; readonly pos: Float32Array; readonly normal = new Float32Array(NB * 3);
  readonly grilla = new Grilla();
  piso = 0;
  private deltas = new Map<string, { i: Uint16Array; d: Int16Array; e: number }>();
  private art: Float64Array = new Float64Array(18);
  private rot: Record<'brazo0' | 'brazo1' | 'ante' | 'pierna0' | 'pierna1', M3>;
  private tmp = new Float32Array(NB * 3);

  constructor(datos: ArrayBuffer, private indice: IndiceCuerpo) {
    const l = <T,>(n: string) => leer(datos, indice.campos, n) as unknown as T;
    this.base = l('base'); this.uv = l('uv'); this.mapa = l('mapa'); this.tri = l('tri'); this.color = l('color'); this.pesos = l('pesos'); this.cabeza = l('cabeza');
    this.aristas = l('aristas'); this.ojos = indice.ojos; this.controles = indice.controles;
    this.vec = vecinos(NB, this.aristas); this.triForma = this.tri.map((v) => this.mapa[v]);
    for (const [k, e] of Object.entries(indice.escala)) this.deltas.set(k, { i: l(`${k}#i`), d: l(`${k}#d`), e });
    this.reposo = new Float32Array(this.base.length); this.pos = new Float32Array(this.base.length);
    const z = (g: number): M3 => [Math.cos(g * RAD), -Math.sin(g * RAD), 0, Math.sin(g * RAD), Math.cos(g * RAD), 0, 0, 0, 1];
    const x = (g: number): M3 => [1, 0, 0, 0, Math.cos(g * RAD), -Math.sin(g * RAD), 0, Math.sin(g * RAD), Math.cos(g * RAD)];
    const p = indice.pose; this.rot = { brazo0: z(p.brazo), brazo1: z(-p.brazo), ante: x(p.antebrazo), pierna0: z(p.pierna), pierna1: z(-p.pierna) };
  }

  /** `controles` va de -1 a 1; `moldes`, de 0 a 1, es lo que hacen las prendas interiores. */
  calcular(controles: Record<string, number>, moldes: Record<string, number> = {}, borrador = false): void {
    const r = this.reposo; r.set(this.base);
    const sumar = (k: string, w: number) => {
      const t = this.deltas.get(k); if (!t) throw new Error(`Deformación desconocida: ${k}`);
      const f = w * t.e; for (let j = 0; j < t.i.length; j++) { const v = t.i[j] * 3, q = j * 3; r[v] += t.d[q] * f; r[v + 1] += t.d[q + 1] * f; r[v + 2] += t.d[q + 2] * f; }
    };
    for (const [k, w] of Object.entries(controles)) if (w) sumar(k + (w > 0 ? '+' : '-'), Math.min(1, Math.abs(w)));
    for (const [k, w] of Object.entries(moldes)) if (w) sumar(`molde:${k}`, w);
    this.indice.articulaciones.forEach((vs, a) => { for (let k = 0; k < 3; k++) { let s = 0; for (const v of vs) s += r[v * 3 + k]; this.art[a * 3 + k] = s / vs.length; } });
    this.pos.set(r); this.piso = 0;
    this.posar(this.pos, this.pesos, r.length / 3);
    let y = 1e9; for (let i = 1; i < NB * 3; i += 3) if (this.pos[i] < y) y = this.pos[i];
    this.piso = -y; for (let i = 1; i < this.pos.length; i += 3) this.pos[i] -= y;
    normales(this.pos, this.triForma, this.normal);
    // Fuera de la cara las normales se suavizan: el tono sale como mancha limpia
    const lim = this.ojos[1] - 0.13, t = this.tmp;
    for (let n = borrador ? 4 : 0; n < 5; n++) { t.set(this.normal); suavizarFuera(this.normal, this.vec, t, this.base, lim, this.ojos[1] + 0.022, n); }
    normalizar(this.normal); if (!borrador) this.grilla.armar(this.pos, NB);
  }

  /** Vértice de piel más cercano caminando por la malla desde uno conocido. Aproximado y muy barato: solo para borradores. */
  caminar(x: number, y: number, z: number, desde: number): number {
    const p = this.pos, { ini, lista } = this.vec; let m = desde, a = p[m * 3] - x, b = p[m * 3 + 1] - y, c = p[m * 3 + 2] - z, md = a * a + b * b + c * c;
    for (let paso = 0; paso < 12; paso++) {
      const o = m; for (let j = ini[o], f = ini[o + 1]; j < f; j++) { const v = lista[j] * 3; a = p[v] - x; b = p[v + 1] - y; c = p[v + 2] - z; const q = a * a + b * b + c * c; if (q < md) { md = q; m = lista[j]; } }
      if (m === o) break;
    }
    return m;
  }

  /** Lleva puntos de reposo a la pose. `pesos`: 6 por punto (brazos, antebrazos, piernas), 0–255. */
  posar(p: Float32Array, pesos: ArrayLike<number>, cantidad: number): void {
    const a = this.art, R = this.rot;
    for (let i = 0; i < cantidad; i++) {
      const w = i * 6, q = i * 3, x = p[q], y = p[q + 1], z = p[q + 2]; let sx = 0, sy = 0, sz = 0;
      for (let l = 0; l < 2; l++) {
        const wb = pesos[w + l] / 255, wa = pesos[w + 2 + l] / 255, wp = pesos[w + 4 + l] / 255;
        if (wb || wa) {
          const h = l * 3, M = l ? R.brazo1 : R.brazo0; const dx = x - a[h], dy = y - a[h + 1];
          const bx = M[0] * dx + M[1] * dy + a[h], by = M[3] * dx + M[4] * dy + a[h + 1];
          sx += wb * (bx - x); sy += wb * (by - y);
          if (wa) {
            const c = 6 + l * 3, ex = a[c] - a[h], ey = a[c + 1] - a[h + 1], cy = M[3] * ex + M[4] * ey + a[h + 1], cz = a[c + 2], A = R.ante;
            const fy = by - cy, fz = z - cz; sx += wa * (bx - x); sy += wa * (A[4] * fy + A[5] * fz + cy - y); sz += wa * (A[7] * fy + A[8] * fz + cz - z);
          }
        }
        if (wp) { const c = 12 + l * 3, M = l ? R.pierna1 : R.pierna0, dx = x - a[c], dy = y - a[c + 1]; sx += wp * (M[0] * dx + M[1] * dy + a[c] - x); sy += wp * (M[3] * dx + M[4] * dy + a[c + 1] - y); }
      }
      p[q] = x + sx; p[q + 1] = y + sy + this.piso; p[q + 2] = z + sz;
    }
  }
}
function suavizarFuera(n: Float32Array, v: Vecinos, tmp: Float32Array, base: Float32Array, cuello: number, frente: number, paso: number): void {
  const copia = tmp.slice(); suavizar(n, 3, v, tmp);
  for (let i = 0; i < NB; i++) { const y = base[i * 3 + 1]; if (y > cuello && y < frente && paso >= 1) for (let k = 0; k < 3; k++) n[i * 3 + k] = copia[i * 3 + k]; }
}
