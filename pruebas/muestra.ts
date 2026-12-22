import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Crudo } from '../src/marcas/modelo.ts';
import { ajeno } from './ajeno.ts';
import { cuerpo } from './comun.ts';
/** Archivos de prueba propios, sin marcas ni material de terceros: un logo y modelos hechos con los moldes del catálogo, deformados como si vinieran de otro programa. */
const crc = (b: Uint8Array) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
export function png(w: number, h: number, f: (x: number, y: number) => number[]): Buffer {
  const d = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), y * (w * 4 + 1) + 1 + x * 4);
  const t = (n: string, b: Buffer) => { const q = Buffer.concat([Buffer.from(n), b]), r = Buffer.alloc(8 + q.length); r.writeUInt32BE(b.length); q.copy(r, 4); r.writeUInt32BE(crc(q), 4 + q.length); return r; }, i = Buffer.alloc(13); i.writeUInt32BE(w); i.writeUInt32BE(h, 4); i.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), t('IHDR', i), t('IDAT', deflateSync(d)), t('IEND', Buffer.alloc(0))]);
}
export function glb(c: Crudo, imagen: Buffer | null, extra: { nombre: string; pos: number[]; tri: number[] } | null = null): Buffer {
  const trozos: Buffer[] = [], vistas: object[] = [], acc: object[] = []; let o = 0; const poner = (b: Buffer) => { vistas.push({ buffer: 0, byteOffset: o, byteLength: b.length }); const r = Buffer.alloc(Math.ceil(b.length / 4) * 4); b.copy(r); trozos.push(r); o += r.length; return vistas.length - 1; }, buf = (x: ArrayBufferView) => Buffer.from(x.buffer, x.byteOffset, x.byteLength), campo = (x: ArrayBufferView, componentType: number, type: string, count: number) => acc.push({ bufferView: poner(buf(x)), componentType, type, count }) - 1;
  const malla = (n: string, pos: Float32Array, uv: Float32Array | null, tri: Uint32Array, material?: number) => ({ name: n, primitives: [{ attributes: { POSITION: campo(pos, 5126, 'VEC3', pos.length / 3), ...(uv ? { TEXCOORD_0: campo(uv, 5126, 'VEC2', uv.length / 2) } : {}) }, indices: campo(tri, 5125, 'SCALAR', tri.length), material }] });
  const meshes = [malla('Prenda', c.pos, c.uv, c.tri, 0)]; if (extra) meshes.push(malla(extra.nombre, Float32Array.from(extra.pos), null, Uint32Array.from(extra.tri)));
  const j = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: meshes.map((_, i) => i) }], nodes: meshes.map((m, mesh) => ({ mesh, name: m.name })), meshes, materials: [{ name: 'Tela', pbrMetallicRoughness: imagen ? { baseColorTexture: { index: 0 } } : { baseColorFactor: [0.2, 0.05, 0.3, 1] } }], ...(imagen ? { textures: [{ source: 0 }], images: [{ mimeType: 'image/png', bufferView: poner(imagen) }] } : {}), accessors: acc, bufferViews: vistas, buffers: [{ byteLength: o }] };
  const t = Buffer.from(JSON.stringify(j)), J = Buffer.alloc(Math.ceil(t.length / 4) * 4, 32); t.copy(J); const B = Buffer.concat(trozos), cab = (n: number, id: number) => { const h = Buffer.alloc(8); h.writeUInt32LE(n); h.writeUInt32LE(id, 4); return h; }, h = Buffer.alloc(12); h.writeUInt32LE(0x46546c67); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + J.length + B.length, 8); return Buffer.concat([h, cab(J.length, 0x4e4f534a), J, cab(B.length, 0x004e4942), B]);
}
export const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120"><script>window.colado = 1</script><rect width="200" height="120" fill="#fff"/><path d="M20 100 L60 20 L100 100 Z" fill="#0b6e8f"/><circle cx="145" cy="60" r="38" fill="#e8553d"/><circle cx="145" cy="60" r="16" fill="#fff"/></svg>';
/** Franjas en diagonal con un borde oscuro: si el dibujo se da vuelta o se corre, se nota. */
const franjas = (x: number, y: number): number[] => ((x + y) % 64 < 32 ? [214, 72, 90, 255] : [247, 236, 214, 255]);
export function escribir(d: string): void {
  mkdirSync(d, { recursive: true }); const c = cuerpo(), im = png(256, 256, franjas), caja = [-0.3, 0, -0.3, 0.3, 0, -0.3, 0.3, 0, 0.3, -0.3, 0, 0.3].map((v, i) => (i % 3 === 1 ? 180 : v * 100));
  writeFileSync(join(d, 'logo-propio.svg'), LOGO); writeFileSync(join(d, 'trama.png'), png(128, 128, (x, y) => ((x >> 5) + (y >> 5)) % 2 ? [40, 60, 110, 255] : [230, 190, 90, 255]));
  writeFileSync(join(d, 'Remera a franjas.glb'), glb(ajeno('remera', c, { unidad: 0.01, brazos: 0, vuelta: true }), im, { nombre: 'Mannequin_Head', pos: caja, tri: [0, 1, 2, 0, 2, 3] }));
  writeFileSync(join(d, 'jean.glb'), glb(ajeno('jean', c, { unidad: 0.0254, zArriba: true }), null)); writeFileSync(join(d, 'zapatilla.glb'), glb(ajeno('zapatillas', c, { mitad: true }), im)); writeFileSync(join(d, 'roto.glb'), Buffer.from('glTF nada'));
}
if (process.argv[1]?.endsWith('muestra.ts')) escribir(process.argv[2]);
