import { leer, type IndiceCuerpo } from '../nucleo/binario.ts';
import { geometria, limitar } from './controles.ts';
import { normales, normalizar, suavizar, vecinos, type Vecinos } from '../nucleo/malla.ts';
import { Grilla } from './grilla.ts';
import { Agarre, type Toma } from '../pose/agarre.ts';

export const NB = 13380; // vértices de piel; del 13380 en adelante son guías de MakeHuman
const ALTO_MINIMO = 1.47;
type M3 = number[];
const RAD = Math.PI / 180;
/** Pose del pie, en grados: cuánto baja la punta desde el tobillo y cuánto suben los dedos para quedar apoyados. */
export interface Pie { giro: number; punta: number }
export const DESCALZO: Pie = { giro: 0, punta: 0 };
const suave = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Malla hm08: deformaciones en reposo, después pose. Todo en metros. */
export class Cuerpo {
  readonly base: Float32Array; readonly uv: Float32Array; readonly mapa: Uint16Array; readonly tri: Uint16Array;
  readonly color: Uint8Array; readonly pesos: Uint8Array; readonly cabeza: Uint8Array; /** Huesos de las poses: 4 por punto y cuánto pesa cada uno. */ readonly huesoI: Uint8Array; readonly huesoW: Uint8Array; /** Zona de moldeado directo de cada vértice (255: ninguna). */ readonly zona: Uint8Array; /** Lo mismo, con las zonas finas de la cara. */ readonly zonaCara: Uint8Array; readonly ojos: [number, number, number];
  readonly controles: string[]; readonly aristas: Uint16Array; readonly vec: Vecinos;
  /** Triángulos sobre vértices de forma (sin duplicados por UV). */
  readonly triForma: Uint16Array;
  readonly reposo: Float32Array; readonly pos: Float32Array; readonly normal = new Float32Array(NB * 3);
  readonly grilla = new Grilla();
  piso = 0; /** Altura total en metros. */ alto = 0;
  private deltas = new Map<string, { i: Uint16Array; d: Int16Array; e: number }>();
  private art: Float64Array = new Float64Array(18);
  private rot: Record<'brazo0' | 'brazo1' | 'ante0' | 'ante1' | 'pierna0' | 'pierna1', M3>;
  private tmp = new Float32Array(NB * 3); private crudas = new Float32Array(NB * 3);
  private izq: Float32Array; private mano: [number[], number[]] = [[], []]; private tronco: number[] = []; private z: (g: number) => M3; private x: (g: number) => M3; /** Qué hace cada mano, izquierda y derecha: se lee al calcular. */ sostiene: [Toma | null, Toma | null] = [null, null]; readonly agarre: Agarre;
  private puestos = new Map<string, number>(); private iniciado = false;
  /** Tobillo, adelante y largo de cada pie: del cuerpo base y del actual. */ private guiaPie: { tobillo: number[]; talon: number[]; punta: number[] }[] = []; private pieBase: MarcoPie[] = []; private pieHoy: MarcoPie[] = []; /** Peso del pie y de los dedos en cada punto de la malla base. */ readonly pesosPies: Float32Array; private plantas: number[] = []; pie: Pie = DESCALZO;
  readonly globos: { g: number[]; piel: number[] }[] = []; private corridos: number[] = [];
  /** Grados que se abrió cada brazo para no atravesar la cadera. */ readonly apertura = [0, 0];

  constructor(datos: ArrayBuffer, private indice: IndiceCuerpo) {
    const l = <T,>(n: string) => leer(datos, indice.campos, n) as unknown as T;
    this.base = l('base'); this.uv = l('uv'); this.mapa = l('mapa'); this.tri = l('tri'); this.color = l('color'); this.pesos = l('pesos'); this.cabeza = l('cabeza'); this.huesoI = l('huesoI'); this.huesoW = l('huesoW'); this.zona = l('zona'); this.zonaCara = l('zonaCara');
    this.aristas = l('aristas'); this.ojos = indice.ojos; this.controles = indice.controles;
    this.vec = vecinos(NB, this.aristas); this.triForma = this.tri.map((v) => this.mapa[v]);
    for (const [k, e] of Object.entries(indice.escala)) this.deltas.set(k, { i: l(`${k}#i`), d: l(`${k}#d`), e });
    this.liso = this.puntaBusto(); for (const { v, f } of this.liso) this.emparejar[v] = f;
    // Reparto izquierda/derecha con transición suave de 4 cm en el centro del cuerpo
    const n = this.base.length / 3; this.izq = new Float32Array(n); for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, (this.base[i * 3] + 0.02) / 0.04)); this.izq[i] = t * t * (3 - 2 * t); }
    // Antebrazo y mano, salteados: alcanza para saber si tocan la cadera
    for (let i = 0; i < NB; i += 5) for (let k = 0; k < 2; k++) if (this.pesos[i * 6 + 2 + k] > 200) this.mano[k].push(i);
    for (let i = 0; i < NB; i++) if (this.pesos[i * 6] + this.pesos[i * 6 + 1] + this.pesos[i * 6 + 2] + this.pesos[i * 6 + 3] < 8 && this.base[i * 3 + 1] < 1.35 && this.base[i * 3 + 1] > 0.45) this.tronco.push(i);
    // Globo ocular (guías) y piel que lo rodea por fuera, para que ningún párpado quede adentro del ojo
    for (const s of [1, -1]) {
      const g: number[] = [], B = this.base, [ex, ey, ez] = this.ojos; for (let i = NB; i < n; i++) if (Math.hypot(B[i * 3] - s * ex, B[i * 3 + 1] - ey, B[i * 3 + 2] - ez + 0.0152) < 0.0175) g.push(i);
      const e = esfera(B, g), piel: number[] = []; for (let i = 0; i < NB; i++) { const d = Math.hypot(B[i * 3] - e[0], B[i * 3 + 1] - e[1], B[i * 3 + 2] - e[2]); if (d > e[3] * 0.985 && d < e[3] * 1.5 && B[i * 3 + 2] > e[2]) piel.push(i); }
      this.globos.push({ g, piel });
    }
    for (const s of [1, -1]) {
      const g = { tobillo: [] as number[], talon: [] as number[], punta: [] as number[] }, B = this.base; for (let i = 0; i < NB; i++) { const y = B[i * 3 + 1], z = B[i * 3 + 2]; if (B[i * 3] * s < 0 || y > 0.095) continue; if (Math.abs(y - 0.08) < 0.012) g.tobillo.push(i); if (y < 0.03 && z < 0) g.talon.push(i); if (y < 0.03 && z > 0.18) g.punta.push(i); if (y < 0.05) this.plantas.push(i); }
      this.guiaPie.push(g); this.pieBase.push(this.marcoPie(this.base, g));
    }
    this.pieHoy = this.pieBase; this.pesosPies = this.pesosPie(this.base);
    this.reposo = new Float32Array(this.base.length); this.pos = new Float32Array(this.base.length);
    this.agarre = new Agarre(indice.huesos); const z = (g: number): M3 => [Math.cos(g * RAD), -Math.sin(g * RAD), 0, Math.sin(g * RAD), Math.cos(g * RAD), 0, 0, 0, 1];
    const x = (g: number): M3 => [1, 0, 0, 0, Math.cos(g * RAD), -Math.sin(g * RAD), 0, Math.sin(g * RAD), Math.cos(g * RAD)];
    const p = indice.pose; this.z = z; this.x = x; this.rot = { brazo0: z(p.brazo), brazo1: z(-p.brazo), ante0: x(p.antebrazo), ante1: x(p.antebrazo), pierna0: z(p.pierna), pierna1: z(-p.pierna) };
  }

  /** `controles` va de -1 a 1; `moldes`, de 0 a 1, es lo que hacen las prendas interiores. */
  /** La segunda piel es lisa: nada se marca en la punta del busto, ni en la piel ni en la ropa que apoya ahí. */
  private liso: { v: number; f: number }[] = [];
  /** Cuánto se empareja la tela apoyada en cada vértice (0 a 1). */ readonly emparejar = new Float32Array(NB);
  private puntaBusto(): { v: number; f: number }[] {
    const B = this.base, { ini, lista } = this.vec, r: { v: number; f: number }[] = [];
    for (const s of [1, -1]) {
      let m = -1, alto = -1; for (let i = 0; i < NB; i++) { const x = B[i * 3] * s, y = B[i * 3 + 1], z = B[i * 3 + 2]; if (x < 0.04 || x > 0.12 || y < 1.18 || y > 1.34 || z < 0.09) continue; let a = 0; for (let j = ini[i]; j < ini[i + 1]; j++) a += B[lista[j] * 3 + 2]; a = z - a / (ini[i + 1] - ini[i]) + z * 0.05; if (a > alto) { alto = a; m = i; } }
      for (let i = 0; i < NB; i++) { const d = Math.hypot(B[i * 3] - B[m * 3], B[i * 3 + 1] - B[m * 3 + 1], B[i * 3 + 2] - B[m * 3 + 2]); if (d < 0.058) { const t = (0.058 - d) / 0.058; r.push({ v: i, f: Math.min(1, t * t * (3 - 2 * t) * 1.25) }); } }
    } return r;
  }
  /** Empareja la punta del busto en cualquier copia de la piel. */
  alisarBusto(p: Float32Array = this.pos): void {
    const { ini, lista } = this.vec, l = this.liso, q = new Float32Array(l.length * 3); for (let n = 0; n < 36; n++) { l.forEach(({ v }, i) => { for (let k = 0; k < 3; k++) { let a = 0; for (let j = ini[v]; j < ini[v + 1]; j++) a += p[lista[j] * 3 + k]; q[i * 3 + k] = a / (ini[v + 1] - ini[v]); } }); l.forEach(({ v, f }, i) => { for (let k = 0; k < 3; k++) p[v * 3 + k] += (q[i * 3 + k] - p[v * 3 + k]) * 0.6 * f; }); }
  }
  calcular(controles: Record<string, number>, moldes: Record<string, number> = {}, borrador = false, pie: Pie = DESCALZO): void {
    const r = this.reposo, izq = this.izq; controles = limitar(geometria(controles));
    for (let j = 0, q = this.corridos; j < q.length; j += 4) for (let k = 0; k < 3; k++) r[q[j] * 3 + k] -= q[j + 1 + k]; this.corridos.length = 0;
    const sumar = (k: string, w: number, lado = '') => {
      const t = this.deltas.get(k); if (!t) throw new Error(`Deformación desconocida: ${k}`);
      const f = w * t.e, I = t.i, d = t.d; for (let j = 0, q = 0; j < I.length; j++, q += 3) { const v = I[j], g = !lado ? f : lado === 'i' ? f * izq[v] : f * (1 - izq[v]), o = v * 3; r[o] += d[q] * g; r[o + 1] += d[q + 1] * g; r[o + 2] += d[q + 2] * g; }
    };
    // Deformaciones pedidas. En borrador se suma solo lo que cambió; el cálculo completo parte siempre de cero y no arrastra error
    const quiere = new Map<string, number>();
    for (const [k, w] of Object.entries(controles)) if (w) { const m = /^(\w+?)(?:\.([id]))?$/.exec(k); if (m) quiere.set(m[1] + (w > 0 ? '+' : '-') + (m[2] ?? ''), Math.min(1, Math.abs(w))); }
    for (const [k, w] of Object.entries(moldes)) if (w) quiere.set(`molde:${k}`, w);
    const hacer = (k: string, w: number) => { const m = /^(.*[+-])([id])$/.exec(k); if (m) sumar(m[1], w, m[2]); else sumar(k, w); };
    if (!borrador || !this.iniciado) { r.set(this.base); this.puestos.clear(); this.iniciado = true; }
    for (const [k, w] of this.puestos) if (!quiere.has(k)) hacer(k, -w);
    for (const [k, w] of quiere) { const d = w - (this.puestos.get(k) ?? 0); if (d) hacer(k, d); }
    this.puestos = quiere;
    // Los párpados se apoyan sobre el ojo, no se meten adentro
    for (const { g, piel } of this.globos) { const e = esfera(r, g), R = e[3] * 1.012; for (const v of piel) { const x = r[v * 3] - e[0], y = r[v * 3 + 1] - e[1], z = r[v * 3 + 2] - e[2], d = Math.sqrt(x * x + y * y + z * z); if (d >= R) continue; const k = R / d - 1; this.corridos.push(v, x * k, y * k, z * k); r[v * 3] += x * k; r[v * 3 + 1] += y * k; r[v * 3 + 2] += z * k; } }
    // Siempre adultos: por debajo de la altura mínima se agranda el cuerpo entero, sin cambiar sus proporciones
    let a = 1e9, b = -1e9; for (let i = 1; i < NB * 3; i += 3) { if (r[i] < a) a = r[i]; if (r[i] > b) b = r[i]; }
    if (b - a < ALTO_MINIMO) { const k = ALTO_MINIMO / (b - a); for (let i = 0; i < r.length; i++) r[i] *= k; this.iniciado = false; this.corridos.length = 0; }
    this.indice.articulaciones.forEach((vs, a) => { for (let k = 0; k < 3; k++) { let s = 0; for (const v of vs) s += r[v * 3 + k]; this.art[a * 3 + k] = s / vs.length; } });
    this.pieHoy = this.guiaPie.map((g) => this.marcoPie(r, g)); this.pie = pie; this.piso = 0; const pose = this.indice.pose; this.rot.brazo0 = this.z(pose.brazo); this.rot.brazo1 = this.z(-pose.brazo); const sube = (t: Toma | null) => this.x(t ? pose.antebrazo + 25 - t.codo : pose.antebrazo); this.rot.ante0 = sube(this.sostiene[0]); this.rot.ante1 = sube(this.sostiene[1]);
    this.pos.set(r); this.posar(this.pos, this.pesos, r.length / 3, this.pesosPies); this.abrirBrazos(r);
    // Los muslos se apoyan entre sí, no se cruzan
    for (let i = 0; i < NB; i++) { const a = this.pesos[i * 6 + 4], b = this.pesos[i * 6 + 5]; if (a > 128 && this.pos[i * 3] < 0.0015) this.pos[i * 3] = 0.0015; else if (b > 128 && this.pos[i * 3] > -0.0015) this.pos[i * 3] = -0.0015; }
    this.alisarBusto(); if (!borrador) this.alisarPliegues(); if (this.sostiene[0] || this.sostiene[1]) { this.agarre.armar(this, this.sostiene); this.agarre.mover(this, this.sostiene, this.pos, NB); }
    let y = 1e9, tope = -1e9; for (let i = 1; i < NB * 3; i += 3) { if (this.pos[i] < y) y = this.pos[i]; if (this.pos[i] > tope) tope = this.pos[i]; }
    // El cuerpo no se mueve al calzarse: el cero es siempre la planta del pie descalzo, y el que baja es el piso
    if (pie.giro) { const l = this.plantas, q = new Float32Array(l.length * 3), w = new Uint8Array(l.length * 6); l.forEach((v, i) => { for (let k = 0; k < 3; k++) q[i * 3 + k] = r[v * 3 + k]; for (let k = 0; k < 6; k++) w[i * 6 + k] = this.pesos[v * 6 + k]; }); this.posar(q, w, l.length); y = 1e9; for (let i = 1; i < q.length; i += 3) y = Math.min(y, q[i]); }
    this.alto = tope - y;
    this.piso = -y; for (let i = 1; i < this.pos.length; i += 3) this.pos[i] -= y;
    normales(this.pos, this.triForma, this.normal); this.crudas.set(this.normal);
    // Fuera de la cara las normales se suavizan: el tono sale como mancha limpia
    const lim = this.ojos[1] - 0.13, t = this.tmp;
    for (let n = borrador ? 4 : 0; n < 5; n++) { t.set(this.normal); suavizarFuera(this.normal, this.vec, t, this.base, lim, this.ojos[1] + 0.022, n); }
    // Definición muscular: devuelve el relieve fino que el suavizado borra
    const def = controles.definicion ?? 0; if (def > 0) for (let i = 0; i < NB; i++) { if (this.base[i * 3 + 1] > lim) continue; for (let k = i * 3; k < i * 3 + 3; k++) this.normal[k] += def * 1.5 * (this.crudas[k] - this.normal[k]); }
    normalizar(this.normal); if (!borrador) this.grilla.armar(this.pos, NB);
  }

  private juntas: Uint16Array | null = null; private caraN = new Float32Array(0); private marca = new Uint8Array(NB);
  /** Pares de triángulos doblados sobre sí mismos que en el cuerpo base no lo estaban. */
  doblados(): number[] {
    const T = this.triForma, F = (this.caraN.length ? this.caraN : (this.caraN = new Float32Array(T.length)));
    const caras = (p: Float32Array) => { for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z) || 1; F[t] = x / l; F[t + 1] = y / l; F[t + 2] = z / l; } };
    const punto = (i: number, j: number) => F[i * 3] * F[j * 3] + F[i * 3 + 1] * F[j * 3 + 1] + F[i * 3 + 2] * F[j * 3 + 2];
    if (!this.juntas) {
      caras(this.base); const m = new Map<number, number>(), l: number[] = [];
      for (let t = 0; t < T.length / 3; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + ((k + 1) % 3)], c = a < b ? a * 65536 + b : b * 65536 + a, o = m.get(c); if (o === undefined) m.set(c, t); else if (punto(o, t) > 0.2) l.push(o, t); }
      this.juntas = Uint16Array.from(l);
    }
    caras(this.pos); const J = this.juntas, s: number[] = []; for (let i = 0; i < J.length; i += 2) if (punto(J[i], J[i + 1]) < -0.3) s.push(J[i], J[i + 1]); return s;
  }
  /** Alisa solo donde la piel se dobló sobre sí misma, casi siempre en la axila. La zona de trabajo crece hasta resolverlo. */
  private alisarPliegues(): void {
    const { ini, lista } = this.vec, p = this.pos, T = this.triForma, M = this.marca; M.fill(0); let V: number[] = [];
    const sumar = (v: number) => { if (!M[v]) { M[v] = 1; V.push(v); } };
    for (let n = 0; n < 30; n++) {
      const d = this.doblados(); if (!d.length) return;
      // Cada pliegue insiste: cuanto más tarda, más anillos de vecinos se alisan a su alrededor
      let f = new Set<number>(); for (const t of d) for (let k = 0; k < 3; k++) f.add(T[t * 3 + k]);
      for (let a = 0; a <= n >> 2; a++) { const s = new Set<number>(); for (const v of f) { sumar(v); if (a < n >> 2) for (let j = ini[v]; j < ini[v + 1]; j++) s.add(lista[j]); } f = s; }
      for (let w = 0; w < 4 + n; w++) for (const v of V) { const g = ini[v + 1] - ini[v]; for (let k = 0; k < 3; k++) { let s = 0; for (let j = ini[v]; j < ini[v + 1]; j++) s += p[lista[j] * 3 + k]; p[v * 3 + k] = 0.4 * p[v * 3 + k] + (0.6 * s) / g; } }
      if (n % 4 === 3) { M.fill(0); V = []; }
    }
  }

  /** Si la cadera o el muslo alcanzan la mano, abre ese brazo lo justo. Vuelve a posar solo si hace falta. */
  private abrirBrazos(r: Float32Array): void {
    const p = this.pos, FY = 40, FZ = 14, perfil = [new Float32Array(FY * FZ), new Float32Array(FY * FZ)], celda = (v: number) => { const y = Math.floor((p[v * 3 + 1] - 0.3) / 0.03), z = Math.floor((p[v * 3 + 2] + 0.21) / 0.03); return y < 0 || y >= FY || z < 0 || z >= FZ ? -1 : y * FZ + z; };
    for (const v of this.tronco) { const c = celda(v); if (c < 0) continue; const x = p[v * 3], q = perfil[x > 0 ? 0 : 1]; if (Math.abs(x) > q[c]) q[c] = Math.abs(x); }
    let cambio = false; for (let l = 0; l < 2; l++) {
      let g = 0; const s = l ? -1 : 1, hy = this.art[l * 3 + 1], q = perfil[l];
      for (const v of this.mano[l]) { const c = celda(v); if (c < 0) continue; const x = s * p[v * 3], h = Math.max(q[c], q[c - FZ] ?? 0, q[c + FZ] ?? 0), falta = h && h + 0.018 - x; if (falta > 0) g = Math.max(g, falta / Math.max(0.25, hy - p[v * 3 + 1])); }
      g = Math.min(26, g / RAD); this.apertura[l] = g; if (g > 0.05) { cambio = true; const a = this.indice.pose.brazo + g; if (l) this.rot.brazo1 = this.z(-a); else this.rot.brazo0 = this.z(a); }
    }
    if (cambio) { p.set(r); this.posar(p, this.pesos, r.length / 3, this.pesosPies); }
  }

  /** Hombros, codos y caderas en reposo (izquierda y derecha, xyz). `base`: los del cuerpo sin cambios. */
  articulaciones(base = false): Float64Array { if (!base) return this.art; const a = new Float64Array(18); this.indice.articulaciones.forEach((vs, i) => { for (let k = 0; k < 3; k++) { let s = 0; for (const v of vs) s += this.base[v * 3 + k]; a[i * 3 + k] = s / vs.length; } }); return a; }
  private lejos: { mano: [number[], number[]]; pie: [number[], number[]] } | null = null;
  private puntas(): { mano: [number[], number[]]; pie: [number[], number[]] } { if (this.lejos) return this.lejos; const r: { mano: [number[], number[]]; pie: [number[], number[]] } = { mano: [[], []], pie: [[], []] }, B = this.base; let y0 = 9; for (let i = 1; i < NB * 3; i += 3) y0 = Math.min(y0, B[i]); for (let i = 0; i < NB; i++) for (let l = 0; l < 2; l++) { if (this.pesos[i * 6 + 2 + l] > 250) r.mano[l].push(i); if (this.pesos[i * 6 + 4 + l] > 250 && Math.abs(B[i * 3 + 1] - y0 - 0.1) < 0.025) r.pie[l].push(i); } return (this.lejos = r); }
  private centro(vs: number[]): number[] { const s = [0, 0, 0]; for (const v of vs) for (let k = 0; k < 3; k++) s[k] += this.reposo[v * 3 + k] / vs.length; return s; }
  /** Centro del antebrazo y la mano, en reposo. */ mano0(l: number): number[] { return this.centro(this.puntas().mano[l]); }
  /** Lugar del tobillo (x, z), en reposo. */ tobillo(l: number): [number, number] { const c = this.centro(this.puntas().pie[l]); return [c[0], c[2]]; }

  /** Vértice de piel más cercano caminando por la malla desde uno conocido. Aproximado y muy barato: solo para borradores. */
  caminar(x: number, y: number, z: number, desde: number): number {
    const p = this.pos, { ini, lista } = this.vec; let m = desde, a = p[m * 3] - x, b = p[m * 3 + 1] - y, c = p[m * 3 + 2] - z, md = a * a + b * b + c * c;
    for (let paso = 0; paso < 12; paso++) {
      const o = m; for (let j = ini[o], f = ini[o + 1]; j < f; j++) { const v = lista[j] * 3; a = p[v] - x; b = p[v + 1] - y; c = p[v + 2] - z; const q = a * a + b * b + c * c; if (q < md) { md = q; m = lista[j]; } }
      if (m === o) break;
    }
    return m;
  }

  private marcoPie(p: Float32Array, g: { tobillo: number[]; talon: number[]; punta: number[] }): MarcoPie {
    const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const v of g.tobillo) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[v * 3 + k]); mx[k] = Math.max(mx[k], p[v * 3 + k]); } const m = (l: number[], k: number) => l.reduce((s, v) => s + p[v * 3 + k], 0) / l.length;
    let y0 = 9; for (const v of [...g.talon, ...g.punta]) y0 = Math.min(y0, p[v * 3 + 1]); const dx = m(g.punta, 0) - m(g.talon, 0), dz = m(g.punta, 2) - m(g.talon, 2), l = Math.hypot(dx, dz), e = l / 0.2; return { x: (mn[0] + mx[0]) / 2, y: y0 + ((mn[1] + mx[1]) / 2 - y0) * 0.94, z: (mn[2] + mx[2]) / 2, dx: dx / l, dz: dz / l, bola: 0.105 * e, alto: y0 + 0.02 * e };
  }
  /** Cuánto acompaña cada punto al pie y a los dedos. `p`: puntos sobre el cuerpo base. */
  pesosPie(p: ArrayLike<number>): Float32Array {
    const r = new Float32Array((p.length / 3) * 2); for (let i = 0; i < p.length / 3; i++) {
      const y = p[i * 3 + 1]; if (y > 0.16) continue; const m = this.pieBase[p[i * 3] >= 0 ? 0 : 1], x = p[i * 3] - m.x, z = p[i * 3 + 2] - m.z, s = x * m.dx + z * m.dz, w = suave((s * 0.45 - (y - m.y)) / Math.hypot(1, 0.45) / 0.056 + 0.5); r[i * 2] = w; r[i * 2 + 1] = w * suave((s - m.bola) / 0.036 + 0.5);
    } return r;
  }
  /** Dobla el pie en reposo: primero los dedos, después el tobillo. El giro se reparte por ángulo, así el tobillo no se afina. */
  private doblar(p: Float32Array, pies: Float32Array, cantidad: number, pie: Pie): void {
    const g = pie.giro * RAD, t = pie.punta * RAD; for (let i = 0; i < cantidad; i++) {
      const w = pies[i * 2]; if (!w) continue; const q = i * 3, m = this.pieHoy[p[q] >= 0 ? 0 : 1]; let s = (p[q] - m.x) * m.dx + (p[q + 2] - m.z) * m.dz, y = p[q + 1]; const s0 = s, v = pies[i * 2 + 1] * t;
      if (v) { const a = s - m.bola, b = y - m.alto, c = Math.cos(v), e = Math.sin(v); s = m.bola + a * c - b * e; y = m.alto + a * e + b * c; }
      const a = w * g, c = Math.cos(a), e = Math.sin(a), b = y - m.y, s1 = s * c + b * e; y = m.y - s * e + b * c; p[q] += (s1 - s0) * m.dx; p[q + 1] = y; p[q + 2] += (s1 - s0) * m.dz;
    }
  }
  /** Pasa puntos del cuerpo base a la postura de siempre, sin importar el cuerpo ni la pose de ahora. */
  posarBase(p: Float32Array, pesos: ArrayLike<number>, cantidad: number): void { const g = this.indice.pose, z = this.z, x = Object.create(this, { art: { value: this.articulaciones(true) }, piso: { value: 0 }, rot: { value: { ...this.rot, brazo0: z(g.brazo), brazo1: z(-g.brazo), ante0: this.x(g.antebrazo), ante1: this.x(g.antebrazo), pierna0: z(g.pierna), pierna1: z(-g.pierna) } } }) as Cuerpo; x.posar(p, pesos, cantidad, undefined); }
  /** Lleva puntos de reposo a la pose. `pesos`: 6 por punto (brazos, antebrazos, piernas), 0–255. */
  posar(p: Float32Array, pesos: ArrayLike<number>, cantidad: number, pies?: Float32Array, pie = this.pie): void {
    if (pies && pie.giro) this.doblar(p, pies, cantidad, pie);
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
            const A = l ? R.ante1 : R.ante0, c = 6 + l * 3, ex = a[c] - a[h], ey = a[c + 1] - a[h + 1], cy = M[3] * ex + M[4] * ey + a[h + 1], cz = a[c + 2];
            const fy = by - cy, fz = z - cz; sx += wa * (bx - x); sy += wa * (A[4] * fy + A[5] * fz + cy - y); sz += wa * (A[7] * fy + A[8] * fz + cz - z);
          }
        }
        if (wp) { const c = 12 + l * 3, M = l ? R.pierna1 : R.pierna0, dx = x - a[c], dy = y - a[c + 1]; sx += wp * (M[0] * dx + M[1] * dy + a[c] - x); sy += wp * (M[3] * dx + M[4] * dy + a[c + 1] - y); }
      }
      p[q] = x + sx; p[q + 1] = y + sy + this.piso; p[q + 2] = z + sz;
    }
  }
}
interface MarcoPie { x: number; y: number; z: number; dx: number; dz: number; /** Del tobillo a la raíz de los dedos. */ bola: number; alto: number }
/** Centro y radio de un globo ocular a partir de sus guías. */
export function esfera(p: Float32Array, g: number[]): [number, number, number, number] {
  let ax = 9, bx = -9, ay = 9, by = -9, az = 9; for (const v of g) { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; ax = Math.min(ax, x); bx = Math.max(bx, x); ay = Math.min(ay, y); by = Math.max(by, y); az = Math.min(az, z); }
  const R = (bx - ax + by - ay) / 4; return [(ax + bx) / 2, (ay + by) / 2, az + R, R];
}
function suavizarFuera(n: Float32Array, v: Vecinos, tmp: Float32Array, base: Float32Array, cuello: number, frente: number, paso: number): void {
  const copia = tmp.slice(); suavizar(n, 3, v, tmp);
  for (let i = 0; i < NB; i++) { const y = base[i * 3 + 1]; if (y > cuello && y < frente && paso >= 1) for (let k = 0; k < 3; k++) n[i * 3 + k] = copia[i * 3 + k]; }
}
