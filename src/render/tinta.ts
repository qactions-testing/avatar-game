import * as THREE from 'three';
import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Personaje, Tatuaje } from '../nucleo/estado.ts';
import { colorMarca, hayDetalles, ponerDetalles, unirDetalles } from './rasgos.ts';
import { desplegar, triangulosValidos } from '../pintura/desplegar.ts';
import { fragmentoBlanco, fragmentoDetalles, fragmentoDilatar, fragmentoTatuaje, verticeDetalles, verticeFinal, verticeUV } from './shaders.ts';

const LADO = 2048;
/** Aplana la lista de tatuajes en una sola textura de piel: la cantidad no afecta la fluidez. */
export class Tinta {
  private op = { depthBuffer: false, generateMipmaps: false } as const;
  private crudo = new THREE.WebGLRenderTarget(LADO, LADO, this.op); private mascara = new THREE.WebGLRenderTarget(LADO, LADO, { ...this.op, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  readonly destino = new THREE.WebGLRenderTarget(LADO, LADO, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  private escena = new THREE.Scene(); private camara = new THREE.Camera(); private geo = new THREE.BufferGeometry(); private malla: THREE.Mesh;
  private mat: THREE.ShaderMaterial; private det: THREE.ShaderMaterial; private blanco: THREE.ShaderMaterial; private dil: THREE.ShaderMaterial; private cuadro = new THREE.Scene(); private conMascara = false;
  constructor(private cuerpo: Cuerpo, private dibujos: Record<string, THREE.Texture>) {
    this.geo.setAttribute('uv', new THREE.BufferAttribute(cuerpo.uv, 2)); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cuerpo.mapa.length * 3), 3));
    this.geo.setAttribute('plano', new THREE.BufferAttribute(new Float32Array(cuerpo.mapa.length * 2), 2));
    const comun = { glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
    this.mat = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeUV, fragmentShader: fragmentoTatuaje, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { dibujo: { value: null }, eje: { value: new THREE.Vector2() }, tam: { value: 0.1 }, color: { value: new THREE.Color() }, opacidad: { value: 1 }, piel: { value: new THREE.Color() } } });
    const n = cuerpo.mapa.length, canon = new Float32Array(n * 3), brazo = new Float32Array(n); for (let i = 0; i < n; i++) { const v = cuerpo.mapa[i]; for (let k = 0; k < 3; k++) canon[i * 3 + k] = cuerpo.base[v * 3 + k]; for (let k = 0; k < 4; k++) brazo[i] = Math.max(brazo[i], cuerpo.pesos[v * 6 + k] / 255); }
    this.geo.setAttribute('canon', new THREE.BufferAttribute(canon, 3)); this.geo.setAttribute('brazo', new THREE.BufferAttribute(brazo, 1));
    this.det = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeDetalles, fragmentShader: fragmentoDetalles, blending: THREE.NoBlending, uniforms: unirDetalles() });
    this.blanco = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeUV, fragmentShader: fragmentoBlanco });
    this.dil = new THREE.ShaderMaterial({ ...comun, vertexShader: verticeFinal, fragmentShader: fragmentoDilatar, blending: THREE.NoBlending, uniforms: { t: { value: this.crudo.texture }, mascara: { value: this.mascara.texture }, paso: { value: 1 / LADO } } });
    this.malla = new THREE.Mesh(this.geo, this.mat); this.malla.frustumCulled = false; this.escena.add(this.malla);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dil); q.frustumCulled = false; this.cuadro.add(q);
  }
  dibujar(render: THREE.WebGLRenderer, lista: Tatuaje[], pj: Personaje): void {
    const auto = render.autoClear; render.autoClear = false; render.setClearColor(0, 0);
    if (!this.conMascara) { this.geo.setIndex(new THREE.BufferAttribute(this.cuerpo.tri, 1)); this.malla.material = this.blanco; render.setRenderTarget(this.mascara); render.clear(); render.render(this.escena, this.camara); this.conMascara = true; }
    render.setRenderTarget(this.crudo); render.clear();
    // Primero la piel (pecas, manchas, vello) y arriba los tatuajes
    if (hayDetalles(pj)) { ponerDetalles(this.det.uniforms, pj); this.geo.setIndex(new THREE.BufferAttribute(this.cuerpo.tri, 1)); this.malla.material = this.det; render.render(this.escena, this.camara); }
    this.malla.material = this.mat; (this.mat.uniforms.piel.value as THREE.Color).set(pj.piel);
    const plano = this.geo.getAttribute('plano') as THREE.BufferAttribute, u = this.mat.uniforms;
    for (const t of lista) {
      const d = desplegar(this.cuerpo, t.ancla, t.tam * 0.75 + 0.02), idx = triangulosValidos(this.cuerpo, d);
      for (let i = 0; i < this.cuerpo.mapa.length; i++) { const v = this.cuerpo.mapa[i]; plano.setXY(i, d[v * 2] || 0, d[v * 2 + 1] || 0); }
      plano.needsUpdate = true; this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
      u.dibujo.value = this.dibujos[t.id]; (u.eje.value as THREE.Vector2).set(Math.cos(t.giro), Math.sin(t.giro)); u.tam.value = t.tam; (u.color.value as THREE.Color).set(t.color || colorMarca(t.id, pj.piel)); u.opacidad.value = t.opacidad;
      this.mat.uniformsNeedUpdate = true; render.render(this.escena, this.camara);
    }
    render.setRenderTarget(this.destino); render.clear(); render.render(this.cuadro, this.camara); render.setRenderTarget(null); render.autoClear = auto;
  }
  liberar(): void { for (const x of [this.crudo, this.mascara, this.destino, this.geo, this.mat, this.det, this.blanco, this.dil]) x.dispose(); }
}
