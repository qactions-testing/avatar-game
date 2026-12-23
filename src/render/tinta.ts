import * as THREE from 'three';
import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import { MARCAS, type Personaje, type Tatuaje } from '../nucleo/estado.ts';
import { parche, type Ancla, type Parche } from '../pintura/desplegar.ts';
import { TATUAJES } from '../pintura/tatuajes.ts';
import { claveDibujo, type Dibujos, type Lamina } from './dibujos.ts';
import { claveDetalles, colorMarca, hayDetalles, ponerDetalles, unirDetalles } from './rasgos.ts';
import { fragmentoBlanco, fragmentoDetalles, fragmentoDilatar, fragmentoTatuaje, verticeDetalles, verticeFinal, verticeUV } from './shaders.ts';

const LADO = 2048, BORDE = 4;
/** Rectángulo de la textura, en píxeles: x0, y0, x1, y1. */
type Caja = [number, number, number, number];
type Pedazo = Parche & { geo: THREE.BufferGeometry; caja: Caja; uso: number };
interface Puesto { clave: string; pedazo: Pedazo }
const unir = (a: Caja | null, b: Caja): Caja => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b), toca = (a: Caja, b: Caja) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
/** Medio lado del dibujo en cada eje, en metros. */
const medidas = (t: Tatuaje, aspecto: number): [number, number] => [(t.tam * Math.min(1, aspecto)) / 2, (t.tam * Math.min(1, 1 / aspecto)) / 2];

/**
 * Aplana la lista de tatuajes en una sola textura de piel: la cantidad no afecta la fluidez.
 * Al cambiar uno, se vuelve a dibujar nada más que el rectángulo de piel que ocupaba y el que ocupa.
 */
export class Tinta {
  private op = { depthBuffer: false, generateMipmaps: false } as const;
  private crudo = new THREE.WebGLRenderTarget(LADO, LADO, this.op); private mascara = new THREE.WebGLRenderTarget(LADO, LADO, { ...this.op, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  readonly destino = new THREE.WebGLRenderTarget(LADO, LADO, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  private escena = new THREE.Scene(); private camara = new THREE.Camera(); private geo = new THREE.BufferGeometry(); private malla: THREE.Mesh;
  private mat: THREE.ShaderMaterial; private det: THREE.ShaderMaterial; private blanco: THREE.ShaderMaterial; private dil: THREE.ShaderMaterial; private cuadro = new THREE.Scene(); private conMascara = false;
  private pedazos = new Map<string, Pedazo>(); private puestos: Puesto[] = []; private base = ''; private vuelta = 0;
  /** Triángulos vueltos a dibujar la última vez, para medir. */ hechos = 0;
  constructor(private cuerpo: Cuerpo, private dibujos: Dibujos) {
    const n = cuerpo.mapa.length, canon = new Float32Array(n * 3), brazo = new Float32Array(n); for (let i = 0; i < n; i++) { const v = cuerpo.mapa[i]; for (let k = 0; k < 3; k++) canon[i * 3 + k] = cuerpo.base[v * 3 + k]; for (let k = 0; k < 4; k++) brazo[i] = Math.max(brazo[i], cuerpo.pesos[v * 6 + k] / 255); }
    this.geo.setAttribute('uv', new THREE.BufferAttribute(cuerpo.uv, 2)); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('plano', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    this.geo.setAttribute('canon', new THREE.BufferAttribute(canon, 3)); this.geo.setAttribute('brazo', new THREE.BufferAttribute(brazo, 1)); this.geo.setIndex(new THREE.BufferAttribute(cuerpo.tri, 1));
    const comun = { glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const, C = () => new THREE.Color();
    this.mat = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeUV, fragmentShader: fragmentoTatuaje, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { dibujo: { value: null }, eje: { value: new THREE.Vector2() }, medio: { value: new THREE.Vector2() }, tintas: { value: [C(), C(), C(), C()] }, modo: { value: 0 }, espejo: { value: 1 }, opacidad: { value: 1 }, piel: { value: C() } } });
    this.det = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeDetalles, fragmentShader: fragmentoDetalles, blending: THREE.NoBlending, uniforms: unirDetalles() });
    this.blanco = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeUV, fragmentShader: fragmentoBlanco });
    this.dil = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeFinal, fragmentShader: fragmentoDilatar, blending: THREE.NoBlending, uniforms: { t: { value: this.crudo.texture }, mascara: { value: this.mascara.texture }, paso: { value: 1 / LADO } } });
    this.malla = new THREE.Mesh(this.geo, this.mat); this.malla.frustumCulled = false; this.escena.add(this.malla);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dil); q.frustumCulled = false; this.cuadro.add(q);
  }
  /** Mallas de muestra, para armar los programas antes de usarlos. */
  moldes(): THREE.Mesh[] { return [...[this.mat, this.det, this.blanco].map((m) => new THREE.Mesh(this.geo, m)), new THREE.Mesh((this.cuadro.children[0] as THREE.Mesh).geometry, this.dil)]; }
  /** El cuerpo cambió de forma: los desplegados ya no valen. */
  soltarPiel(): void { for (const p of this.pedazos.values()) p.geo.dispose(); this.pedazos.clear(); this.puestos = []; this.base = '?'; }
  private pedazo(ancla: Ancla, radio: number): Pedazo {
    const k = `${ancla.tri},${ancla.a.toFixed(4)},${ancla.b.toFixed(4)}`, v = this.pedazos.get(k); if (v && v.radio >= radio && v.radio < radio * 2 + 0.03) { v.uso = this.vuelta; return v; } v?.geo.dispose();
    // Con algo de sobra, para que agrandar de a poco no obligue a desplegar cada vez
    const p = parche(this.cuerpo, ancla, radio * 1.15 + 0.004, NB), geo = new THREE.BufferGeometry(); geo.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); geo.setAttribute('plano', new THREE.BufferAttribute(p.plano, 2)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.tri.length * 9), 3));
    let a = 1, b = 1, c = 0, d = 0; for (let i = 0; i < p.uv.length; i += 2) { a = Math.min(a, p.uv[i]); c = Math.max(c, p.uv[i]); b = Math.min(b, p.uv[i + 1]); d = Math.max(d, p.uv[i + 1]); }
    const caja: Caja = [Math.max(0, Math.floor(a * LADO) - BORDE), Math.max(0, Math.floor(b * LADO) - BORDE), Math.min(LADO, Math.ceil(c * LADO) + BORDE), Math.min(LADO, Math.ceil(d * LADO) + BORDE)], q = { ...p, geo, caja, uso: this.vuelta }; this.pedazos.set(k, q); return q;
  }
  /** Tatuaje de más arriba dibujado en ese punto de la piel, o -1. */
  enPunto(lista: Tatuaje[], a: Ancla): number {
    for (let n = lista.length - 1; n >= 0; n--) {
      const t = lista[n], p = this.puestos[n]?.pedazo; if (!p) continue; const i = p.tri.indexOf(a.tri); if (i < 0) continue; const w = [1 - a.a - a.b, a.a, a.b]; let x = 0, y = 0; for (let k = 0; k < 3; k++) { x += w[k] * p.plano[(i * 3 + k) * 2]; y += w[k] * p.plano[(i * 3 + k) * 2 + 1]; }
      const [h, v] = medidas(t, this.dibujos.pedir(t)?.aspecto ?? 1), c = Math.cos(t.giro), s = Math.sin(t.giro); if (Math.abs(c * x + s * y) < Math.max(0.006, h) && Math.abs(c * y - s * x) < Math.max(0.006, v)) return n;
    }
    return -1;
  }
  dibujar(render: THREE.WebGLRenderer, lista: Tatuaje[], pj: Personaje): void {
    this.vuelta++; const base = claveDetalles(pj), antes = this.puestos, laminas: (Lamina | null)[] = [], todo = base !== this.base || !this.conMascara;
    const ahora = lista.map((t): Puesto => { const l = this.dibujos.pedir(t); laminas.push(l); const a = l?.aspecto ?? 1, pedazo = this.pedazo(t.ancla, Math.hypot(...medidas(t, a))); return { pedazo, clave: l ? JSON.stringify([claveDibujo(t), t.ancla, t.tam, t.giro, t.color, t.tintas, t.opacidad, t.espejo]) : '' }; });
    // Qué parte cambió: lo que quedó igual al principio y al final de la lista no cuenta
    let caja: Caja | null = todo ? [0, 0, LADO, LADO] : null; this.puestos = ahora; this.base = base;
    if (!todo) { let i = 0, j = 0; const m = Math.min(antes.length, ahora.length); while (i < m && antes[i].clave === ahora[i].clave) i++; while (j < m - i && antes[antes.length - 1 - j].clave === ahora[ahora.length - 1 - j].clave) j++; for (const l of [antes, ahora]) for (let k = i; k < l.length - j; k++) if (l[k].clave) caja = unir(caja, l[k].pedazo.caja); }
    this.hechos = 0; if (caja) this.pintar(render, lista, laminas, pj, caja); if (this.pedazos.size > lista.length + 24) for (const [k, p] of this.pedazos) if (p.uso < this.vuelta) { p.geo.dispose(); this.pedazos.delete(k); }
  }
  private pintar(render: THREE.WebGLRenderer, lista: Tatuaje[], laminas: (Lamina | null)[], pj: Personaje, caja: Caja): void {
    const auto = render.autoClear; render.autoClear = false; render.setClearColor(0, 0); this.malla.geometry = this.geo;
    if (!this.conMascara) { this.malla.material = this.blanco; render.setRenderTarget(this.mascara); render.clear(); render.render(this.escena, this.camara); this.conMascara = true; }
    for (const r of [this.crudo, this.destino]) { r.scissorTest = true; r.scissor.set(caja[0], caja[1], caja[2] - caja[0], caja[3] - caja[1]); }
    render.setRenderTarget(this.crudo); render.clear();
    // Primero la piel (pecas, manchas, vello) y arriba los tatuajes
    if (hayDetalles(pj)) { ponerDetalles(this.det.uniforms, pj); this.malla.material = this.det; render.render(this.escena, this.camara); }
    this.malla.material = this.mat; const u = this.mat.uniforms, C = u.tintas.value as THREE.Color[]; (u.piel.value as THREE.Color).set(pj.piel);
    for (let n = 0; n < lista.length; n++) {
      const t = lista[n], l = laminas[n], p = this.puestos[n].pedazo; if (!l || !toca(p.caja, caja)) continue; const f = TATUAJES.get(t.id), [h, v] = medidas(t, l.aspecto); this.malla.geometry = p.geo; this.hechos += p.tri.length;
      u.dibujo.value = l.textura; (u.eje.value as THREE.Vector2).set(Math.cos(t.giro), Math.sin(t.giro)); (u.medio.value as THREE.Vector2).set(h, v); u.espejo.value = t.espejo ? -1 : 1; u.opacidad.value = t.opacidad; u.modo.value = l.modo === 'mapa' ? 0 : t.color ? 2 : 1;
      C[0].set(t.color || (MARCAS.includes(t.id) ? colorMarca(t.id, pj.piel) : f?.tintas[0] ?? '#1c1f2b')); for (let k = 1; k < 4; k++) C[k].set(t.tintas?.[k - 1] || f?.tintas[k] || '#000000');
      this.mat.uniformsNeedUpdate = true; render.render(this.escena, this.camara);
    }
    render.setRenderTarget(this.destino); render.clear(); render.render(this.cuadro, this.camara); render.setRenderTarget(null); render.autoClear = auto;
  }
  liberar(): void { this.soltarPiel(); for (const x of [this.crudo, this.mascara, this.destino, this.geo, this.mat, this.det, this.blanco, this.dil, this.dibujos]) 'dispose' in x ? x.dispose() : x.liberar(); }
}
