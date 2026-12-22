import * as THREE from 'three';
import type { Prenda } from '../prendas/prenda.ts';
import { fragmentoBlanco, verticePlano } from './shaders.ts';

/** Dibuja en un mapa cilíndrico del torso lo que queda debajo de una prenda. */
export class Relieve {
  readonly destino = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
  private escena = new THREE.Scene(); private camara = new THREE.Camera(); private geo = new THREE.BufferGeometry();
  private mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: verticePlano, fragmentShader: fragmentoBlanco, side: THREE.DoubleSide, depthTest: false, blending: THREE.NoBlending });
  constructor() { const m = new THREE.Mesh(this.geo, this.mat); m.frustumCulled = false; this.escena.add(m); }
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
    this.geo.dispose(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    render.setRenderTarget(this.destino); render.setClearColor(0x000000, 0); render.clear(); if (v.length) render.render(this.escena, this.camara); render.setRenderTarget(null);
    return v.length > 0;
  }
  liberar(): void { this.destino.dispose(); this.geo.dispose(); this.mat.dispose(); }
}
