import * as THREE from 'three';
import { fragmentoFondo, verticeFondo } from '../render/shaders.ts';
import { FONDOS, leerFondo } from './fondos.ts';

/** El lugar donde está parado el personaje: malla con la luz ya calculada, cielo en degradé y color de la luz. */
export class Decorado {
  readonly malla = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: verticeFondo, fragmentShader: fragmentoFondo, blending: THREE.NoBlending, uniforms: { minimo: { value: new THREE.Vector3() }, lado: { value: new THREE.Vector3(1, 1, 1) }, corte: { value: 0 }, pies: { value: new THREE.Vector4() } } }));
  /** Compartidos con el dibujo final. */
  readonly u = { cielo: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, mira: { value: new THREE.Vector4() }, luzDe: { value: new THREE.Vector3() }, luzColor: { value: new THREE.Color(1, 1, 1) }, luzSombra: { value: new THREE.Color(1, 1, 1) } };
  private id = ''; private hechos = new Map<string, THREE.BufferGeometry>(); private vivo = true; oculto = false;
  constructor(private listo: () => void) { this.malla.frustumCulled = false; this.malla.visible = false; this.malla.renderOrder = 5; }
  /** Hay algo detrás del personaje, aparte de la plataforma. */
  get hay(): boolean { return !!this.id && !this.oculto; }
  get puesto(): string { return this.id; }
  private traidas = new Map<string, Promise<void>>();
  /** Baja el lugar una sola vez. Mientras tanto queda lo que había. */
  async poner(id: string): Promise<void> {
    this.pedido = id; if (id === this.id) return; if (id && id[0] !== '#' && !this.hechos.has(id)) { let t = this.traidas.get(id); if (!t) { t = this.traer(id).finally(() => this.traidas.delete(id)); this.traidas.set(id, t); } await t; }
    if (!this.vivo || this.pedido !== id) return; this.id = id; const g = this.hechos.get(id); if (g) { this.malla.geometry = g; const m = g.userData as { min: number[]; lado: number[] }; (this.malla.material.uniforms.minimo.value as THREE.Vector3).fromArray(m.min); (this.malla.material.uniforms.lado.value as THREE.Vector3).fromArray(m.lado); this.hechos.delete(id); this.hechos.set(id, g); }
    // En la placa quedan los tres últimos lugares
    for (const [k, v] of this.hechos) if (this.hechos.size > 3 && k !== id) { v.dispose(); this.hechos.delete(k); } this.listo();
  }
  private pedido = '';
  private async traer(id: string): Promise<void> {
    const r = await fetch(`/fondos/${id}.bin`); if (!r.ok) throw new Error(`Fondo ${id}: ${r.status}`); const m = leerFondo(await r.arrayBuffer()), g = new THREE.BufferGeometry(); if (!this.vivo) return;
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(m.color, 4, true)); g.setIndex(new THREE.BufferAttribute(m.tri, 1)); g.userData = { min: m.min, lado: m.lado }; this.hechos.set(id, g);
  }
  /** Antes de cada cuadro: `giro` es el del personaje y `suelo`, la altura del piso. */
  acomodar(c: THREE.PerspectiveCamera, giro: number, suelo: number, dist: number, pies: number[]): void {
    const f = this.hay ? FONDOS.get(this.id) : undefined, liso = this.hay && !f, U = this.u, m = this.malla.material.uniforms, e = c.matrixWorld.elements, tan = Math.tan((c.fov * Math.PI) / 360) / c.zoom; this.malla.visible = !!f && c.position.y > suelo; this.malla.position.y = suelo;
    U.cielo.value.forEach((v, i) => { if (!this.hay) { v.set(0, 0, 0, 0); return; } const k = COLOR.set(liso ? this.id : f!.cielo[i]); v.set(k.r, k.g, k.b, 1); }); U.mira.value.set(-e[9], e[5] * tan, tan * c.aspect, tan);
    U.luzColor.value.set(f?.luz.color ?? '#ffffff'); U.luzSombra.value.set(f?.luz.sombra ?? '#ffffff'); U.luzDe.value.fromArray(f?.luz.de ?? [0, 1, 0]).normalize().applyAxisAngle(EJE, giro).transformDirection(c.matrixWorldInverse);
    // Lo que queda entre la cámara y el personaje no se dibuja
    m.corte.value = Math.max(0.05, dist - 1.5); (m.pies.value as THREE.Vector4).fromArray(pies);
  }
  liberar(): void { this.vivo = false; for (const g of this.hechos.values()) g.dispose(); this.malla.geometry.dispose(); this.malla.material.dispose(); }
}
const EJE = new THREE.Vector3(0, 1, 0), COLOR = new THREE.Color();
