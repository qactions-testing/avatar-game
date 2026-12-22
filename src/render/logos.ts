import * as THREE from 'three';
import type { Dibujo } from '../marcas/marcas.ts';
const N = 512;
/** Parte del cuadrado que ocupa el dibujo: alrededor queda aire para la base de los parches. */
const UTIL = 0.8;
export const util = (d: Dibujo): number => (d.continuo ? 1 : UTIL);
const texturas = new Map<string, THREE.CanvasTexture>();
/** Dibujo estirado al cuadrado; la proporción la pone el shader. El alfa va multiplicado para que los bordes no se ensucien. */
export function texturaLogo(d: Dibujo): THREE.Texture {
  let t = texturas.get(d.id); if (t) return t; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, v = util(d), m = (N * (1 - v)) / 2; g.translate(m, m); d.pintar(g, N * v, N * v);
  t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.anisotropy = 4; if (d.continuo) t.wrapS = t.wrapT = THREE.RepeatWrapping; texturas.set(d.id, t); return t;
}
export function soltarLogo(id: string): void { texturas.get(id)?.dispose(); texturas.delete(id); }
export function soltarLogos(): void { for (const t of texturas.values()) t.dispose(); texturas.clear(); }
/** Logo en chico para los paneles. */
export function fotoLogo(d: Dibujo, lado = 96): string { const c = document.createElement('canvas'); c.width = c.height = lado; const g = c.getContext('2d')!, w = lado * 0.92 * Math.min(1, d.aspecto), h = lado * 0.92 * Math.min(1, 1 / d.aspecto); g.imageSmoothingQuality = 'high'; g.translate((lado - w) / 2, (lado - h) / 2); d.pintar(g, w, h); return c.toDataURL(); }
