import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { esFondo, leerFondo, LISTA_FONDOS } from '../src/escena/fondos.ts';
import { INICIAL, validar } from '../src/nucleo/estado.ts';

const D = 'public/fondos/', leer = (id: string) => { const b = readFileSync(`${D}${id}.bin`); return leerFondo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
test('hay 35 fondos, con id y nombre únicos y colores válidos', () => {
  assert.equal(LISTA_FONDOS.length, 35); for (const k of ['id', 'nombre'] as const) assert.equal(new Set(LISTA_FONDOS.map((f) => f[k])).size, 35);
  for (const f of LISTA_FONDOS) { for (const c of [...f.cielo, f.luz.color, f.luz.sombra]) assert.match(c, /^#[0-9a-f]{6}$/i, f.id); assert.ok(f.luz.de.length === 3 && Math.hypot(...f.luz.de) > 0.5, f.id); }
});
test('cada fondo tiene su archivo y no sobra ninguno', () => { assert.deepEqual(readdirSync(D).filter((x) => x.endsWith('.bin')).map((x) => x.slice(0, -4)).sort(), LISTA_FONDOS.map((f) => f.id).sort()); for (const l of ['lamina.webp', 'poses.webp']) assert.ok(existsSync(D + l), l); });
test('ningún fondo pasa de 1,5 MB y se leen completos', () => {
  for (const { id } of LISTA_FONDOS) { assert.ok(statSync(`${D}${id}.bin`).size < 1.5e6, id); const f = leer(id), n = f.pos.length / 4; assert.ok(n > 500 && f.tri.length % 3 === 0, id); for (const i of f.tri) if (i >= n) assert.fail(`${id}: triángulo fuera de rango`); }
});
test('el lugar del personaje queda libre en los 35', () => {
  for (const { id } of LISTA_FONDOS) { const f = leer(id); let peor = 9; for (let i = 0; i < f.pos.length; i += 4) { const p = [0, 1, 2].map((k) => f.min[k] + (f.pos[i + k] / 65535) * f.lado[k]); if (p[1] > 0.06 && p[1] < 2.3) peor = Math.min(peor, Math.hypot(p[0], p[2])); } assert.ok(peor > 0.9, `${id}: algo a ${peor.toFixed(2)} m`); }
});
test('un archivo cortado se rechaza', () => { const b = readFileSync(`${D}playa.bin`); assert.throws(() => leerFondo(b.buffer.slice(b.byteOffset, b.byteOffset + 5000) as ArrayBuffer), /incompleto/); assert.throws(() => leerFondo(new ArrayBuffer(64)), /No es un fondo/); });
test('el estado acepta estudio, color y lugar, y descarta lo demás', () => {
  for (const x of ['', '#ffd6e4', 'disco']) { assert.ok(esFondo(x)); assert.equal(validar({ ...INICIAL, fondo: x }).fondo, x); }
  for (const x of ['marte', '#fff', 3, null, 'url(x)']) { assert.ok(!esFondo(x)); let q; try { q = validar({ ...INICIAL, fondo: x }); } catch { continue; } assert.equal(q.fondo, INICIAL.fondo); }
});
