import * as THREE from 'three';
import { RAICES } from '../pelo/peinado.ts';
const A = 160, B = 80;
/** Cuero cabelludo rapado a mano: cuánto pelo corto se pinta en cada dirección desde el centro del cráneo. Blanco: no cambia nada. */
export class Cuero {
  private datos = new Uint8Array(A * B).fill(255); readonly textura = new THREE.DataTexture(this.datos, A, B, THREE.RedFormat, THREE.UnsignedByteType); /** Las tres raíces más cercanas a cada punto y cuánto pesan. */ private de: Int16Array | null = null; private peso = new Float32Array(A * B * 3); private limpio = true;
  constructor(private raices: () => { x: number; y: number; z: number }[]) { this.textura.wrapS = THREE.RepeatWrapping; this.textura.minFilter = this.textura.magFilter = THREE.LinearFilter; this.textura.needsUpdate = true; }
  pintar(topes: Float32Array): void {
    let hay = false; for (let i = 0; i < RAICES; i++) if (topes[i] < 0.006) { hay = true; break; } if (!hay && this.limpio) return; this.limpio = !hay;
    if (!this.de) { const R = this.raices().map((r) => { const x = r.x, y = r.y - 1.70425, z = r.z - 0.0389, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }); this.de = new Int16Array(A * B * 3); for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const g = ((a + 0.5) / A - 0.5) * 2 * Math.PI, f = ((b + 0.5) / B) * Math.PI, x = Math.sin(g) * Math.sin(f), y = Math.cos(f), z = Math.cos(g) * Math.sin(f); const m = [0, 0, 0], c = [-2, -2, -2]; for (let i = 0; i < R.length; i++) { const d = R[i][0] * x + R[i][1] * y + R[i][2] * z; let k = 3; while (k && d > c[k - 1]) k--; if (k < 3) { c.splice(k, 0, d); m.splice(k, 0, i); c.pop(); m.pop(); } } const j = (b * A + a) * 3, w = c.map((d) => 1 / (1.0002 - d)), s = w[0] + w[1] + w[2]; for (let k = 0; k < 3; k++) { this.de[j + k] = m[k]; this.peso[j + k] = w[k] / s; } } }
    const tono = (l: number) => (l >= 0.006 ? 255 : l < 0.0005 ? 0 : 255 * (0.42 + (l / 0.006) * 0.4));
    // Entre largos cortos se funde, para que un degradé no quede escalonado; contra el pelo largo el borde es neto
    for (let i = 0; i < A * B; i++) { const j = i * 3, l0 = topes[this.de[j]], l1 = topes[this.de[j + 1]], l2 = topes[this.de[j + 2]]; this.datos[i] = Math.max(l0, l1, l2) < 0.03 ? tono(l0) * this.peso[j] + tono(l1) * this.peso[j + 1] + tono(l2) * this.peso[j + 2] : tono(l0); } this.textura.needsUpdate = true;
  }
  liberar(): void { this.textura.dispose(); }
}
