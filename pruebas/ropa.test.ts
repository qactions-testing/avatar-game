import assert from 'node:assert/strict'; import { existsSync } from 'node:fs'; import { test } from 'node:test';
import moldes from '../contenido/moldes.json' with { type: 'json' }; import ropa from '../contenido/ropa.json' with { type: 'json' }; import textos from '../src/textos.json' with { type: 'json' };
import { decada, FICTICIAS } from '../src/marcas/marcas.ts'; import { armarCatalogo } from '../src/prendas/catalogo.ts'; import { FAMILIAS, familia, MUESTRAS } from '../src/prendas/colores.ts'; import { ESCOTES } from '../src/prendas/taller/receta.ts';
import { ESTAMPAS, PRENDAS, TELAS } from '../src/prendas/vestir.ts';
const TODAS = armarCatalogo(), COSIDAS = TODAS.filter((f) => f.hechura), COLOR = /^#[0-9a-f]{6}$/;
test('cantidades de la fase 15: moldes, prendas, telas y estampados', () => {
  const formas = new Set(COSIDAS.map((f) => JSON.stringify(f.hechura))); console.log(`   ${Object.keys(moldes).length} moldes, ${COSIDAS.length} prendas cosidas (${formas.size} formas distintas), ${TELAS.size} telas, ${ESTAMPAS.size} estampados`);
  assert.ok(Object.keys(moldes).length >= 80); assert.ok(formas.size >= 500, `solo ${formas.size} formas distintas`); assert.ok(TELAS.size >= 40); assert.ok(ESTAMPAS.size >= 100);
});
test('cada ficha está completa y es coherente', () => {
  assert.equal(new Set(TODAS.map((f) => f.id)).size, TODAS.length, 'ids repetidos'); const usados = new Set((ropa as { patron: string }[]).map((f) => f.patron)); for (const m of Object.keys(moldes)) assert.ok(usados.has(m), `molde sin prendas: ${m}`);
  for (const f of COSIDAS) {
    const d = f.id; assert.ok(f.nombre && f.modelo && f.etiquetas.length, d); assert.ok(f.tipo in textos.ropero.tipos, `${d}: tipo ${f.tipo}`); assert.ok(TELAS.has(f.material) && (!f.material2 || TELAS.has(f.material2)), `${d}: tela`); assert.ok(f.colores.length >= 2 && [...f.colores, f.color2].every((c) => COLOR.test(c)), `${d}: colores`);
    const m = FICTICIAS.get(f.marca!); assert.ok(m, `${d}: marca`); assert.ok(f.anio! >= Math.max(1980, m!.desde) && f.anio! <= 2026, `${d}: año ${f.anio}`); assert.ok(f.ocasiones!.length && f.ocasiones!.every((o) => o in textos.ropero.ocasiones), `${d}: ocasión`);
    const h = f.hechura!; if (h.escote) assert.ok(ESCOTES.includes(h.escote.forma), `${d}: escote`); if (h.ruedo) assert.ok(h.ruedo.y > 0 && h.ruedo.y < 1.4, `${d}: ruedo`); assert.ok(existsSync(new URL(`../public/f3/ropero_${d}.webp`, import.meta.url)), `${d}: falta la miniatura`);
  }
});
test('hay ropa de cada década y para cada ocasión', () => {
  for (const x of [1980, 1990, 2000, 2010, 2020]) assert.ok(COSIDAS.filter((f) => decada(f.anio) === x).length >= 50, `${x}`); assert.ok(COSIDAS.filter((f) => f.anio >= 2024).length >= 60, '2024 a 2026'); for (const p of ['traje_pantalon', 'conjunto_deportivo']) assert.ok(COSIDAS.filter((f) => f.patron === p).length >= 12, p);
  for (const o of Object.keys(textos.ropero.ocasiones)) assert.ok(COSIDAS.filter((f) => f.ocasiones!.includes(o)).length >= 10, o);
});
test('la búsqueda por color reparte bien', () => {
  for (const k of FAMILIAS) { assert.equal(familia(MUESTRAS[k]), k, `muestra ${k}: ${familia(MUESTRAS[k])}`); assert.ok(COSIDAS.some((f) => f.colores.some((c) => familia(c) === k)), k); assert.ok(k in textos.ropero.colores); } assert.ok(PRENDAS.size === TODAS.length);
});
