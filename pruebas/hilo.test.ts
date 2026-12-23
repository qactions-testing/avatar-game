import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Capas } from '../src/prendas/prenda.ts';
import { preparar, revivir } from '../src/prendas/preparar.ts';
import { arreglo, PRENDAS, telaDe } from '../src/prendas/vestir.ts';
import { cuerpo } from './comun.ts';

const c = cuerpo(); c.calcular({});
/** Lo que hace el navegador al pasar una prenda de un hilo a otro. */
for (const id of ['remera_suelta_potrero', 'evase_tres_vientos', 'blazer_reunion_larga']) test(`preparada en otro hilo, ${id} queda igual`, async () => {
  const f = PRENDAS.get(id)!, q = { id, dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1] as [number, number, number, number], escala: 1, color: '#888888' }, t = telaDe(q), a = arreglo(q);
  const hecha = await preparar({ hechura: f.hechura, corte: !!f.corte }, c), pasada = revivir(structuredClone(hecha));
  for (const p of [hecha.prenda, pasada.prenda]) { p.ajustar(c, f.tela.asentar, f.corte, { calce: a.calce, arremangue: a.arremangue, cuerpoTela: 0.5 }); p.colocar(c, new Capas(), q, t); }
  assert.deepEqual(pasada.prenda.pos, hecha.prenda.pos); assert.deepEqual(pasada.prenda.normal, hecha.prenda.normal); assert.deepEqual(pasada.marca, hecha.marca); assert.ok(hecha.prenda.pos.every(Number.isFinite));
});
