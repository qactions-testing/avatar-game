import * as THREE from 'three';
import { puntoDe, type Entorno, type V3 } from '../joyas/lazo.ts';
import { JOYAS, tejer, type Joya } from '../joyas/joyas.ts';

interface Parte { pos: Float32Array; normal: Float32Array; color: Uint8Array; brillo: Uint8Array; hilo: Float32Array; tri: Uint32Array; centro: V3 }
interface Hecha { j: Joya; partes: Parte[]; /** Con qué cuerpo, ropa y pelo se hizo. */ v: string; borrador: boolean; ancla: V3; desde: number; hasta: number }
/** Lo que se recalcula por cuadro mientras algo se mueve, en milisegundos. El resto acompaña al cuerpo hasta que se quede quieto. */
const CUPO = 12;
/** Todas las joyas puestas, en una sola malla: la cantidad no suma dibujos. */
export class Joyero {
  readonly malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private calada: THREE.Mesh; private hechas: Hecha[] = []; private turno = 0; private elegida = -1;
  constructor(material: THREE.ShaderMaterial) { this.malla = new THREE.Mesh(new THREE.BufferGeometry(), material); this.malla.frustumCulled = this.malla.visible = false; this.malla.name = 'joyas';
    // Lo que deja ver a través se dibuja aparte, al final de todo
    const c = material.clone(); for (const k of Object.keys(material.uniforms)) c.uniforms[k] = material.uniforms[k]; c.defines = { ...material.defines, CALADA: '' }; c.transparent = true; c.blending = THREE.CustomBlending; c.blendSrc = THREE.OneFactor; c.blendDst = THREE.OneMinusSrcAlphaFactor; this.calada = new THREE.Mesh(this.malla.geometry, c); this.calada.frustumCulled = this.calada.visible = false; this.calada.renderOrder = 900; this.calada.name = 'joyas'; this.malla.add(this.calada); }
  get materiales(): THREE.Material[] { return [this.malla.material, this.calada.material as THREE.Material]; }
  /** Rehace las que cambiaron. `pelo` elige las que se apoyan en el pelo, que van después de peinar. Devuelve si algo cambió. */
  tejer(l: Joya[], entorno: (j: Joya) => Entorno, version: (j: Joya) => string, pelo: boolean, borrador: boolean): boolean {
    const t0 = performance.now(); let cambio = this.hechas.length !== l.length; const viejas = this.hechas; this.hechas = l.map((j, i) => (viejas[i]?.j === j ? viejas[i] : (viejas.find((h) => h.j === j) ?? { j, partes: [], v: '', borrador: false, ancla: [0, 0, 0], desde: 0, hasta: 0 })));
    const desde = this.turno; for (let k = 0; k < l.length; k++) {
      const i = (k + desde) % l.length, h = this.hechas[i], j = h.j, v = version(j); if (h !== viejas[i]) cambio = true; if (!!JOYAS.get(j.id)!.conPelo !== pelo || (h.v === v && (borrador || !h.borrador))) continue; cambio = true;
      const e = entorno(j), p = puntoDe(e.c, j.ancla).p; if (borrador && h.partes.length && performance.now() - t0 > CUPO) { const d = [0, 1, 2].map((q) => p[q] - h.ancla[q]); for (const x of h.partes) { for (let q = 0; q < x.pos.length; q++) x.pos[q] += d[q % 3]; for (let q = 0; q < 3; q++) x.centro[q] += d[q]; } h.ancla = p; h.borrador = true; continue; }
      h.partes = (j.par ? [false, true] : [false]).map((otra) => { const { obra: o, centro } = tejer(j, { ...e, borrador }, otra); return { pos: new Float32Array(o.pos), normal: new Float32Array(o.normal), color: new Uint8Array(o.color), brillo: new Uint8Array(o.brillo), hilo: new Float32Array(o.hilo), tri: new Uint32Array(o.tri), centro: [...centro] }; });
      h.v = v; h.borrador = borrador; h.ancla = p; this.turno = i + 1;
    }
    return cambio;
  }
  /** Junta todo y lo sube. `capa` es la altura en el orden de la ropa, para ganar los empates con lo que tiene debajo. */
  subir(capa: (j: Joya) => number): void {
    let n = 0, m = 0; for (const h of this.hechas) for (const p of h.partes) { n += p.pos.length / 3; m += p.tri.length; }
    const g = this.malla.geometry; this.malla.visible = m > 0; this.calada.visible = this.hechas.some((h) => h.partes.some((p) => { for (let i = 3; i < p.color.length; i += 4) if (p.color[i] < 253) return true; return false; })); if (!m) return; const cabe = (g.getAttribute('position')?.count ?? 0) >= n && (g.index?.count ?? 0) >= m;
    if (!cabe) { const N = Math.ceil(n * 1.3), A = (k: string, a: THREE.TypedArray, w: number, norma = false) => g.setAttribute(k, new THREE.BufferAttribute(a, w, norma).setUsage(THREE.DynamicDrawUsage)); g.dispose(); A('position', new Float32Array(N * 3), 3); A('normal', new Float32Array(N * 3), 3); A('canon', new Float32Array(N * 3), 3); A('hilo', new Float32Array(N * 4), 4); A('uv', new Float32Array(N * 2), 2); A('color', new Uint8Array(N * 4), 4, true); A('brillo', new Uint8Array(N * 4), 4, true); A('zonaV', new Uint8Array(N), 1, true); g.setIndex(new THREE.BufferAttribute(new Uint32Array(Math.ceil(m * 1.3)), 1)); }
    const a = (k: string) => (g.getAttribute(k) as THREE.BufferAttribute).array as Float32Array, K = a('canon'), X = g.index!.array; let v = 0, t = 0;
    for (const h of this.hechas) { h.desde = t; const c = capa(h.j), linea = JOYAS.get(h.j.id)!.tipo === 'joyas' || JOYAS.get(h.j.id)!.tipo === 'piercings' ? 0 : JOYAS.get(h.j.id)!.modo === 'lentes' ? 0 : 1; for (const p of h.partes) { const u = p.pos.length / 3; a('position').set(p.pos, v * 3); a('normal').set(p.normal, v * 3); a('hilo').set(p.hilo, v * 4); a('color').set(p.color, v * 4); a('brillo').set(p.brillo, v * 4); for (let i = v; i < v + u; i++) { K[i * 3] = c; K[i * 3 + 1] = linea; } for (let i = 0; i < p.tri.length; i++) X[t + i] = p.tri[i] + v; v += u; t += p.tri.length; } h.hasta = t; }
    for (const k of ['position', 'normal', 'canon', 'hilo', 'color', 'brillo']) (g.getAttribute(k) as THREE.BufferAttribute).needsUpdate = true; g.index!.needsUpdate = true; g.setDrawRange(0, t); g.boundingSphere = null; this.pintar();
  }
  private pintar(): void { const g = this.malla.geometry, z = g.getAttribute('zonaV') as THREE.BufferAttribute | undefined; if (!z) return; z.array.fill(0); const h = this.hechas[this.elegida], X = g.index!.array; if (h) for (let i = h.desde; i < h.hasta; i++) z.array[X[i]] = 255; z.needsUpdate = true; }
  elegir(n: number): void { if (n === this.elegida) return; this.elegida = n; this.pintar(); }
  /** Qué joya es la cara tocada. */
  deCara(cara: number): number { return this.hechas.findIndex((h) => cara * 3 >= h.desde && cara * 3 < h.hasta); }
  /** Posiciones de una joya, para encuadrarla o para apretar el pelo. */
  formas(si: (j: Joya) => boolean): { pos: Float32Array; tri: Uint32Array }[] { return this.hechas.flatMap((h) => (si(h.j) ? h.partes : [])); }
  /** Todas las partes, en el orden de la malla. */
  partes(): { j: Joya; pos: Float32Array }[] { return this.hechas.flatMap((h) => h.partes.map((p) => ({ j: h.j, pos: p.pos }))); }
  liberar(): void { this.malla.geometry.dispose(); this.malla.material.dispose(); (this.calada.material as THREE.Material).dispose(); }
}
