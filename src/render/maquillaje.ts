import * as THREE from 'three';
import { formaDe, PINTADAS, type Acabado, type Capa } from '../maquillaje/maquillaje.ts';
import type { Personaje } from '../nucleo/estado.ts';
import { entonar, luz } from './rasgos.ts';
import { fragmentoMaquillaje, verticeMaquillaje } from './shaders.ts';

/** Rectángulo de la cara, en milímetros de la malla base: x, y, ancho, alto. */
export const CARA = [-80, 1540, 160, 210] as const;
const ANCHO = 1024, ALTO = 1344, PUNTOS = 32, PARTES = 8;
/** Brillo, metal y glitter de cada acabado. */
const FIN: Record<Acabado, [number, number, number]> = { mate: [0, 0, 0], satinado: [0.42, 0, 0], brillante: [1, 0, 0], glitter: [0.35, 0.1, 1], metal: [0.4, 1, 0] };
/** Color de una capa sin color propio: sale de la piel, así un mismo look sirve para cualquier tono. */
export function colorDe(c: Pick<Capa, 'tipo' | 'color'>, p: Pick<Personaje, 'piel' | 'tonos'>): string {
  if (c.color) return c.color; const l = luz(p.piel);
  switch (c.tipo) { case 'corrector': return entonar(p.piel, 1.1, 1.11, 1.1, 6); case 'contorno': return entonar(p.piel, 0.74, 0.62 + l * 0.06, 0.56 + l * 0.08); case 'iluminador': return entonar(p.piel, 1.14, 1.15, 1.08, 20); case 'cejas': return p.tonos.cejas; case 'base': return entonar(p.piel, 1.02, 1.01, 1); default: return p.piel; }
}
export const pintadas = (l: Capa[]): Capa[] => l.filter((c) => PINTADAS.includes(c.tipo));

/** Pinta el maquillaje sobre un plano frontal de la cara: color en una lámina y acabado en otra. */
export class Maquillaje {
  readonly destino = new THREE.WebGLRenderTarget(4, 4, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  private escena = new THREE.Scene(); private camara = new THREE.Camera(); private mat: THREE.ShaderMaterial; private clave = '[]'; private malla: THREE.Mesh;
  constructor() {
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: verticeMaquillaje, fragmentShader: fragmentoMaquillaje, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { caja: { value: new THREE.Vector4() }, puntos: { value: Array.from({ length: PUNTOS }, () => new THREE.Vector3()) }, partes: { value: Array.from({ length: PARTES }, () => new THREE.Vector3()) }, cuantas: { value: 0 }, suave: { value: 1 }, color: { value: new THREE.Color() }, fin: { value: new THREE.Vector3() }, fuerza: { value: 1 }, lado: { value: 0 } } });
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.malla.frustumCulled = false; this.escena.add(this.malla);
  }
  /** Mallas de muestra, para armar los programas antes de usarlos. */
  moldes(): THREE.Mesh[] { return [new THREE.Mesh(this.malla.geometry, this.mat)]; }
  /** Devuelve si hay algo pintado. Si nada cambió, no dibuja. */
  dibujar(render: THREE.WebGLRenderer, p: Personaje): boolean {
    const l = pintadas(p.maquillaje), clave = JSON.stringify(l.length ? [l, p.piel] : []); if (clave === this.clave) return l.length > 0; this.clave = clave; if (!l.length) return false;
    if (this.destino.width !== ANCHO) this.destino.setSize(ANCHO, ALTO); const u = this.mat.uniforms, auto = render.autoClear; render.autoClear = false; render.setClearColor(0, 0); render.setRenderTarget(this.destino); render.clear();
    for (const c of l) {
      const f = formaDe(c), P = u.puntos.value as THREE.Vector3[], Q = u.partes.value as THREE.Vector3[]; let n = 0, m = 0, x1 = 0, y0 = 1e4, y1 = 0; const [s0, s1] = f.suave!, s = s0 + (s1 - s0) * c.difuso;
      for (const q of f.partes!) { const t = 'trazo' in q ? q.trazo : q.zona; Q[m++].set(n, n + t.length, 'trazo' in q ? 0 : 1); for (const [x, y, r = 0] of t) { P[n++].set(x || 'trazo' in q ? x : -60, y, r); /* lo que toca el medio sigue del otro lado: sin costura */ x1 = Math.max(x1, x + r + s); y0 = Math.min(y0, y - r - s); y1 = Math.max(y1, y + r + s); } }
      (u.caja.value as THREE.Vector4).set(-x1, y0, x1, y1); u.cuantas.value = m; u.suave.value = s; (u.color.value as THREE.Color).set(colorDe(c, p)); (u.fin.value as THREE.Vector3).set(...FIN[c.acabado]); u.fuerza.value = c.intensidad * (c.tipo === 'iluminador' ? 0.6 : c.tipo === 'contorno' || c.tipo === 'rubor' ? 0.8 : 1); u.lado.value = c.lado === 'i' ? 1 : c.lado === 'd' ? -1 : 0;
      this.mat.uniformsNeedUpdate = true; render.render(this.escena, this.camara);
    }
    render.setRenderTarget(null); render.autoClear = auto; return true;
  }
  liberar(): void { this.destino.dispose(); this.mat.dispose(); this.malla.geometry.dispose(); }
}
export const unirMaquillaje = (): Record<string, THREE.IUniform> => ({ maq: { value: null }, maqA: { value: null }, hayMaq: { value: 0 }, labial: { value: new THREE.Vector4() }, labialC: { value: new THREE.Color() }, labialF: { value: new THREE.Vector3() }, delin: { value: new THREE.Vector2() }, delinC: { value: new THREE.Color() } });
/** Labios y cejas: van directo en el material de la piel. */
export function ponerLabios(u: Record<string, THREE.IUniform>, p: Personaje): void {
  const a = p.maquillaje.find((c) => c.tipo === 'labial'), b = p.maquillaje.find((c) => c.tipo === 'delineador'), f = a && formaDe(a).borde!; (u.labial.value as THREE.Vector4).set(a?.intensidad ?? 0, a?.difuso ?? 0, Math.max(0, f ?? 0), Math.max(0, -(f ?? 0) * 2)); if (a) { (u.labialC.value as THREE.Color).set(colorDe(a, p)); (u.labialF.value as THREE.Vector3).set(...FIN[a.acabado]); }
  (u.delin.value as THREE.Vector2).set(b?.intensidad ?? 0, b ? formaDe(b).ancho! : 0); if (b) (u.delinC.value as THREE.Color).set(colorDe(b, p));
  const e = p.maquillaje.find((c) => c.tipo === 'cejas'), k = e?.intensidad ?? 0, g = e && formaDe(e); (u.cara.value as THREE.Vector4).w = g ? g.borra! * k : 0; if (!g || !e) return; (u.colorCeja.value as THREE.Color).lerp(new THREE.Color(colorDe(e, p)), k);
  for (const v of u.cejaA.value as THREE.Vector4[]) v.y = Math.max(-1, Math.min(1, v.y + g.grosor! * k)); for (const v of u.cejaB.value as THREE.Vector4[]) v.z = Math.max(-1, Math.min(1, v.z + g.densidad! * k));
}
/** Largo y volumen de las pestañas, y su color. */
export function pestanas(p: Personaje): { largo: number; volumen: number; color: string } {
  const c = p.maquillaje.find((x) => x.tipo === 'pestanas'), base = entonar(p.tonos.cejas, 0.35, 0.35, 0.35); if (!c) return { largo: 0, volumen: 0, color: base }; const f = formaDe(c); return { largo: f.largo! * c.intensidad, volumen: f.volumen! * c.intensidad, color: '#' + new THREE.Color(base).lerp(new THREE.Color(c.color || base), c.intensidad).getHexString() };
}
