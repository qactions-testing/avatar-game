/* Saca polígonos de una pieza sin mover ni volver a vincular los puntos que quedan: conserva el dibujo y el ajuste al cuerpo.
   node --experimental-transform-types --no-warnings herramientas/aligerar.ts <public/f3> <id>:<triángulos>[,…]   Va después de piezas.py. */
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import type { Campos, Indice } from '../src/nucleo/binario.ts';
import { leer } from '../src/nucleo/binario.ts';
import { cuerpo } from '../pruebas/comun.ts';
const [, , D, lista] = process.argv, I = JSON.parse(readFileSync(`${D}/indice.json`, 'utf8')) as Indice, B = cuerpo().base; await S.ready;
for (const x of lista.split(',')) {
  const [id, n] = x.split(':'), meta = Number(n) * 3, e = I.piezas[id], b = readFileSync(`${D}/${e.archivo}`), d = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, l = <T,>(k: string) => leer(d, e.campos, k) as unknown as T;
  const ref = l<Uint16Array>('ref'), w = l<Float32Array>('w'), dd = l<Float32Array>('d'), uv = l<Float32Array>('uv'), mapa = l<Uint16Array>('mapa'), tri = l<Uint16Array>('tri'); if (tri.length <= meta) { console.log(id, 'ya es liviana'); continue; }
  const s = [0.1, 0.1, 0.1]; (['x', 'y', 'z'] as const).forEach((k, i) => { const q = e.escalas[k]; if (q) s[i] = Math.abs(B[q[0] * 3 + i] - B[q[1] * 3 + i]) / q[2]; });
  const p = new Float32Array(mapa.length * 3); mapa.forEach((v, i) => { for (let k = 0; k < 3; k++) { p[i * 3 + k] = dd[v * 3 + k] * s[k]; for (let j = 0; j < 3; j++) p[i * 3 + k] += w[v * 3 + j] * B[ref[v * 3 + j] * 3 + k]; } });
  const r = S.simplifyWithAttributes(Uint32Array.from(tri), p, 3, uv, 2, [0.1, 0.1], null, meta, 0.02, ['Prune'])[0];
  const usoU = [...new Set(r)].sort((a, c) => a - c), usoV = [...new Set(usoU.map((i) => mapa[i]))].sort((a, c) => a - c), nu = new Map(usoU.map((v, i) => [v, i])), nv = new Map(usoV.map((v, i) => [v, i])), de = (a: ArrayLike<number>, u: number[], k: number) => u.flatMap((v) => Array.from({ length: k }, (_, j) => a[v * k + j]));
  const campos: Campos = {}, trozos: Uint8Array[] = []; let en = 0; for (const [k, a] of [['ref', Uint16Array.from(de(ref, usoV, 3))], ['w', Float32Array.from(de(w, usoV, 3))], ['d', Float32Array.from(de(dd, usoV, 3))], ['uv', Float32Array.from(de(uv, usoU, 2))], ['mapa', Uint16Array.from(usoU, (i) => nv.get(mapa[i])!)], ['tri', Uint16Array.from(r, (i) => nu.get(i)!)]] as const) { while (en % 4) { trozos.push(new Uint8Array(1)); en++; } campos[k] = { tipo: a instanceof Float32Array ? 'float32' : 'uint16', desde: en, largo: a.length }; trozos.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); en += a.byteLength; }
  writeFileSync(`${D}/${e.archivo}`, Buffer.concat(trozos)); I.piezas[id] = { ...e, campos }; console.log(id, tri.length / 3, '→', r.length / 3, 'triángulos');
}
writeFileSync(`${D}/indice.json`, JSON.stringify(I));
