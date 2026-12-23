import { leer, type IndicePieza } from '../nucleo/binario.ts';
import { aristasDe, normales, suavizar, vecinos, type Vecinos } from '../nucleo/malla.ts';
import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import { Encimado } from './encimado.ts';
import { Molde, type Corte, type Entalle } from './molde.ts';

/** Estampado sobre una parte: tres tintas y su lugar en el paño (metros y grados). */
export interface Estampa { id: string; tintas: [string, string, string]; escala: number; giro: number; x: number; y: number }
export const ACABADOS = ['estampado', 'bordado', 'parche', 'relieve', 'metal'] as const;
/** Logo apoyado en la tela. `tri`, `a` y `b` dicen el punto de la prenda; `tam` es el lado mayor, en metros. */
export interface Logo { id: string; tri: number; a: number; b: number; tam: number; giro: number; acabado: (typeof ACABADOS)[number]; /** Un solo color, en lugar de los del dibujo. */ tinta: string | null; /** Color de la base del parche. */ fondo: string; /** Se repite por toda la tela. */ repite: boolean }
export const LOGOS_MAX = 4;
export interface Parte { color: string; tela: string; estampa: Estampa | null }
/** Todo lo que se puede cambiar de una prenda además de su lugar. Lo que falta sale de la ficha. */
export interface Arreglo { tela: string; estampa: Estampa | null; /** Sin valor: igual que el cuerpo de la prenda. */ mangas: Parte | null; detalle: Parte | null; calce: number; arremangue: number; /** 0 a 1; sin valor, lo que traiga la tela. */ transparencia: number | null; brillo: number | null; desgaste: number; roturas: number; arrugas: number; logos: Logo[] }
/** Dónde y cómo está puesta una prenda, respecto de su lugar ideal en el cuerpo. */
export type Puesta = { id: string; dx: number; dy: number; dz: number; giro: [number, number, number, number]; escala: number; color: string } & Partial<Arreglo>
/** Corrida menos que esto, la prenda sigue centrada en el cuerpo y no cambia de golpe la forma de apoyarse. */
const EN_EJE = 0.03;
export const EN_SU_LUGAR = { dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1] as [number, number, number, number], escala: 1 };
/** `asentar`: pasadas que emparejan el cambio de talle; las telas sueltas necesitan más. */
export interface Tela { separacion: number; grosor: number; hundir: number; asentar?: number; /** Altura (en el cuerpo base) desde la que se separa de la piel; más abajo manda la forma de la prenda. */ desde?: number }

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
  /** Hasta dónde puede abultar lo de adentro sin asomar por la prenda de afuera. */
  static aplastar(l: { p: Prenda; t: Tela }[], c: Cuerpo, hundido?: Float32Array, borrador = false): void {
    if (l.length < 2) { for (const { p } of l) p.vista.set(p.pos); return; }
    const { T, x, m, z, propio, zona, visto } = APLASTAR, v = c.vec, { ini, lista } = v, n = c.normal, R = borrador ? 2 : 4; T.fill(9);
    // Cada triángulo cubre varios puntos de piel: manda el que menos se hundió
    const firme = (b: number): number => { let r = hundido![b]; for (let j = ini[b]; j < ini[b + 1]; j++) { const w = hundido![lista[j]]; if (w < r) r = w; } return r; };
    for (let k = l.length - 1; k >= 0; k--) {
      const { p, t } = l[k], u = p.vista; propio.fill(9); u.set(p.pos);
      for (let i = 0; i < p.cantidad; i++) { const b = p.cerca[i]; if (b < 0) continue; let h = p.distancia[i]; if (h > -0.006 && h < 0.25 && T[b] < 9 && h > T[b] - 0.003) { const lim = Math.max(-0.006, hundido ? 0.0055 - firme(b) : -0.006, T[b] - 0.003); if (h > lim) { /* Metida adentro, la tela suelta también se junta de costado */ const f = 0.03 / (0.03 + Math.max(0, h - lim - 0.01)); for (let q = 0; q < 3; q++) { const o = c.pos[b * 3 + q], e = n[b * 3 + q]; u[i * 3 + q] = o + e * lim + (u[i * 3 + q] - o - e * h) * f; } h = lim; } } if (h < propio[b] && h < 0.25) propio[b] = Math.max(-0.003, h); }
      if (!k) break; if (!borrador) for (const [, , , b, h] of p.medios(c)) if (h < propio[b]) propio[b] = Math.max(-0.003, h);
      // Solo se recorre lo tapado y unos anillos alrededor
      let q = 0; visto.fill(0); for (let b = 0; b < NB; b++) { m[b] = 0; if (propio[b] < 9) { m[b] = 1; visto[b] = 1; zona[q++] = b; } }
      for (let a = 0, desde = 0; a < R; a++) { const hasta = q; for (; desde < hasta; desde++) { const b = zona[desde]; for (let j = ini[b]; j < ini[b + 1]; j++) if (!visto[lista[j]]) { visto[lista[j]] = 1; zona[q++] = lista[j]; } } }
      const cual = zona.subarray(0, q); for (let s = 0; s < R * 2; s++) extremo(m, v, cual, z, s < R);
      for (let s = 0; s < R; s++) { for (const b of cual) x[b] = propio[b]; for (const b of cual) if (x[b] === 9) for (let j = ini[b]; j < ini[b + 1]; j++) if (visto[lista[j]] && x[lista[j]] < propio[b]) propio[b] = x[lista[j]]; }
      for (const b of cual) if (propio[b] < 9 && m[b]) T[b] = Math.min(T[b], propio[b] - t.grosor * 0.3);
    }
  }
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
const APLASTAR = { T: new Float32Array(NB), x: new Float32Array(NB), m: new Float32Array(NB), z: new Float32Array(NB), propio: new Float32Array(NB), zona: new Uint16Array(NB), visto: new Uint8Array(NB) };
function extremo(m: Float32Array, v: Vecinos, zona: Uint16Array, tmp: Float32Array, mayor: boolean): void {
  for (let q = 0; q < zona.length; q++) { const i = zona[q]; let r = m[i]; for (let j = v.ini[i], f = v.ini[i + 1]; j < f; j++) { const x = m[v.lista[j]]; if (mayor ? x > r : x < r) r = x; } tmp[i] = r; }
  for (let q = 0; q < zona.length; q++) m[zona[q]] = tmp[zona[q]];
}

export class Prenda {
  readonly cantidad: number; readonly uv: Float32Array; readonly mapa: Uint16Array; readonly tri: Uint16Array; readonly triForma: Uint16Array;
  /** Posición final, normal, vértice de piel más cercano y distancia a la piel. */
  readonly pos: Float32Array; /** Lo que se dibuja: `pos` apretada por las prendas de afuera. */ readonly vista: Float32Array; readonly molde: Molde; readonly normal: Float32Array; readonly cerca: Int32Array; readonly distancia: Float32Array;
  /** Punto equivalente en el cuerpo base: con él se leen relieves y mapas. */
  readonly canon: Float32Array;
  /** Anillos hasta el borde de la tela: 0 es el borde. */
  readonly anillo: Uint8Array;
  readonly centro = new Float64Array(3);
  /** Cuánto acompaña cada punto al pie cuando se dobla por un taco. Un calzado que ya viene con la forma del taco no lleva. */ private pies: Float32Array | undefined;
  private ref: Uint16Array; private w: Float32Array; private d: Float32Array; private pesos: Float32Array;
  readonly ajustada: Float32Array; readonly vec: Vecinos; private tmp: Float32Array; private empuje: Float32Array;

  constructor(datos: ArrayBuffer, private indice: IndicePieza, cuerpo: Cuerpo) {
    const l = <T,>(n: string) => leer(datos, indice.campos, n) as unknown as T;
    this.ref = l('ref'); this.w = l('w'); this.d = l('d'); this.uv = l('uv'); this.mapa = l('mapa'); this.tri = l('tri');
    const n = (this.cantidad = this.ref.length / 3); this.triForma = this.tri.map((v) => this.mapa[v]);
    this.pos = new Float32Array(n * 3); this.vista = this.pos.slice(); this.apoyo = this.pos.slice(); this.normal = new Float32Array(n * 3); this.canon = new Float32Array(n * 3); this.cerca = new Int32Array(n).fill(-1); this.distancia = new Float32Array(n);
    this.ajustada = new Float32Array(n * 3); this.tmp = new Float32Array(n * 3); this.empuje = new Float32Array(n * 3); this.pesos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) this.pesos[i * 6 + j] += this.w[i * 3 + k] * cuerpo.pesos[this.ref[i * 3 + k] * 6 + j];
    const { aristas, borde } = aristasDe(this.triForma); this.vec = vecinos(n, aristas);
    this.anillo = new Uint8Array(n).fill(9); let frente = [...borde]; for (const i of frente) this.anillo[i] = 0;
    for (let a = 1; a < 5; a++) { const sig: number[] = []; for (const i of frente) for (let j = this.vec.ini[i]; j < this.vec.ini[i + 1]; j++) { const q = this.vec.lista[j]; if (this.anillo[q] > a) { this.anillo[q] = a; sig.push(q); } } frente = sig; }
    this.neutra = this.formar(cuerpo.base, new Float32Array(n * 3)); if (indice.pies) this.pies = cuerpo.pesosPie(this.neutra); else if (indice.pies === undefined) { const q = cuerpo.pesosPies, z = new Float32Array(n * 2); let hay = false; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const x = this.w[i * 3 + k] * q[this.ref[i * 3 + k] * 2 + j]; z[i * 2 + j] += x; hay ||= x > 0; } if (hay) this.pies = z; } this.aristas = aristas; this.pesosVivos = this.pesos.slice(); this.molde = new Molde(/* lo cargado por quien juega trae el dibujo y los paños por separado */ indice.campos.pano ? l<Float32Array>('pano') : this.uv, this.mapa, this.tri, this.triForma, this.vec, this.neutra, this.pesos, borde, cuerpo);
  }

  /** De qué puntos de la piel sale cada punto de la prenda, y con cuánto peso. */ apoyos(): { ref: Uint16Array; peso: Float32Array } { return { ref: this.ref, peso: this.w }; }
  /** Lleva tela dibujada aunque no tenga calce: ropa interior. */ pano = false; /** Armazón: se escala entero, sin deformarse con la piel. */ rigida = false;
  /** Talle: rehace la forma a partir del cuerpo actual. Solo hace falta cuando cambia el cuerpo. */
  ajustar(c: Cuerpo, asentar = 2, corte?: Corte, entalle?: Entalle, borrador = false): void {
    const p = this.ajustada; this.formar(c.reposo, p);
    // Se empareja solo el cambio respecto del talle original: los detalles de la prenda no se borran
    const n = this.neutra; for (let i = 0; i < p.length; i++) p[i] -= n[i];
    for (let k = 0; k < asentar; k++) suavizar(p, 3, this.vec, this.tmp, 0.5);
    for (let i = 0; i < p.length; i++) p[i] += n[i];
    if (this.rigida) this.enderezar(p);
    let w = this.pesos; if (corte) this.ordenarPartes(c);
    this.holgado = !!corte && !!entalle; this.envuelve = !!corte?.capa;
    if (corte && entalle) { const { ref, w: b, apoyo: a } = this, r = c.reposo; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) a[i + k] = b[i] * r[ref[i] * 3 + k] + b[i + 1] * r[ref[i + 1] * 3 + k] + b[i + 2] * r[ref[i + 2] * 3 + k]; this.molde.entallar(p, a, corte, entalle, c, this.pesosVivos); w = this.pesosVivos; }
    if ((corte || this.pano) && !borrador) this.molde.desplegar(p);
    if (!borrador || !this.largas.length) this.medirLargas(p);
    c.posar(p, w, this.cantidad, this.pies); if (c.sostiene[0] || c.sostiene[1]) { const y = c.piso; for (let i = 1; i < p.length; i += 3) p[i] -= y; c.agarre.mover(c, c.sostiene, p, this.cantidad, this.ref, this.w); for (let i = 1; i < p.length; i += 3) p[i] += y; } if (this.rigida) this.apoyar(c, p);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < mn[k]) mn[k] = p[i]; if (p[i] > mx[k]) mx[k] = p[i]; }
    for (let k = 0; k < 3; k++) this.centro[k] = (mn[k] + mx[k]) / 2;
  }
  /** Reemplaza la forma amoldada por la original, corrida y escalada por eje como mejor le calce. */
  private enderezar(p: Float32Array): void {
    const o = this.neutra, n = this.cantidad; for (let k = 0; k < 3; k++) { let a = 0, b = 0, xy = 0, xx = 0; for (let i = k; i < p.length; i += 3) { a += o[i] / n; b += p[i] / n; } for (let i = k; i < p.length; i += 3) { xy += (o[i] - a) * (p[i] - b); xx += (o[i] - a) ** 2; } const e = Math.max(0.8, Math.min(1.3, xy / xx)); for (let i = k; i < p.length; i += 3) p[i] = b + (o[i] - a) * e; }
  }
  /** Lleva el armazón hacia adelante o hacia atrás hasta que toca la nariz: ni flota ni se clava. */
  private apoyar(c: Cuerpo, p: Float32Array): void {
    let z0 = 9, z1 = -9; for (let i = 2; i < p.length; i += 3) { z0 = Math.min(z0, p[i]); z1 = Math.max(z1, p[i]); } const lim = z1 - (z1 - z0) * 0.3;
    for (let v = 0; v < 6; v++) { let m = 0.03; for (let i = 0; i < p.length; i += 3) if (p[i + 2] > lim) { const b = c.grilla.cercano(p[i], p[i + 1], p[i + 2], 0.03) * 3; if (b >= 0) m = Math.min(m, (p[i] - c.pos[b]) * c.normal[b] + (p[i + 1] - c.pos[b + 1]) * c.normal[b + 1] + (p[i + 2] - c.pos[b + 2]) * c.normal[b + 2]); } const d = 0.0006 - m; if (Math.abs(d) < 0.0004) break; for (let i = 2; i < p.length; i += 3) p[i] += d; }
  }
  /** Altura en reposo del borde de arriba según el cuerpo actual, mirando en cada dirección: con panza, adelante baja. */
  techo(c: Cuerpo): (x: number, z: number) => number {
    const S = 24, H = new Float32Array(S).fill(-9), r = c.reposo, l: number[] = []; let max = -9, z0 = 0; for (let i = 0; i < this.ref.length; i += 3) { const b = this.ref[i] * 3; max = Math.max(max, r[b + 1]); l.push(b); }
    let n = 0; for (const b of l) if (r[b + 1] > max - 0.12) { z0 += r[b + 2]; n++; } z0 /= n || 1; const en = (x: number, z: number) => (Math.atan2(x, z - z0) / (2 * Math.PI) + 0.5) * S;
    for (const b of l) { const s = Math.round(en(r[b], r[b + 2])) % S; H[s] = Math.max(H[s], r[b + 1]); } for (let s = 0; s < S; s++) if (H[s] < 0) H[s] = Math.max(H[(s + 1) % S], H[(s + S - 1) % S], max - 0.12);
    return (x, z) => { const a = en(x, z), s = Math.floor(a), f = a - s; return H[s % S] * (1 - f) + H[(s + 1) % S] * f; };
  }
  /** Forma en el cuerpo base, sin arreglos. */ readonly neutra: Float32Array; private apoyo: Float32Array; private pesosVivos: Float32Array; private orden: Encimado | null = null;
  /** Deja calculado qué parte va sobre cuál. */ ordenarPartes(c: Cuerpo): void { this.orden ??= this.encimar(c); }
  private encimar(c: Cuerpo): Encimado { const b = new Float32Array(this.cantidad), w = this.pesos; for (let i = 0; i < b.length; i++) b[i] = (w[i * 6] + w[i * 6 + 1] + w[i * 6 + 2] + w[i * 6 + 3]) / 255; return new Encimado(this.neutra, this.triForma, this.vec, b, c); }
  private formar(r: Float32Array, p: Float32Array): Float32Array {
    const { ref, w, d } = this, s = [0.1, 0.1, 0.1];
    (['x', 'y', 'z'] as const).forEach((e, k) => { const q = this.indice.escalas[e]; if (q) s[k] = Math.abs(r[q[0] * 3 + k] - r[q[1] * 3 + k]) / q[2]; });
    for (let i = 0; i < this.cantidad * 3; i += 3) for (let k = 0; k < 3; k++) p[i + k] = w[i] * r[ref[i] * 3 + k] + w[i + 1] * r[ref[i + 1] * 3 + k] + w[i + 2] * r[ref[i + 2] * 3 + k] + d[i + k] * s[k];
    return p;
  }

  /** En rincones como la axila la tela rebota entre dos pieles. Lo que sigue adentro se apoya sobre un punto de piel cercano que quede libre. */
  /** Puesta en su lugar, la mitad izquierda de la tela no pasa a la derecha: si pasara, se daría vuelta y se abriría un tajo. */
  private sinCruzar(dx: number): void { const a = this.ajustada, p = this.pos; for (let j = 0; j < a.length; j += 3) if (Math.abs(a[j]) < 0.05) { const s = a[j] < -1e-4 ? -1 : a[j] > 1e-4 ? 1 : 0, m = Math.min(Math.abs(a[j]) * 0.3, 0.004); if ((p[j] - dx) * s < m) p[j] = dx + s * m; } }
  private destrabar(c: Cuerpo, capas: Capas, t: Tela, enEje: boolean): void {
    const p = this.pos, n = c.normal, { ini, lista } = c.vec;
    const hondo = (x: number, y: number, z: number, pista: number) => { const b = c.grilla.cercano(x, y, z, 0.12, pista); return b < 0 ? 0 : -((x - c.pos[b * 3]) * n[b * 3] + (y - c.pos[b * 3 + 1]) * n[b * 3 + 1] + (z - c.pos[b * 3 + 2]) * n[b * 3 + 2]) - capas.hundido[b]; };
    for (let i = 0; i < this.cantidad; i++) {
      const b = this.cerca[i], j = i * 3; if (b < 0 || (t.desde && this.neutra[j + 1] < t.desde) || this.ajena(c, i, b)) continue; let mejor = hondo(p[j], p[j + 1], p[j + 2], b); if (mejor < 0.001) continue;
      if (enEje && Math.abs(this.ajustada[j]) < 0.05 && this.ajustada[j + 2] > 0.05) {
        // Entre los pechos la tela sale hacia adelante, no hacia el costado
        const g = this.normal; let k = 1; for (; k <= 14; k++) if (hondo(p[j] + g[j] * k * 0.003, p[j + 1] + g[j + 1] * k * 0.003, p[j + 2] + g[j + 2] * k * 0.003, b) < -0.001) break;
        if (k <= 14) { for (let v = 0; v < 3; v++) p[j + v] += g[j + v] * k * 0.003; continue; }
      }
      const vistos = new Set<number>([b, this.ref[j], this.ref[j + 1], this.ref[j + 2]]); let q = [p[j], p[j + 1], p[j + 2]], de = b;
      for (const v of vistos) {
        if (v >= n.length / 3) continue; const a = t.separacion + capas.alto[v], x = c.pos[v * 3] + n[v * 3] * a, y = c.pos[v * 3 + 1] + n[v * 3 + 1] * a, z = c.pos[v * 3 + 2] + n[v * 3 + 2] * a, h = hondo(x, y, z, v);
        if (h < mejor - 0.0005) { mejor = h; q = [x, y, z]; de = v; } if (mejor < 0.001) break;
        if (vistos.size < 60) for (let k = ini[v]; k < ini[v + 1]; k++) vistos.add(lista[k]);
      }
      p[j] = q[0]; p[j + 1] = q[1]; p[j + 2] = q[2]; this.cerca[i] = de;
    }
  }

  /** Con ropa suelta, la manga queda más cerca del torso que del brazo: cada tela se aparta solo de su propia parte del cuerpo. */
  private envuelve = false; private holgado = false; /** Lejos de su lugar, la manga ya no envuelve el brazo: se apoya en lo que tenga debajo. */ private corrida = false; /** Costados que quedaron dentro del cuerpo: no se ven y no empujan. */ private metida = new Uint8Array(0);
  /** Prenda corrida: lo que quedó metido en el cuerpo sale hacia el lado que le toca (el frente adelante, la espalda atrás) y no hacia la piel más cercana, que puede ser la del lado contrario. */
  private asomar(c: Cuerpo, capas: Capas, t: Tela): void {
    const p = this.pos, g = this.normal, P = c.pos, N = c.normal, PASO = 0.015, m = this.metida.length ? this.metida.fill(0) : (this.metida = new Uint8Array(this.cantidad));
    let b = -1; const fuera = (x: number, y: number, z: number) => { b = c.grilla.cercano(x, y, z, 0.2, b); if (b < 0) return 1; const k = b * 3; return (x - P[k]) * N[k] + (y - P[k + 1]) * N[k + 1] + (z - P[k + 2]) * N[k + 2] - t.separacion - capas.alto[b]; };
    for (let i = 0; i < this.cantidad; i++) {
      const j = i * 3, x = p[j], y = p[j + 1], z = p[j + 2]; b = this.cerca[i]; let a = fuera(x, y, z); if (a > -0.012 || b < 0) continue; const k = b * 3; if (a > -0.05 && N[k] * g[j] + N[k + 1] * g[j + 1] + N[k + 2] * g[j + 2] > 0.5) continue;
      m[i] = 1; if (Math.abs(g[j + 2]) < 0.2) continue; const s = Math.sign(g[j + 2]) * PASO;
      for (let n = 1; n <= 20; n++) { const e = fuera(x, y, z + n * s); if (e >= 0) { p[j + 2] = z + (n - e / (e - a)) * s; this.cerca[i] = b; m[i] = 0; break; } a = e; }
    }
  }
  private ajena(c: Cuerpo, i: number, b: number): boolean { if (!this.holgado || this.envuelve) return false; const w = this.pesosVivos, q = c.pesos, a = i * 6, d = b * 6, e = w[a] + w[a + 1] + w[a + 2] + w[a + 3] - q[d] - q[d + 1] - q[d + 2] - q[d + 3]; return e < -128 || (e > 128 && !this.corrida); }
  /** Punto de piel que le toca a un vértice: el más cercano, salvo que sea de otra parte del cuerpo. */
  private propia(c: Cuerpo, i: number, b: number, p: ArrayLike<number> = this.pos, j = i * 3): number { if (this.corrida && this.metida[i]) return -1; if (b < 0 ? !this.holgado : !this.ajena(c, i, b)) return b; for (let k = 0; k < 3; k++) if (this.ref[i * 3 + k] < NB) { const q = c.caminar(p[j], p[j + 1], p[j + 2], this.ref[i * 3 + k]); if (!this.ajena(c, i, q)) return q; } return -1; }
  /** Lo último que se buscó para cada vértice: si no se movió, la piel más cercana es la misma. */
  private buscado = new Float32Array(0); private hallado = new Int32Array(0); private vez = -1;
  private pielDe(c: Cuerpo, i: number): number {
    const p = this.pos, q = this.buscado, j = i * 3, h = this.hallado[i]; if (h >= -1 && q[j] === p[j] && q[j + 1] === p[j + 1] && q[j + 2] === p[j + 2]) return h;
    q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2]; const r = this.ref[j], b = this.cerca[i]; return (this.hallado[i] = c.grilla.cercano(p[j], p[j + 1], p[j + 2], 0.12, b >= 0 ? b : h >= 0 ? h : r < NB ? r : -1));
  }
  private medir(c: Cuerpo): void { const p = this.pos, n = c.normal; for (let i = 0; i < this.cantidad; i++) { const j = i * 3, b = (this.cerca[i] = this.propia(c, i, this.pielDe(c, i))), k = b * 3; this.distancia[i] = b < 0 ? 1 : (p[j] - c.pos[k]) * n[k] + (p[j + 1] - c.pos[k + 1]) * n[k + 1] + (p[j + 2] - c.pos[k + 2]) * n[k + 2]; } }
  /** Mitad de cada arista larga y centro de cada triángulo grande: ahí la tela tirante puede cortar la piel aunque sus puntas estén afuera. */
  *medios(c: Cuerpo, solo?: Uint8Array): Generator<[number, number, number, number, number]> {
    const p = this.pos, A = this.largas, n = c.normal; for (let e = 0; e < A.length; e += 3) {
      if (solo && !solo[A[e]] && !solo[A[e + 1]] && !solo[A[e + 2]]) continue;
      const a = A[e] * 3, d = A[e + 1] * 3, g = A[e + 2] * 3, u = g === a ? 0.5 : 1 / 3, v = g === a ? 0 : u, x = p[a] * u + p[d] * u + p[g] * v, y = p[a + 1] * u + p[d + 1] * u + p[g + 1] * v, z = p[a + 2] * u + p[d + 2] * u + p[g + 2] * v;
      const b = c.grilla.cercano(x, y, z, 0.06, this.cerca[A[e]]); if (b < 0 || this.ajena(c, A[e], b)) continue; const k = b * 3; yield [A[e], A[e + 1], A[e + 2], b, (x - c.pos[k]) * n[k] + (y - c.pos[k + 1]) * n[k + 1] + (z - c.pos[k + 2]) * n[k + 2]];
    }
  }
  /** Con ropa suelta, manga y torso se apartan para lados distintos y en la axila queda un tironeo: las aristas estiradas de más se vuelven a juntar, sin entrar en la piel. */
  private aflojar(c: Cuerpo, capas: Capas, t: Tela): void {
    const p = this.pos, a = this.ajustada, q = this.neutra, n = c.normal, { ini, lista } = this.vec, L = (x: Float32Array, i: number, j: number) => Math.hypot(x[i] - x[j], x[i + 1] - x[j + 1], x[i + 2] - x[j + 2]);
    for (let s = 0; s < 12; s++) {
      let hubo = false; for (let i = 0; i < this.cantidad; i++) for (let e = ini[i]; e < ini[i + 1]; e++) {
        const o = lista[e]; if (o < i) continue; const x = i * 3, y = o * 3, l = L(p, x, y), max = Math.max(L(a, x, y), L(q, x, y)) * 2 + 0.008; if (l <= max) continue; hubo = true;
        const f = ((l - max) / l) * 0.5; for (const [u, v] of [[x, y], [y, x]]) { const m = [0, 1, 2].map((k) => p[u + k] + (p[v + k] - p[u + k]) * f), b = this.propia(c, u / 3, c.grilla.cercano(m[0], m[1], m[2], 0.12, this.cerca[u / 3]), m, 0); if (b >= 0) { const h = (m[0] - c.pos[b * 3]) * n[b * 3] + (m[1] - c.pos[b * 3 + 1]) * n[b * 3 + 1] + (m[2] - c.pos[b * 3 + 2]) * n[b * 3 + 2]; if (h < Math.min(t.separacion + capas.alto[b], this.distancia[u / 3]) - 0.0005) continue; this.distancia[u / 3] = h; } this.cerca[u / 3] = b; for (let k = 0; k < 3; k++) p[u + k] = m[k]; }
      }
      if (!hubo) break;
    }
  }
  private largas: Uint16Array = new Uint16Array(0); private aristas: Uint16Array;
  /** Las aristas y los triángulos grandes dependen del cuerpo: en una panza la malla se abre. */
  private medirLargas(q: Float32Array): void {
    const l: number[] = [], largo = (a: number, b: number) => Math.hypot(q[a * 3] - q[b * 3], q[a * 3 + 1] - q[b * 3 + 1], q[a * 3 + 2] - q[b * 3 + 2]) > 0.012, A = this.aristas, F = this.triForma;
    for (let e = 0; e < A.length; e += 2) if (largo(A[e], A[e + 1])) l.push(A[e], A[e + 1], A[e]);
    for (let e = 0; e < F.length; e += 3) if (+largo(F[e], F[e + 1]) + +largo(F[e + 1], F[e + 2]) + +largo(F[e], F[e + 2]) > 1) l.push(F[e], F[e + 1], F[e + 2]); this.largas = Uint16Array.from(l);
  }
  /** `solo`: vértices que se movieron en la pasada anterior; lo demás ya se revisó. */
  private tapar(c: Cuerpo, capas: Capas, solo?: Uint8Array): Uint8Array {
    const movidos = new Uint8Array(this.cantidad);
    const p = this.pos, f = this.empuje, n = c.normal, m = new Float32Array(this.cantidad); f.fill(0);
    for (const [a, d, g, b, h] of this.medios(c, solo)) { const falta = Math.min(0.02, (capas.alto[b] > 0 ? capas.alto[b] * 0.5 : 0) - h); if (falta < 0.0003) continue; for (const i of [a, d, g]) if (falta > m[i]) { m[i] = falta; for (let k = 0; k < 3; k++) f[i * 3 + k] = n[b * 3 + k] * falta; } }
    // Entre dos pliegues el empuje puede meter la punta en la piel de enfrente: ahí se deja como estaba
    for (let i = 0; i < this.cantidad; i++) { if (!m[i]) continue; const j = i * 3, x = p[j] + f[j], y = p[j + 1] + f[j + 1], z = p[j + 2] + f[j + 2], b = c.grilla.cercano(x, y, z, 0.12, this.cerca[i]), k = b * 3; if (b < 0) continue; const h = (x - c.pos[k]) * n[k] + (y - c.pos[k + 1]) * n[k + 1] + (z - c.pos[k + 2]) * n[k + 2]; if (h < Math.min(0, this.distancia[i])) continue; p[j] = x; p[j + 1] = y; p[j + 2] = z; this.cerca[i] = b; this.distancia[i] = h; movidos[i] = 1; }
    return movidos;
  }

  /** Sobre la punta del busto la malla junta triángulos muy chicos y el brillo marcaría un punto: las normales se reparten desde el contorno. */
  private emparejar(c: Cuerpo): void {
    const g = this.normal, { ini, lista } = this.vec, l: number[] = []; for (let i = 0; i < this.cantidad; i++) if (this.cerca[i] >= 0 && c.emparejar[this.cerca[i]] > 0.02 && ini[i + 1] > ini[i]) l.push(i);
    const q = new Float32Array(l.length * 3); for (let n = 0; n < 24; n++) {
      l.forEach((i, m) => { let x = 0, y = 0, z = 0; for (let e = ini[i]; e < ini[i + 1]; e++) { const o = lista[e] * 3; x += g[o]; y += g[o + 1]; z += g[o + 2]; } const f = Math.min(1, c.emparejar[this.cerca[i]] * 1.5), d = Math.hypot(x, y, z) || 1, j = i * 3; q[m * 3] = g[j] + (x / d - g[j]) * f; q[m * 3 + 1] = g[j + 1] + (y / d - g[j + 1]) * f; q[m * 3 + 2] = g[j + 2] + (z / d - g[j + 2]) * f; });
      l.forEach((i, m) => { for (let k = 0; k < 3; k++) g[i * 3 + k] = q[m * 3 + k]; });
    }
  }
  /** Lugar: aplica posición, giro y escala exactos y separa de la piel y de las capas de abajo lo que la atraviese. */
  colocar(c: Cuerpo, capas: Capas, q: Puesta, t: Tela, borrador = false): void {
    const pasadas = borrador ? 2 : 7; if (!this.hallado.length) { this.buscado = new Float32Array(this.pos.length); this.hallado = new Int32Array(this.cantidad); } if (this.vez !== c.grilla.vez) { this.vez = c.grilla.vez; this.hallado.fill(-2); }
    const a = this.ajustada, p = this.pos, o = this.centro, [x, y, z, w] = q.giro, e = q.escala;
    for (let i = 0; i < a.length; i += 3) {
      const u = (a[i] - o[0]) * e, v = (a[i + 1] - o[1]) * e, s = (a[i + 2] - o[2]) * e;
      const tx = 2 * (y * s - z * v), ty = 2 * (z * u - x * s), tz = 2 * (x * v - y * u);
      p[i] = o[0] + u + w * tx + y * tz - z * ty + q.dx; p[i + 1] = o[1] + v + w * ty + z * tx - x * tz + q.dy; p[i + 2] = o[2] + s + w * tz + x * ty - y * tx + q.dz;
    }
    normales(p, this.triForma, this.normal);
    const enEje = Math.abs(q.giro[3]) > 0.9999 && Math.abs(q.dx) < EN_EJE;
    const f = this.empuje, lejos = Math.hypot(q.dx, q.dy, q.dz); this.corrida = t.separacion >= 0 && (lejos > 0.09 || Math.abs(q.dz) > 0.045 || Math.abs(q.giro[3]) < 0.985);
    if (this.corrida) { this.asomar(c, capas, t); normales(p, this.triForma, this.normal); }
    for (let pasada = 0; pasada < pasadas; pasada++) {
      f.fill(0); let hubo = false;
      for (let i = 0; i < this.cantidad; i++) {
        const j = i * 3; if (t.desde && this.neutra[j + 1] < t.desde) { const b = (this.cerca[i] = this.pielDe(c, i)) * 3; /* Un zapato entero manda su forma: lo de encima se separa lo que haga falta */ this.distancia[i] = t.desde < 2 || b < 0 ? 0.002 : Math.max(0.002, (p[j] - c.pos[b]) * c.normal[b] + (p[j + 1] - c.pos[b + 1]) * c.normal[b + 1] + (p[j + 2] - c.pos[b + 2]) * c.normal[b + 2]); continue; } const pista = this.cerca[i], b = this.propia(c, i, borrador && pista >= 0 ? c.caminar(p[j], p[j + 1], p[j + 2], pista) : this.pielDe(c, i)); this.cerca[i] = b; if (b < 0) { this.distancia[i] = 1; continue; }
        const k = b * 3, n = c.normal, h = (p[j] - c.pos[k]) * n[k] + (p[j + 1] - c.pos[k + 1]) * n[k + 1] + (p[j + 2] - c.pos[k + 2]) * n[k + 2];
        const falta = t.separacion + capas.alto[b] - h;
        // Ya fuera de la piel, lo de abajo empuja hacia afuera de la prenda: en un hueco (entre los pechos) la piel mira de costado
        if (h > 0.001 && capas.alto[b] > 0.004 && falta > 0 && Math.abs(n[k + 1]) < 0.5) {
          const g = this.normal, m = n[k] * g[j] + n[k + 1] * g[j + 1] + n[k + 2] * g[j + 2];
          if (m < 0.85) { this.distancia[i] = h; if (pasada < 3 && m > 0) { hubo = true; for (let q = 0; q < 3; q++) f[j + q] = g[j + q] * falta * m; } continue; }
        }
        this.distancia[i] = Math.max(h, h + falta);
        if (falta > (pasada > 2 ? 0.0004 : 0)) {
          hubo = true; let ny = n[k + 1], cuanto = falta;
          // Debajo del busto la piel mira al piso: la tela se separa hacia adelante, sin bajar y cruzarse con la fila siguiente
          if (enEje && this.orden && ny < -0.35 && this.ajustada[j + 2] > 0.05) { ny *= 0.15; const l = n[k] * n[k] + n[k + 2] * n[k + 2] + ny * n[k + 1]; cuanto = Math.min(0.03, falta / Math.max(0.3, l)); }
          f[j] = n[k] * cuanto; f[j + 1] = ny * cuanto; f[j + 2] = n[k + 2] * cuanto;
        }
      }
      if (!hubo) break;
      // Las dos primeras pasadas reparten el empuje para que la tela no quede con picos
      if (pasada < 2) suavizar(f, 3, this.vec, this.tmp, 0.35);
      for (let i = 0; i < p.length; i++) p[i] += f[i];
      if (enEje) this.sinCruzar(q.dx);
    }
    if (!borrador && t.separacion >= 0) this.destrabar(c, capas, t, enEje);
    if (t.separacion >= 0) {
      if (!borrador) for (let k = 0, m: Uint8Array | undefined; k < (t.desde ? 0 : 4); k++) m = this.tapar(c, capas, m);
      if (this.orden) { if (!borrador && this.holgado) this.aflojar(c, capas, t); this.orden.ordenar(p, this.cerca, this.distancia, borrador ? 2 : 5); if (!borrador) this.medir(c); }
    }
    normales(p, this.triForma, this.normal); if (!borrador) this.emparejar(c);
    const cn = this.canon;
    for (let i = 0; i < this.cantidad; i++) for (let k = 0; k < 3; k++) { const b = this.cerca[i], j = i * 3 + k; cn[j] = b < 0 ? 9 : c.base[b * 3 + k] + p[j] - c.pos[b * 3 + k]; }
    suavizar(cn, 3, this.vec, this.tmp, 0.5);
  }
}
