import * as THREE from 'three';
import type { Prenda } from '../prendas/prenda.ts';
import { fragmentoBlanco, fragmentoDifuso, verticePlano } from './shaders.ts';

const LADO = 1024;
/** Dibuja en un mapa cilíndrico del torso el escalón que hace lo que queda debajo de una prenda, con el borde redondeado. */
export class Relieve {
  readonly destino = this.lienzo(true); private crudo = this.lienzo(false);
  private escena = new THREE.Scene(); private camara = new THREE.Camera(); private geo = new THREE.BufferGeometry(); private hoja = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  private mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: verticePlano, fragmentShader: fragmentoBlanco, side: THREE.DoubleSide, depthTest: false, blending: THREE.NoBlending });
  private difuso = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: verticePlano, fragmentShader: fragmentoDifuso, depthTest: false, blending: THREE.NoBlending, uniforms: { mapa: { value: null }, paso: { value: new THREE.Vector2() } } });
  private malla = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(this.geo, this.mat);
  constructor() { this.malla.frustumCulled = false; this.escena.add(this.malla); }
  private lienzo(fino: boolean): THREE.WebGLRenderTarget { return new THREE.WebGLRenderTarget(LADO, LADO, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: fino, minFilter: fino ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, wrapS: THREE.RepeatWrapping }); }
  /** Mallas de muestra, para armar los programas antes de usarlos. */
  moldes(): THREE.Mesh[] { return [new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), this.mat), new THREE.Mesh(this.hoja, this.difuso)]; }
  dibujar(render: THREE.WebGLRenderer, abajo: Prenda[]): boolean {
    const v: number[] = [];
    for (const p of abajo) for (let t = 0; t < p.triForma.length; t += 3) {
      const us: number[] = [], vs: number[] = []; let fuera = false;
      for (let k = 0; k < 3; k++) { const i = p.triForma[t + k] * 3, x = p.canon[i], y = p.canon[i + 1], z = p.canon[i + 2]; if (x > 5) fuera = true; us.push(Math.atan2(x, z - 0.01) / (2 * Math.PI) + 0.5); vs.push((y - 0.7) / 0.85); }
      if (fuera) continue;
      // Triángulos que cruzan la costura del cilindro: se dibujan de los dos lados
      const cruza = Math.max(...us) - Math.min(...us) > 0.5; const u2 = cruza ? us.map((u) => (u < 0.5 ? u + 1 : u)) : us;
      for (const d of cruza ? [0, -1] : [0]) for (let k = 0; k < 3; k++) v.push(u2[k] + d, vs[k], 0);
    }
    this.geo.dispose(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); if (!v.length) return false;
    const pasar = (a: THREE.WebGLRenderTarget, m: THREE.ShaderMaterial, g: THREE.BufferGeometry) => { this.malla.material = m; this.malla.geometry = g; render.setRenderTarget(a); render.clear(); render.render(this.escena, this.camara); };
    // Dos vueltas cortas de desenfoque: el borde de los triángulos deja de verse dentado
    render.setClearColor(0x000000, 0); pasar(this.destino, this.mat, this.geo); const u = this.difuso.uniforms;
    for (const r of [1, 1.6]) for (const eje of [0, 1]) { u.mapa.value = (eje ? this.crudo : this.destino).texture; (u.paso.value as THREE.Vector2).set(eje ? 0 : (r * 0.85) / LADO, eje ? r / LADO : 0); pasar(eje ? this.destino : this.crudo, this.difuso, this.hoja); }
    render.setRenderTarget(null); return true;
  }
  liberar(): void { this.destino.dispose(); this.crudo.dispose(); this.geo.dispose(); this.hoja.dispose(); this.mat.dispose(); this.difuso.dispose(); }
}
