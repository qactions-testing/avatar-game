import assert from 'node:assert/strict'; import { test } from 'node:test';
import { NB } from '../src/cuerpo/cuerpo.ts'; import { alto, cuerpo, indice } from './comun.ts';
const c = cuerpo();
test('la malla base conserva su numeración y hay 15 controles', () => { assert.equal(c.base.length / 3, 19158); assert.equal(c.controles.length, 15); });
test('cada control mueve el cuerpo en los dos sentidos y sin valores inválidos', () => {
  c.calcular({}); const b = c.pos.slice(0, NB * 3);
  for (const k of c.controles) for (const s of [-1, 1]) { c.calcular({ [k]: s }); let m = 0; for (let i = 0; i < b.length; i++) { assert.ok(Number.isFinite(c.pos[i]), k); m = Math.max(m, Math.abs(c.pos[i] - b[i])); } assert.ok(m > 0.004, `${k} ${s}: ${m}`); }
});
test('siempre adultos: ninguna combinación extrema baja de 1,45 m ni agranda la cabeza a proporción infantil', () => {
  let menor = 99, cabezas = 99;
  for (let n = 0; n < 60; n++) {
    // Extremos deterministas: cada control en -1 o 1; los dos primeros casos son los más bajos
    const m: Record<string, number> = {}; c.controles.forEach((k, i) => { m[k] = n < 2 ? -1 : (Math.imul(n * 7919 + i * 104729, 2654435761) >>> 31) ? 1 : -1; }); if (n === 1) m.peso = 1;
    c.calcular(m); const h = alto(c, NB); let b = -1e9; for (let i = 0; i < NB; i++) if (c.cabeza[i]) b = Math.max(b, c.pos[i * 3 + 1]);
    const a = c.pos[747 * 3 + 1]; // 747: punta del mentón
    menor = Math.min(menor, h); cabezas = Math.min(cabezas, h / (b - a));
  }
  console.log(`   más baja: ${menor.toFixed(3)} m; menor relación altura/cabeza: ${cabezas.toFixed(2)}`);
  assert.ok(menor >= 1.45, String(menor)); assert.ok(cabezas >= 5.8, String(cabezas));
});
test('no se exportan deformaciones de edad infantil ni genitales', () => { const s = JSON.stringify(indice).toLowerCase(); for (const p of ['child', 'baby', 'genital']) assert.ok(!s.includes(p), p); });
