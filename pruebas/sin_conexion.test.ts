import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { listar } from '../herramientas/sin_conexion.ts';

const DIST = new URL('../dist/', import.meta.url).pathname, sw = () => readFileSync(`${DIST}sw.js`, 'utf8'), lista = () => JSON.parse(/const LISTA = (\{.*?\}), CAJA/s.exec(sw())![1]) as Record<string, [string, number]>;
test('la lista para jugar sin conexión coincide con lo publicado', { skip: !existsSync(DIST) && 'falta npm run build' }, () => {
  const l = lista(); assert.deepEqual(l, listar(DIST.slice(0, -1))); assert.ok(l['/'] && l['/f3/indice.json'] && l['/manifest.webmanifest']); assert.ok(!Object.keys(l).some((p) => /^\/(propio|marcas)\//.test(p)), 'material de marcas en la lista');
  assert.ok(Object.values(l).reduce((s, x) => s + x[1], 0) < 60e6, 'el juego entero pasa los 60 MB');
});
test('los íconos y el manifiesto para instalar existen y miden lo que dicen', () => {
  const m = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8')) as { icons: { src: string; sizes: string }[]; display: string }; assert.equal(m.display, 'standalone');
  for (const i of m.icons) { const b = readFileSync(new URL(`../public${i.src}`, import.meta.url)); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); assert.ok(statSync(new URL(`../public${i.src}`, import.meta.url)).size < 60e3); }
});
