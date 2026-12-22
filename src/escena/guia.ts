import * as THREE from 'three';
import type { Puesta, Prenda } from '../prendas/prenda.ts';

/** Lo que muestra la guía: dónde está el centro de la prenda y dónde está su lugar, en píxeles del lienzo. */
export interface Guia { id: string; x: number; y: number; ix: number; iy: number; /** Se está llevando con el puntero. */ llevando: boolean; /** Si se suelta acá, vuelve al ropero. */ fuera: boolean; /** Está exactamente en su lugar, también en profundidad. */ enLugar: boolean }

const PIXELES = 28, MIN = 0.012, MAX = 0.08;
/** Distancia, en metros, a la que el imán atrapa. Es fija en pantalla, pero nunca abarca medio cuerpo ni desaparece de cerca. */
export const alcance = (porPixel: number): number => Math.max(MIN, Math.min(MAX, PIXELES * porPixel));
export const separada = (q: Pick<Puesta, 'dx' | 'dy' | 'dz'>): number => Math.hypot(q.dx, q.dy, q.dz);
/** Con el imán, una prenda cerca de su lugar se pega. Lejos, queda donde está. */
export const atraer = (q: Puesta, porPixel: number): Puesta => (separada(q) < alcance(porPixel) ? { ...q, dx: 0, dy: 0, dz: 0 } : q);
/** Texto de la guía: cuánto falta correrla, en píxeles de esta vista. */
export function falta(g: Guia): { x: number; y: number } { const n = (v: number) => Math.round(v) || 0; return { x: n(g.ix - g.x), y: n(g.iy - g.y) }; }

const vertice = /* glsl */ `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const mascara = /* glsl */ `precision mediump float; out vec4 o; void main() { o = vec4(1.0); }`;
const plano = /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const contorno = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 paso; uniform float grueso; uniform vec3 color;
void main() {
  float c = texture(t, vUv).r, cerca = c, lejos = c;
  for (int i = 0; i < 12; i++) { float g = float(i) * .5235988; vec2 d = vec2(cos(g), sin(g)) * paso; cerca = max(cerca, texture(t, vUv + d * 1.6).r); lejos = max(lejos, texture(t, vUv + d * 3.2).r); }
  // Trazos de color sobre un halo blanco: se lee sobre cualquier piel, tela o fondo
  float trazo = step(.34, fract((gl_FragCoord.x + gl_FragCoord.y) / (11.0 * grueso))), linea = (cerca - c) * trazo, halo = (lejos - c) * .75;
  float a = max(max(linea, halo), c * .13); vec3 k = mix(mix(color, vec3(1.0), step(.01, halo)), color, linea);
  o = vec4(k * a, a);
}`;

/** Silueta de la prenda en su lugar ideal. Se dibuja encima de todo, así se ve también a través del cuerpo y desde cualquier ángulo. */
export class Silueta {
  private escena = new THREE.Scene(); private cuadro = new THREE.Scene(); private camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private destino = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  private malla = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertice, fragmentShader: mascara, side: THREE.DoubleSide, depthTest: false, depthWrite: false }));
  private final = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: plano, fragmentShader: contorno, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { t: { value: this.destino.texture }, paso: { value: new THREE.Vector2() }, grueso: { value: 1 }, color: { value: new THREE.Color() } } });
  private de: Prenda | null = null;
  constructor() { this.malla.frustumCulled = false; this.malla.matrixAutoUpdate = false; this.escena.add(this.malla); this.cuadro.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.final)); }
  dibujar(r: THREE.WebGLRenderer, camara: THREE.Camera, mundo: THREE.Matrix4, p: Prenda, escala: number, pegada: boolean): void {
    const g = this.malla.geometry, d = r.getDrawingBufferSize(new THREE.Vector2()), grueso = r.getPixelRatio(); if (this.destino.width !== d.x || this.destino.height !== d.y) this.destino.setSize(d.x, d.y);
    if (this.de !== p) { this.de = p; g.dispose(); g.setAttribute('position', new THREE.BufferAttribute(p.ajustada, 3)); g.setIndex(new THREE.BufferAttribute(p.triForma, 1)); } g.getAttribute('position').needsUpdate = true;
    const [x, y, z] = p.centro, e = 1 - escala; this.malla.matrix.makeScale(escala, escala, escala).setPosition(x * e, y * e, z * e).premultiply(mundo); this.malla.matrixWorldNeedsUpdate = true;
    const u = this.final.uniforms; (u.paso.value as THREE.Vector2).set(grueso / d.x, grueso / d.y); u.grueso.value = grueso; (u.color.value as THREE.Color).set(pegada ? '#2b8a3e' : '#0b7285');
    const limpia = r.autoClear; r.setRenderTarget(this.destino); r.setClearColor(0, 0); r.clear(); r.render(this.escena, camara); r.setRenderTarget(null); r.autoClear = false; r.render(this.cuadro, this.camara); r.autoClear = limpia;
  }
  liberar(): void { this.malla.geometry.dispose(); this.malla.material.dispose(); this.final.dispose(); this.destino.dispose(); }
}
