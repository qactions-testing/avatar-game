import * as THREE from 'three';
import { RAICES } from '../pelo/peinado.ts';
const A = 160, B = 80;
/** Cuero cabelludo rapado a mano: cuánto pelo corto se pinta en cada dirección desde el centro del cráneo. Blanco: no cambia nada. */
export class Cuero {
  private datos = new Uint8Array(A * B).fill(255); readonly textura = new THREE.DataTexture(this.datos, A, B, THREE.RedFormat, THREE.UnsignedByteType); private de: Int16Array | null = null; private limpio = true;
  constructor(private raices: () => { x: number; y: number; z: number }[]) { this.textura.wrapS = THREE.RepeatWrapping; this.textura.minFilter = this.textura.magFilter = THREE.LinearFilter; this.textura.needsUpdate = true; }
  pintar(topes: Float32Array): void {
    let hay = false; for (let i = 0; i < RAICES; i++) if (topes[i] < 0.006) { hay = true; break; } if (!hay && this.limpio) return; this.limpio = !hay;
    if (!this.de) { const R = this.raices().map((r) => { const x = r.x, y = r.y - 1.70425, z = r.z - 0.0389, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }); this.de = new Int16Array(A * B); for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const g = ((a + 0.5) / A - 0.5) * 2 * Math.PI, f = ((b + 0.5) / B) * Math.PI, x = Math.sin(g) * Math.sin(f), y = Math.cos(f), z = Math.cos(g) * Math.sin(f); let m = 0, md = -2; for (let i = 0; i < R.length; i++) { const d = R[i][0] * x + R[i][1] * y + R[i][2] * z; if (d > md) { md = d; m = i; } } this.de[b * A + a] = m; } }
    for (let i = 0; i < A * B; i++) { const l = topes[this.de[i]]; this.datos[i] = l >= 0.006 ? 255 : l < 0.0005 ? 0 : 255 * (0.42 + (l / 0.006) * 0.4); } this.textura.needsUpdate = true;
  }
  liberar(): void { this.textura.dispose(); }
}
