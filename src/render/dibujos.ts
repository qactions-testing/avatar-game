import * as THREE from 'three';
import { LOGOS } from '../marcas/marcas.ts';
import { MARCAS, type Tatuaje } from '../nucleo/estado.ts';
import { esImagen, LETRAS, TATUAJES } from '../pintura/tatuajes.ts';

/** `mapa`: cantidad de tinta en el alfa y peso de cada relleno en el color. `imagen`: colores propios. */
export interface Lamina { textura: THREE.Texture; aspecto: number; modo: 'mapa' | 'imagen' }
const TOPE = 32, LADO = 1024;
export const claveDibujo = (t: Tatuaje): string => { const f = TATUAJES.get(t.id); return f?.texto ? `letra:${t.letra ?? f.letra}:${t.texto ?? f.texto}` : t.id; };
/** Escribe el texto en un lienzo ajustado a sus letras. */
export function escribir(texto: string, familia: string, alto = 200): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, l = texto.split('\n'), fuente = (n: number) => `${n}px "${familia}"`; g.font = fuente(alto);
  const m = l.map((x) => g.measureText(x)), izq = Math.max(1, ...m.map((x) => x.actualBoundingBoxLeft)), ancho = Math.max(1, ...m.map((x) => x.width + Math.max(0, x.actualBoundingBoxRight - x.width))) + izq, sube = Math.max(alto * 0.5, m[0].actualBoundingBoxAscent), baja = Math.max(alto * 0.1, m[l.length - 1].actualBoundingBoxDescent), alt = sube + baja + (l.length - 1) * alto * 1.05, k = Math.min(LADO / (ancho * 1.06), LADO / (alt * 1.06), 3);
  c.width = Math.ceil(ancho * 1.06 * k); c.height = Math.ceil(alt * 1.06 * k); g.setTransform(k, 0, 0, k, ancho * 0.03 * k + izq * k, alt * 0.03 * k + sube * k); g.font = fuente(alto); g.fillStyle = '#000'; l.forEach((x, i) => g.fillText(x, (ancho - izq - m[i].width) / 2, i * alto * 1.05)); return c;
}
/** Dibujos de los tatuajes: se bajan cuando se usan y solo quedan en memoria los últimos. */
export class Dibujos {
  private listos = new Map<string, Lamina | null>(); private vivo = true;
  constructor(private ruta: string, private alLlegar: () => void) {}
  /** Sin valor mientras se baja, o si la imagen ya no está. */
  pedir(t: Tatuaje): Lamina | null {
    const k = claveDibujo(t), l = this.listos.get(k); if (l !== undefined) { if (l) { this.listos.delete(k); this.listos.set(k, l); } return l; }
    if (esImagen(t.id) && !LOGOS.has(t.id)) return null; this.listos.set(k, null); void this.traer(t).then((x) => { if (!this.vivo || !this.listos.has(k)) { x.textura.dispose(); return; } this.listos.delete(k); this.listos.set(k, x); this.podar(); this.alLlegar(); }).catch((e: unknown) => { console.warn(k, e); setTimeout(() => { if (this.listos.get(k) === null) this.listos.delete(k); }, 5000); }); return null;
  }
  /** Lo que no entra se suelta de la placa; el dibujo ya está aplanado en la piel. */
  private podar(): void { let n = [...this.listos.values()].filter(Boolean).length; for (const l of this.listos.values()) { if (n <= TOPE) break; if (l) { l.textura.dispose(); n--; } } }
  olvidar(id: string): void { this.listos.get(id)?.textura.dispose(); this.listos.delete(id); }
  private async traer(t: Tatuaje): Promise<Lamina> {
    const f = TATUAJES.get(t.id); let textura: THREE.Texture, aspecto = 1, modo: Lamina['modo'] = 'mapa';
    if (f?.texto) { const familia = LETRAS.get(t.letra ?? f.letra!)!.familia, x = t.texto ?? f.texto; await document.fonts.load(`40px "${familia}"`, x); const c = escribir(x, familia); textura = new THREE.CanvasTexture(c); aspecto = c.width / c.height; }
    else if (esImagen(t.id)) { const d = LOGOS.get(t.id)!, c = document.createElement('canvas'); c.width = Math.round(LADO * Math.min(1, d.aspecto)); c.height = Math.round(LADO * Math.min(1, 1 / d.aspecto)); d.pintar(c.getContext('2d')!, c.width, c.height); textura = new THREE.CanvasTexture(c); aspecto = d.aspecto; modo = 'imagen'; }
    else textura = await new THREE.TextureLoader().loadAsync(MARCAS.includes(t.id) ? `${this.ruta}/tatuaje_${t.id}.webp` : `/tatuajes/${t.id}.webp`);
    textura.premultiplyAlpha = true; textura.anisotropy = 4; textura.needsUpdate = true; return { textura, aspecto, modo };
  }
  liberar(): void { this.vivo = false; for (const l of this.listos.values()) l?.textura.dispose(); this.listos.clear(); }
}
