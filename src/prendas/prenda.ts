import { leer, type IndicePieza } from '../nucleo/binario.ts';
import { aristasDe, normales, suavizar, vecinos, type Vecinos } from '../nucleo/malla.ts';
import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';

/** Dónde y cómo está puesta una prenda, respecto de su lugar ideal en el cuerpo. */
export interface Puesta { id: string; dx: number; dy: number; dz: number; giro: [number, number, number, number]; escala: number; color: string }
export const EN_SU_LUGAR = { dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1] as [number, number, number, number], escala: 1 };
/** `asentar`: pasadas que emparejan el cambio de talle; las telas sueltas necesitan más. */
export interface Tela { separacion: number; grosor: number; hundir: number; asentar?: number }

/** Lo que cada prenda deja sobre la piel para la siguiente. */
export class Capas {
  /** Espesor acumulado sobre cada vértice de piel. */
  readonly alto = new Float32Array(NB);
  /** Cuánto se hunde la piel tapada (nunca se recorta: no puede quedar un agujero). */
  readonly hundido = new Float32Array(NB);
  private marca = new Float32Array(NB); private tmp = new Float32Array(NB); private espesor = new Float32Array(NB);
  limpiar(): void { this.alto.fill(0); this.hundido.fill(0); }
  sumar(p: Prenda, c: Cuerpo, t: Tela): void {
    const m = this.marca, e = this.espesor; m.fill(0); e.fill(0);
    for (let i = 0; i < p.cantidad; i++) {
      const b = p.cerca[i]; if (b < 0 || p.distancia[i] > 0.05) continue;
      if (p.anillo[i] >= 1) m[b] = 1;
      // Espesor real: cinturas, botones y costuras también empujan a la prenda de arriba
      e[b] = Math.max(e[b], Math.min(0.018, p.distancia[i]) + t.grosor);
    }
    cerrar(m, c.vec, this.tmp, 3); crecer(e, c.vec, this.tmp); crecer(e, c.vec, this.tmp);
    for (let b = 0; b < NB; b++) { this.alto[b] = Math.max(this.alto[b], e[b]); if (m[b]) { this.alto[b] = Math.max(this.alto[b], t.separacion + t.grosor); this.hundido[b] = Math.max(this.hundido[b], t.hundir); } }
  }
}
function crecer(m: Float32Array, v: Vecinos, tmp: Float32Array): void {
  for (let i = 0; i < m.length; i++) { let r = m[i]; for (let j = v.ini[i]; j < v.ini[i + 1]; j++) r = Math.max(r, m[v.lista[j]]); tmp[i] = r; }
  m.set(tmp);
}
/** Dilata y después contrae: une marcas sueltas sin correr el borde. */
function cerrar(m: Float32Array, v: Vecinos, tmp: Float32Array, pasos: number): void {
  for (let s = 0; s < pasos * 2 + 1; s++) {
    const crecer = s < pasos;
    for (let i = 0; i < m.length; i++) {
      let r = m[i]; for (let j = v.ini[i]; j < v.ini[i + 1]; j++) { const x = m[v.lista[j]]; r = crecer ? Math.max(r, x) : Math.min(r, x); }
      tmp[i] = r;
    }
    m.set(tmp);
  }
}

export class Prenda {
  readonly cantidad: number; readonly uv: Float32Array; readonly mapa: Uint16Array; readonly tri: Uint16Array; readonly triForma: Uint16Array;
  /** Posición final, normal, vértice de piel más cercano y distancia a la piel. */
  readonly pos: Float32Array; readonly normal: Float32Array; readonly cerca: Int32Array; readonly distancia: Float32Array;
  /** Punto equivalente en el cuerpo base: con él se leen relieves y mapas. */
  readonly canon: Float32Array;
  /** Anillos hasta el borde de la tela: 0 es el borde. */
  readonly anillo: Uint8Array;
  readonly centro = new Float64Array(3);
  private ref: Uint16Array; private w: Float32Array; private d: Float32Array; private pesos: Float32Array;
  private ajustada: Float32Array; private vec: Vecinos; private tmp: Float32Array; private empuje: Float32Array;

  constructor(datos: ArrayBuffer, private indice: IndicePieza, cuerpo: Cuerpo) {
    const l = <T,>(n: string) => leer(datos, indice.campos, n) as unknown as T;
    this.ref = l('ref'); this.w = l('w'); this.d = l('d'); this.uv = l('uv'); this.mapa = l('mapa'); this.tri = l('tri');
    const n = (this.cantidad = this.ref.length / 3); this.triForma = this.tri.map((v) => this.mapa[v]);
    this.pos = new Float32Array(n * 3); this.normal = new Float32Array(n * 3); this.canon = new Float32Array(n * 3); this.cerca = new Int32Array(n).fill(-1); this.distancia = new Float32Array(n);
    this.ajustada = new Float32Array(n * 3); this.tmp = new Float32Array(n * 3); this.empuje = new Float32Array(n * 3); this.pesos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) this.pesos[i * 6 + j] += this.w[i * 3 + k] * cuerpo.pesos[this.ref[i * 3 + k] * 6 + j];
    const { aristas, borde } = aristasDe(this.triForma); this.vec = vecinos(n, aristas);
    this.anillo = new Uint8Array(n).fill(9); let frente = [...borde]; for (const i of frente) this.anillo[i] = 0;
    for (let a = 1; a < 5; a++) { const sig: number[] = []; for (const i of frente) for (let j = this.vec.ini[i]; j < this.vec.ini[i + 1]; j++) { const q = this.vec.lista[j]; if (this.anillo[q] > a) { this.anillo[q] = a; sig.push(q); } } frente = sig; }
  }

  /** Talle: rehace la forma a partir del cuerpo actual. Solo hace falta cuando cambia el cuerpo. */
  ajustar(c: Cuerpo, asentar = 2): void {
    const p = this.ajustada; this.formar(c.reposo, p); this.neutra ??= this.formar(c.base, new Float32Array(p.length));
    // Se empareja solo el cambio respecto del talle original: los detalles de la prenda no se borran
    const n = this.neutra; for (let i = 0; i < p.length; i++) p[i] -= n[i];
    for (let k = 0; k < asentar; k++) suavizar(p, 3, this.vec, this.tmp, 0.5);
    for (let i = 0; i < p.length; i++) p[i] += n[i];
    c.posar(p, this.pesos, this.cantidad);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < mn[k]) mn[k] = p[i]; if (p[i] > mx[k]) mx[k] = p[i]; }
    for (let k = 0; k < 3; k++) this.centro[k] = (mn[k] + mx[k]) / 2;
  }
  private neutra?: Float32Array;
  private formar(r: Float32Array, p: Float32Array): Float32Array {
    const { ref, w, d } = this, s = [0.1, 0.1, 0.1];
    (['x', 'y', 'z'] as const).forEach((e, k) => { const q = this.indice.escalas[e]; if (q) s[k] = Math.abs(r[q[0] * 3 + k] - r[q[1] * 3 + k]) / q[2]; });
    for (let i = 0; i < this.cantidad * 3; i += 3) for (let k = 0; k < 3; k++) p[i + k] = w[i] * r[ref[i] * 3 + k] + w[i + 1] * r[ref[i + 1] * 3 + k] + w[i + 2] * r[ref[i + 2] * 3 + k] + d[i + k] * s[k];
    return p;
  }

  /** Lugar: aplica posición, giro y escala exactos y separa de la piel y de las capas de abajo lo que la atraviese. */
  colocar(c: Cuerpo, capas: Capas, q: Puesta, t: Tela): void {
    const a = this.ajustada, p = this.pos, o = this.centro, [x, y, z, w] = q.giro, e = q.escala;
    for (let i = 0; i < a.length; i += 3) {
      const u = (a[i] - o[0]) * e, v = (a[i + 1] - o[1]) * e, s = (a[i + 2] - o[2]) * e;
      const tx = 2 * (y * s - z * v), ty = 2 * (z * u - x * s), tz = 2 * (x * v - y * u);
      p[i] = o[0] + u + w * tx + y * tz - z * ty + q.dx; p[i + 1] = o[1] + v + w * ty + z * tx - x * tz + q.dy; p[i + 2] = o[2] + s + w * tz + x * ty - y * tx + q.dz;
    }
    const f = this.empuje;
    for (let pasada = 0; pasada < 7; pasada++) {
      f.fill(0); let hubo = false;
      for (let i = 0; i < this.cantidad; i++) {
        const j = i * 3; const b = c.grilla.cercano(p[j], p[j + 1], p[j + 2], 0.12); this.cerca[i] = b; if (b < 0) { this.distancia[i] = 1; continue; }
        const k = b * 3, n = c.normal, h = (p[j] - c.pos[k]) * n[k] + (p[j + 1] - c.pos[k + 1]) * n[k + 1] + (p[j + 2] - c.pos[k + 2]) * n[k + 2];
        const falta = t.separacion + capas.alto[b] - h; this.distancia[i] = Math.max(h, h + falta);
        if (falta > (pasada > 2 ? 0.0004 : 0)) { hubo = true; f[j] = n[k] * falta; f[j + 1] = n[k + 1] * falta; f[j + 2] = n[k + 2] * falta; }
      }
      if (!hubo) break;
      // Las dos primeras pasadas reparten el empuje para que la tela no quede con picos
      if (pasada < 2) suavizar(f, 3, this.vec, this.tmp, 0.35);
      for (let i = 0; i < p.length; i++) p[i] += f[i];
    }
    normales(p, this.triForma, this.normal);
    const cn = this.canon;
    for (let i = 0; i < this.cantidad; i++) for (let k = 0; k < 3; k++) { const b = this.cerca[i], j = i * 3 + k; cn[j] = b < 0 ? 9 : c.base[b * 3 + k] + p[j] - c.pos[b * 3 + k]; }
    suavizar(cn, 3, this.vec, this.tmp, 0.5);
  }
}
