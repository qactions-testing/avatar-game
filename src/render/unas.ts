import * as THREE from 'three';
import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Personaje } from '../nucleo/estado.ts';
import type { Acabado } from '../maquillaje/maquillaje.ts';
import { apoyos, CARAS, COLUMNAS, FILAS, moldear, POR_UNA, UNAS_VERTICES, type Medidas } from '../unas/malla.ts';
import { anchoEn, disenoUna, formaUna, UNAS_N, type Una } from '../unas/unas.ts';
import { entonar } from './rasgos.ts';
import { DIBUJOS, type Capa } from './unas_dibujos.ts';

type C2 = CanvasRenderingContext2D;
const CW = 200, CH = 256, COL = 5, FIL = 4;
const FIN: Record<Acabado, [number, number, number]> = { mate: [0, 0, 0], satinado: [0.4, 0, 0], brillante: [1, 0, 0], glitter: [0.7, 0.05, 1], metal: [0.6, 1, 0] };
const azar = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export const pielUna = (piel: string) => entonar(piel, 1.04, 0.99, 0.99, 14);
export const coloresUna = (u: Una, piel: string): string[] => disenoUna(u.diseno).colores.map((c, i) => u.colores[i] || c || pielUna(piel));

/** Cada capa dibuja en milímetros: x hacia un costado, y de la raíz a la punta. `w` es el ancho, `l` el largo total y `e` el lecho. */
const CAPAS: Record<string, Capa> = {
  ...DIBUJOS,
  medialuna: (g, q, _, w) => { g.globalAlpha = q.a ?? 1; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(w / 2, 0, w * 0.32, w * 0.2, 0, 0, 7); g.fill(); },
  borde: (g, q, _, w, l, e) => { g.globalAlpha = q.a ?? 1; g.fillStyle = '#fffaf2'; sonrisa(g, w, l, e, 0.25, 0); g.fill(); },
  frances: (g, q, C, w, l, e) => { g.fillStyle = C[q.c]; sonrisa(g, w, l, e - w * 0.12, q.curva ?? 0.5, 0); g.fill(); },
  linea: (g, q, C, w, l, e) => { const y = e - w * 0.12 - w * (q.sube ?? 0.1), k = w * (q.curva ?? 0.5); g.strokeStyle = C[q.c]; g.lineWidth = w * (q.ancho ?? 0.05); g.beginPath(); g.moveTo(-1, y + k * 0.5); g.quadraticCurveTo(w / 2, y - k * 0.5, w + 1, y + k * 0.5); g.stroke(); void l; },
  degrade: (g, q, C, w, l) => { const d = g.createLinearGradient(0, l * (q.desde ?? 0), 0, l * (q.hasta ?? 1)); d.addColorStop(0, C[q.c] + '00'); d.addColorStop(1, C[q.c]); g.fillStyle = d; g.fillRect(0, 0, w, l); },
  aura: (g, q, C, w, l) => { g.save(); g.translate(w / 2, l / 2); g.scale(1, l / w); const d = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.46); d.addColorStop(0, C[q.c]); d.addColorStop(0.45, C[q.c] + 'cc'); d.addColorStop(1, C[q.c] + '00'); g.fillStyle = d; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); },
  brillitos: (g, q, C, w, l) => { const r = azar(11), d = q.desde ?? 0; g.fillStyle = C[q.c]; const n = Math.round(w * l * 26); for (let i = 0; i < n; i++) { const x = r() * w, t = r(), k = r(), t1 = (t - d) / (1 - d); if (t1 < 0 || k > t1 ** 1.6 * 1.5) { r(); continue; } const s = w * (0.012 + 0.022 * r()); g.globalAlpha = 0.45 + 0.55 * k; g.fillStyle = k < 0.12 ? '#ffffff' : C[q.c]; g.fillRect(x, t * l, s, s); } },
  leopardo: (g, q, C, w, l) => { const r = azar(7), p = w * 0.3; for (let y = 0, f = 0; y < l + p; y += p * 0.82, f++) for (let x = (f % 2) * p * 0.5; x < w + p; x += p) { const X = x + (r() - 0.5) * p * 0.35, Y = y + (r() - 0.5) * p * 0.3, R = p * (0.24 + r() * 0.1), a = r() * 6; g.fillStyle = C[q.c2 ?? q.c]; g.beginPath(); g.ellipse(X, Y, R, R * 0.8, a, 0, 7); g.fill(); g.strokeStyle = C[q.c]; g.lineWidth = p * 0.15; g.lineCap = 'round'; for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(X, Y, R, R * 0.8, a, k * 3.1 + 0.3, k * 3.1 + 2.3 + r() * 0.5); g.stroke(); } } },
  cebra: (g, q, C, w, l) => { const r = azar(21), p = w * 0.34; g.fillStyle = C[q.c]; for (let y = p * 0.2, f = 0; y < l + p; y += p, f++) { const s = f % 2 ? 1 : -1, x0 = s > 0 ? 0 : w, h = p * (0.38 + r() * 0.15), m = w * (0.72 + r() * 0.3); g.beginPath(); g.moveTo(x0, y - h / 2); g.bezierCurveTo(x0 + s * m * 0.4, y - h, x0 + s * m * 0.6, y + h * 0.4, x0 + s * m, y + h * 0.1); g.bezierCurveTo(x0 + s * m * 0.6, y + h, x0 + s * m * 0.3, y, x0, y + h * 0.6); g.fill(); } },
  vaca: (g, q, C, w, l) => { const r = azar(4); g.fillStyle = C[q.c]; for (let y = 0, f = 0; y < l + w * 0.4; y += w * 0.55, f++) { const X = w * (f % 2 ? 0.78 : 0.24) + (r() - 0.5) * w * 0.2, R = w * (0.2 + r() * 0.1), n = 7, p = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, k = R * (0.7 + r() * 0.6); return [X + Math.cos(a) * k, y + Math.sin(a) * k]; }); g.beginPath(); for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (i) g.quadraticCurveTo(a[0], a[1], m[0], m[1]); else g.moveTo(m[0], m[1]); } g.fill(); } },
  marmol: (g, q, C, w, l) => { const r = azar(q.semilla ?? 3); g.strokeStyle = C[q.c]; g.lineCap = 'round'; for (let k = 0; k < (q.fino ? 2 : 4); k++) { let x = r() * w * 0.4, y = r() * l; g.lineWidth = w * (q.fino ? 0.022 : 0.03 + r() * 0.03); g.globalAlpha = q.fino ? 1 : 0.35 + r() * 0.4; g.beginPath(); g.moveTo(-1, y); while (x < w * 1.1) { const X = x + w * (0.1 + r() * 0.16), Y = y + (r() - 0.42) * w * 0.34; g.quadraticCurveTo(x + (r() - 0.3) * w * 0.1, y + (r() - 0.5) * w * 0.2, X, Y); x = X; y = Y; } g.stroke(); } },
  cuadros: (g, q, C, w, l) => { const n = q.n ?? 4, p = w / n; g.fillStyle = C[q.c]; for (let f = 0; f * p < l; f++) for (let k = f % 2; k < n; k += 2) g.fillRect(k * p, f * p, p, p); },
  llamas: (g, q, C, w, l) => { const base = l, n = 3, m = 1 - (q.menos ?? 0); g.fillStyle = C[q.c]; g.beginPath(); g.moveTo(-w * 0.1, base + 1); for (let k = 0; k < n; k++) { const x0 = (k / n) * w, x1 = ((k + 1) / n) * w, h = l * (k === 1 ? 0.72 : 0.5) * m, xm = (x0 + x1) / 2; g.lineTo(x0, base - h * 0.2); g.bezierCurveTo(x0 - w * 0.02, base - h * 0.6, xm + w * 0.1, base - h * 0.6, xm - w * 0.04, base - h); g.bezierCurveTo(xm + w * 0.2, base - h * 0.7, x1 - w * 0.02, base - h * 0.5, x1, base - h * 0.2); } g.lineTo(w * 1.1, base + 1); g.fill(); },
  flor: (g, q, C, w, l) => { const X = w * (0.5 + (q.x ?? 0) * 0.5), Y = l * (q.y ?? 0.5), R = w * (q.r ?? 0.2); g.fillStyle = C[q.c]; for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; g.beginPath(); g.ellipse(X + Math.cos(a) * R * 0.55, Y + Math.sin(a) * R * 0.55, R * 0.5, R * 0.36, a, 0, 7); g.fill(); } g.fillStyle = C[q.c2 ?? q.c]; g.beginPath(); g.arc(X, Y, R * 0.26, 0, 7); g.fill(); },
  corazon: (g, q, C, w, l) => { const X = w * (0.5 + (q.x ?? 0) * 0.5), Y = l * (q.y ?? 0.5), R = w * (q.r ?? 0.3); g.fillStyle = C[q.c]; g.beginPath(); /* derecho cuando la punta de la uña mira hacia abajo */ g.moveTo(X, Y + R); g.bezierCurveTo(X - R * 1.7, Y - R * 0.1, X - R * 0.8, Y - R * 1.15, X, Y - R * 0.4); g.bezierCurveTo(X + R * 0.8, Y - R * 1.15, X + R * 1.7, Y - R * 0.1, X, Y + R); g.fill(); },
  piedra: (g, q, C, w, l, e) => { const X = w * (0.5 + (q.x ?? 0) * 0.5), Y = Math.min(l, e) * (q.y ?? 0.2), R = w * (q.r ?? 0.1), c = C[q.c]; g.fillStyle = entonar(c, 0.45, 0.42, 0.45); g.beginPath(); g.arc(X, Y, R * 1.12, 0, 7); g.fill(); const T = [0.98, 0.7, 1.05, 0.6, 1.1, 0.78, 0.9, 0.66]; T.forEach((k, i) => { const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283; g.fillStyle = entonar(c, k, k, k, k > 0.95 ? 14 : 0); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); g.lineTo(X + Math.cos(b) * R, Y + Math.sin(b) * R); g.fill(); }); g.fillStyle = entonar(c, 1.05, 1.05, 1.05, 22); g.beginPath(); g.arc(X, Y, R * 0.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X - R * 0.3, Y - R * 0.3, R * 0.2, 0, 7); g.fill(); },
};
/** Todo lo que queda de la línea de sonrisa hacia la punta. */
function sonrisa(g: C2, w: number, l: number, y: number, curva: number, sube: number): void { const k = w * curva; y -= sube * w; g.beginPath(); g.moveTo(-1, y - k * 0.5); g.quadraticCurveTo(w / 2, y + k * 0.5, w + 1, y - k * 0.5); g.lineTo(w + 1, l + 1); g.lineTo(-1, l + 1); g.closePath(); }
/** Dibuja un diseño en un rectángulo, sin contorno: la forma la da la malla. */
export function pintarUna(g: C2, u: Una, piel: string, x: number, y: number, w: number, h: number, m: Medidas): void {
  const C = coloresUna(u, piel), W = m.ancho * 1000, T = m.total * 1000; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = C[0]; g.fillRect(x, y, w, h); g.translate(x, y); g.scale(w / W, h / T); for (const q of disenoUna(u.diseno).capas) { g.save(); CAPAS[q.t](g, q, C, W, T, m.lecho * 1000); g.restore(); } g.restore();
}
export const TIPOS_CAPA = Object.keys(CAPAS);

const fotos = new Map<string, string>(), clave = (u: Una, piel: string) => JSON.stringify([u, u.diseno === 'natural' && piel]);
/** La foto, si ya se dibujó. */ export const fotoHecha = (u: Una, piel: string): string | undefined => fotos.get(clave(u, piel));
/** Miniatura con el contorno de la forma, para los catálogos. */
export function fotoUna(u: Una, piel: string): string {
  const k = clave(u, piel), y = fotos.get(k); if (y) return y; const c = document.createElement('canvas'), g = c.getContext('2d')!, W = 0.012, lecho = 0.012, total = lecho + W * 2.3 * u.largo ** 1.35, H = 132, e = H / (lecho + W * 1.35), f = formaUna(u.forma), w = W * e, h = total * e; c.width = 84; c.height = H + 8; g.translate(42, 4); const P = new Path2D();
  for (const s of [-1, 1]) for (let i = 0; i <= 60; i++) { const t = s < 0 ? 1 - i / 60 : i / 60, d = t * total, a = Math.min(1, d / (W * 0.36)), m = Math.min(anchoEn(f, d, lecho, total), 0.4 + 0.6 * Math.sqrt(1 - (1 - a) ** 2)), x = (s * m * w) / 2, z = d * e + (f.sesgo && d > lecho * 0.8 ? ((d - lecho * 0.8) / (total - lecho * 0.8)) * f.sesgo * w * 0.5 * (s * m - 1) : 0); if (s < 0 && !i) P.moveTo(x, z); else P.lineTo(x, z); }
  P.closePath(); g.save(); g.clip(P); pintarUna(g, u, piel, -w / 2, 0, w, h, { ancho: W, lecho, total }); const l = g.createLinearGradient(-w / 2, 0, w / 2, 0), b = u.acabado || disenoUna(u.diseno).acabado, br = b === 'mate' ? 0 : b === 'satinado' ? 0.3 : 0.7; if (b === 'metal') { l.addColorStop(0, '#0008'); l.addColorStop(0.3, '#fffc'); l.addColorStop(0.5, '#0003'); l.addColorStop(0.75, '#0007'); l.addColorStop(1, '#fff8'); } else { l.addColorStop(0, '#0003'); l.addColorStop(0.2, '#0000'); l.addColorStop(0.26, `rgba(255,255,255,${br})`); l.addColorStop(0.36, `rgba(255,255,255,${br})`); l.addColorStop(0.42, '#0000'); l.addColorStop(0.8, '#0000'); l.addColorStop(1, '#0003'); } g.fillStyle = l; g.fillRect(-w, 0, w * 2, h); g.restore(); g.strokeStyle = '#0005'; g.lineWidth = 1.5; g.stroke(P);
  const r = c.toDataURL('image/webp', 0.9); fotos.set(k, r); return r;
}
/** Las veinte uñas en una sola malla y una sola textura: elegir una u otra no suma dibujos. */
export class Manicura {
  readonly malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private lienzo = document.createElement('canvas'); private textura = new THREE.CanvasTexture(this.lienzo); private hechas: string[] = []; private medidas: Medidas[] = []; private vistas = '';
  constructor(material: THREE.ShaderMaterial) {
    this.lienzo.width = CW * COL; this.lienzo.height = CH * FIL; this.textura.flipY = false; this.textura.anisotropy = 4; const g = new THREE.BufferGeometry(), N = UNAS_VERTICES, A = (k: string, a: THREE.TypedArray, w: number, n = false) => g.setAttribute(k, new THREE.BufferAttribute(a, w, n));
    A('position', new Float32Array(N * 3), 3); A('normal', new Float32Array(N * 3), 3); A('uv', new Float32Array(N * 2), 2); A('canon', new Float32Array(N * 3), 3); A('color', new Uint8Array(N * 4), 4, true); A('zonaV', new Uint8Array(N), 1, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(UNAS_N * CARAS.length), 1));
    this.malla = new THREE.Mesh(g, material); this.malla.frustumCulled = false; this.malla.name = 'unas'; material.uniforms.mapa.value = this.textura; material.uniforms.textura.value = 0;
  }
  private a(k: string) { return this.malla.geometry.getAttribute(k) as THREE.BufferAttribute; }
  /** `cuerpoNuevo` obliga a rehacer la forma. `tapada` dice si una prenda cubre ese dedo. */
  poner(c: Cuerpo, p: Personaje, cuerpoNuevo: boolean, tapada: (vertices: number[], n: number) => boolean): void {
    let forma = false, color = false; const g2 = this.lienzo.getContext('2d')!, uv = this.a('uv').array as Float32Array;
    p.unas.forEach((u, n) => {
      const k = JSON.stringify([u, p.piel]), igual = this.hechas[n] === k, vieja = this.medidas[n]; if (igual && !cuerpoNuevo) return; this.hechas[n] = k; forma = true;
      const m = (this.medidas[n] = moldear(c, n, u, this.a('position').array as Float32Array, this.a('normal').array as Float32Array, uv, this.a('canon').array as Float32Array)), x = (n % COL) * CW, y = Math.floor(n / COL) * CH;
      for (let i = n * POR_UNA; i < (n + 1) * POR_UNA; i++) { uv[i * 2] = (x + 3 + uv[i * 2] * (CW - 6)) / this.lienzo.width; uv[i * 2 + 1] = (y + 3 + uv[i * 2 + 1] * (CH - 6)) / this.lienzo.height; }
      if (igual && vieja && Math.abs(vieja.total / vieja.ancho - m.total / m.ancho) < 0.02) return; pintarUna(g2, u, p.piel, x, y, CW, CH, m); const f = FIN[u.acabado || disenoUna(u.diseno).acabado], K = this.a('color').array; for (let i = n * POR_UNA; i < (n + 1) * POR_UNA; i++) { K[i * 4] = f[0] * 255; K[i * 4 + 1] = f[1] * 255; K[i * 4 + 2] = f[2] * 255; K[i * 4 + 3] = 255; } color = true;
    });
    if (forma) for (const k of ['position', 'normal', 'uv', 'canon', 'color']) this.a(k).needsUpdate = true; if (color) this.textura.needsUpdate = true;
    const ve = p.unas.map((_, n) => !tapada(apoyos(n), n)), v = ve.join(); if (v !== this.vistas) { this.vistas = v; const X = this.malla.geometry.index!; let t = 0; ve.forEach((si, n) => { if (si) for (const q of CARAS) X.array[t++] = q + n * POR_UNA; }); X.needsUpdate = true; this.malla.geometry.setDrawRange(0, t); this.malla.visible = t > 0; }
    this.malla.geometry.boundingSphere = null;
  }
  /** Centro y dirección de un grupo de uñas. */
  centro(l: number[]): { p: number[]; n: number[] } { const P = this.a('position').array, N = this.a('normal').array, p = [0, 0, 0], n = [0, 0, 0]; for (const u of l) { const i = (u * POR_UNA + (FILAS >> 1) * COLUMNAS + (COLUMNAS >> 1)) * 3; for (let k = 0; k < 3; k++) { p[k] += P[i + k] / l.length; n[k] += N[i + k]; } } const m = Math.hypot(n[0], n[1], n[2]) || 1; return { p, n: n.map((x) => x / m) }; }
  tapadas(l: number[]): boolean { const v = this.vistas.split(','); return this.vistas !== '' && l.some((n) => v[n] === 'false'); }
  deCara(cara: number): number { return Math.floor(this.malla.geometry.index!.getX(cara * 3) / POR_UNA); }
  liberar(): void { this.textura.dispose(); this.malla.geometry.dispose(); this.malla.material.dispose(); }
}
