import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PAQUETES, textoLicencias } from '../herramientas/licencias.ts';
const leer = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), C = JSON.parse(leer('contenido/creditos.json')) as { que: string; autor: string; licencia: string; enlace?: string }[];

test('los créditos nombran a cada autor ajeno y solo con licencias permitidas', () => {
  for (const c of C) { assert.ok(c.que && c.autor && ['CC0', 'CC BY', 'OFL-1.1', 'Apache-2.0'].includes(c.licencia), JSON.stringify(c)); assert.ok(leer('ASSETS.md').includes(c.autor), c.autor); }
  const tatuajes = JSON.parse(leer('contenido/tatuajes.json')) as { id: string; fuente: string }[];
  for (const t of tatuajes.filter((x) => x.fuente.startsWith('openclipart:'))) for (const n of t.fuente.split(':')[1].split(',')) assert.ok(C.some((c) => c.enlace?.endsWith(`/${n}`)), `falta acreditar ${t.id}: ${n}`);
});
test('lo publicado lleva el texto de licencia de cada programa y tipografía', () => {
  const dep = Object.keys((JSON.parse(leer('package.json')) as { dependencies: Record<string, string> }).dependencies); assert.deepEqual(dep.filter((d) => !PAQUETES.includes(d)), []);
  const t = textoLicencias('.'); for (const p of PAQUETES) assert.ok(t.includes(`\n${p} `), p);
});
