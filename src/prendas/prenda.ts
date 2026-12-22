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
  /** Copia del estado, para rehacer solo desde una prenda en adelante. */
  copiar(d: Capas): void { d.alto.set(this.alto); d.hundido.set(this.hundido); }
  private zona = new Uint16Array(NB); private visto = new Uint8Array(NB);
  sumar(p: Prenda, c: Cuerpo, t: Tela): void {
    const m = this.marca, e = this.espesor, z = this.zona, visto = this.visto, v = c.vec; m.fill(0); e.fill(0); visto.fill(0); let n = 0;
    for (let i = 0; i < p.cantidad; i++) {
      const b = p.cerca[i]; if (b < 0 || p.distancia[i] > 0.05) continue;
      if (!visto[b]) { visto[b] = 1; z[n++] = b; }
      if (p.anillo[i] >= 1) m[b] = 1;
      // Espesor real: cinturas, botones y costuras también empujan a la prenda de arriba
      e[b] = Math.max(e[b], Math.min(0.018, p.distancia[i]) + t.grosor);
    }
    // Solo se recorre la zona tapada más tres anillos de vecinos
    let desde = 0; for (let a = 0; a < 3; a++) { const hasta = n; for (let q = desde; q < hasta; q++) for (let j = v.ini[z[q]]; j < v.ini[z[q] + 1]; j++) { const w = v.lista[j]; if (!visto[w]) { visto[w] = 1; z[n++] = w; } } desde = hasta; }
    const zona = z.subarray(0, n);
    // Dilatar y después contraer une marcas sueltas sin correr el borde
    for (let s = 0; s < 7; s++) extremo(m, v, zona, this.tmp, s < 3);
    extremo(e, v, zona, this.tmp, true); extremo(e, v, zona, this.tmp, true);
    for (const b of zona) { if (e[b] > this.alto[b]) this.alto[b] = e[b]; if (m[b]) { this.alto[b] = Math.max(this.alto[b], t.separacion + t.grosor); this.hundido[b] = Math.max(this.hundido[b], t.hundir); } }
  }
}
function extremo(m: Float32Array, v: Vecinos, zona: Uint16Array, tmp: Float32Array, mayor: boolean): void {
  for (let q = 0; q < zona.length; q++) { const i = zona[q]; let r = m[i]; for (let j = v.ini[i], f = v.ini[i + 1]; j < f; j++) { const x = m[v.lista[j]]; if (mayor ? x > r : x < r) r = x; } tmp[i] = r; }
  for (let q = 0; q < zona.length; q++) m[zona[q]] = tmp[zona[q]];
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

  /** En rincones como la axila la tela rebota entre dos pieles. Lo que sigue adentro se apoya sobre un punto de piel cercano que quede libre. */
  private destrabar(c: Cuerpo, capas: Capas, t: Tela): void {
    const p = this.pos, n = c.normal, { ini, lista } = c.vec;
    const hondo = (x: number, y: number, z: number, pista: number) => { const b = c.grilla.cercano(x, y, z, 0.12, pista); return b < 0 ? 0 : -((x - c.pos[b * 3]) * n[b * 3] + (y - c.pos[b * 3 + 1]) * n[b * 3 + 1] + (z - c.pos[b * 3 + 2]) * n[b * 3 + 2]) - capas.hundido[b]; };
    for (let i = 0; i < this.cantidad; i++) {
      const b = this.cerca[i], j = i * 3; if (b < 0) continue; let mejor = hondo(p[j], p[j + 1], p[j + 2], b); if (mejor < 0.001) continue;
      const vistos = new Set<number>([b, this.ref[j], this.ref[j + 1], this.ref[j + 2]]); let q = [p[j], p[j + 1], p[j + 2]], de = b;
      for (const v of vistos) {
        if (v >= n.length / 3) continue; const a = t.separacion + capas.alto[v], x = c.pos[v * 3] + n[v * 3] * a, y = c.pos[v * 3 + 1] + n[v * 3 + 1] * a, z = c.pos[v * 3 + 2] + n[v * 3 + 2] * a, h = hondo(x, y, z, v);
        if (h < mejor - 0.0005) { mejor = h; q = [x, y, z]; de = v; } if (mejor < 0.001) break;
        if (vistos.size < 60) for (let k = ini[v]; k < ini[v + 1]; k++) vistos.add(lista[k]);
      }
      p[j] = q[0]; p[j + 1] = q[1]; p[j + 2] = q[2]; this.cerca[i] = de;
    }
  }

  /** Lugar: aplica posición, giro y escala exactos y separa de la piel y de las capas de abajo lo que la atraviese. */
  colocar(c: Cuerpo, capas: Capas, q: Puesta, t: Tela, borrador = false): void {
    const pasadas = borrador ? 2 : 7;
    const a = this.ajustada, p = this.pos, o = this.centro, [x, y, z, w] = q.giro, e = q.escala;
    for (let i = 0; i < a.length; i += 3) {
      const u = (a[i] - o[0]) * e, v = (a[i + 1] - o[1]) * e, s = (a[i + 2] - o[2]) * e;
      const tx = 2 * (y * s - z * v), ty = 2 * (z * u - x * s), tz = 2 * (x * v - y * u);
      p[i] = o[0] + u + w * tx + y * tz - z * ty + q.dx; p[i + 1] = o[1] + v + w * ty + z * tx - x * tz + q.dy; p[i + 2] = o[2] + s + w * tz + x * ty - y * tx + q.dz;
    }
    const f = this.empuje;
    for (let pasada = 0; pasada < pasadas; pasada++) {
      f.fill(0); let hubo = false;
      for (let i = 0; i < this.cantidad; i++) {
        const j = i * 3; const pista = this.cerca[i], b = borrador && pista >= 0 ? c.caminar(p[j], p[j + 1], p[j + 2], pista) : c.grilla.cercano(p[j], p[j + 1], p[j + 2], 0.12, pista); this.cerca[i] = b; if (b < 0) { this.distancia[i] = 1; continue; }
        const k = b * 3, n = c.normal, h = (p[j] - c.pos[k]) * n[k] + (p[j + 1] - c.pos[k + 1]) * n[k + 1] + (p[j + 2] - c.pos[k + 2]) * n[k + 2];
        const falta = t.separacion + capas.alto[b] - h; this.distancia[i] = Math.max(h, h + falta);
        if (falta > (pasada > 2 ? 0.0004 : 0)) { hubo = true; f[j] = n[k] * falta; f[j + 1] = n[k + 1] * falta; f[j + 2] = n[k + 2] * falta; }
      }
      if (!hubo) break;
      // Las dos primeras pasadas reparten el empuje para que la tela no quede con picos
      if (pasada < 2) suavizar(f, 3, this.vec, this.tmp, 0.35);
      for (let i = 0; i < p.length; i++) p[i] += f[i];
    }
    if (!borrador && t.separacion >= 0) this.destrabar(c, capas, t);
    normales(p, this.triForma, this.normal);
    const cn = this.canon;
    for (let i = 0; i < this.cantidad; i++) for (let k = 0; k < 3; k++) { const b = this.cerca[i], j = i * 3 + k; cn[j] = b < 0 ? 9 : c.base[b * 3 + k] + p[j] - c.pos[b * 3 + k]; }
    suavizar(cn, 3, this.vec, this.tmp, 0.5);
  }
}
