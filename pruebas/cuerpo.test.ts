import assert from 'node:assert/strict'; import { test } from 'node:test';
import { NB } from '../src/cuerpo/cuerpo.ts'; import { alAzar, base, parteDe, cambiar, CONTROLES, DIRECTAS, FORMAS_BUSTO, minimo, POR_ID, reemplazar, semilla, valor, ZONAS } from '../src/cuerpo/controles.ts'; import cuerpos from '../contenido/cuerpos.json' with { type: 'json' };
import { alto, cuerpo, indice } from './comun.ts';
const c = cuerpo();
test('la malla base conserva su numeración y los controles coinciden con el JSON', () => { assert.equal(c.base.length / 3, 19158); assert.deepEqual(c.controles, CONTROLES.filter((k) => !k.pinta).map((k) => k.id)); assert.ok(CONTROLES.filter((k) => parteDe(k) === 'cuerpo').length >= 50); });
test('cada control mueve el cuerpo en los dos sentidos y sin valores inválidos', () => {
  c.calcular({}); const b = c.pos.slice(0, NB * 3);
  for (const { id: k, menos, pinta } of CONTROLES) if (!pinta) for (const s of menos ? [-1, 1] : [1]) { c.calcular({ [k]: s }); let m = 0; for (let i = 0; i < b.length; i++) { assert.ok(Number.isFinite(c.pos[i]), k); m = Math.max(m, Math.abs(c.pos[i] - b[i])); } assert.ok(m > 0.0008, `${k} ${s}: ${m}`); }
});
test('siempre adultos: ninguna combinación extrema baja de 1,45 m ni agranda la cabeza a proporción infantil', () => {
  let menor = 99, cabezas = 99;
  for (let n = 0; n < 60; n++) {
    // Extremos deterministas: cada control en -1 o 1; los dos primeros casos son los más bajos
    const m: Record<string, number> = {}; c.controles.forEach((k, i) => { m[k] = n < 2 ? -1 : (Math.imul(n * 7919 + i * 104729, 2654435761) >>> 31) ? 1 : -1; if (m[k] < 0) m[k] = minimo(POR_ID.get(k)!); }); if (n === 1 || n > 40) { m.cabeza = 1; m.altura = -1; } if (n === 1) m.peso = 1;
    c.calcular(m); const h = alto(c, NB); let b = -1e9; for (let i = 0; i < NB; i++) if (c.cabeza[i]) b = Math.max(b, c.pos[i * 3 + 1]);
    const a = c.pos[747 * 3 + 1]; // 747: punta del mentón
    menor = Math.min(menor, h); cabezas = Math.min(cabezas, h / (b - a));
  }
  console.log(`   más baja: ${menor.toFixed(3)} m; menor relación altura/cabeza: ${cabezas.toFixed(2)}`);
  assert.ok(menor >= 1.45, String(menor)); assert.ok(cabezas >= 5.8, String(cabezas));
});
test('no se exportan deformaciones de edad infantil ni genitales', () => { const s = JSON.stringify(indice).toLowerCase(); for (const p of ['child', 'baby', 'genital']) assert.ok(!s.includes(p), p); });

/** Una malla está rota si tiene valores inválidos, piel doblada sobre sí misma, triángulos estirados sin medida o la mano dentro de la cadera. */
function rota(): string {
  for (let i = 0; i < NB * 3; i++) if (!Number.isFinite(c.pos[i]) || !Number.isFinite(c.normal[i])) return 'valor inválido';
  const d = c.doblados().length / 2; if (d) return `${d} pliegues`;
  const A = c.aristas; for (let i = 0; i < A.length; i += 2) { const a = A[i] * 3, b = A[i + 1] * 3; if (a >= NB * 3 || b >= NB * 3) continue; const l = Math.hypot(c.pos[a] - c.pos[b], c.pos[a + 1] - c.pos[b + 1], c.pos[a + 2] - c.pos[b + 2]), o = Math.hypot(c.base[a] - c.base[b], c.base[a + 1] - c.base[b + 1], c.base[a + 2] - c.base[b + 2]); if (l > o * 4 && l > 0.03) return `arista ${A[i]}-${A[i + 1]} estirada ${(l / o).toFixed(1)} veces`; }
  // Mano contra tronco: cada punto de la mano mira al punto de tronco más cercano y no puede quedar detrás de su piel
  let peor = 0; for (let i = 0; i < NB; i += 7) { if (c.pesos[i * 6 + 2] + c.pesos[i * 6 + 3] < 240) continue; let m = -1, md = 0.0036; for (let j = 0; j < NB; j += 1) { if (c.pesos[j * 6] + c.pesos[j * 6 + 1] + c.pesos[j * 6 + 2] + c.pesos[j * 6 + 3] || c.cabeza[j]) continue; const x = c.pos[j * 3] - c.pos[i * 3], y = c.pos[j * 3 + 1] - c.pos[i * 3 + 1], z = c.pos[j * 3 + 2] - c.pos[i * 3 + 2], q = x * x + y * y + z * z; if (q < md) { md = q; m = j; } } if (m < 0) continue; let h = 0; for (let k = 0; k < 3; k++) h += (c.pos[i * 3 + k] - c.pos[m * 3 + k]) * c.normal[m * 3 + k]; peor = Math.min(peor, h); }
  return peor < -0.004 ? `mano ${(-peor * 1000).toFixed(0)} mm dentro del tronco` : '';
}
for (let tanda = 0; tanda < 4; tanda++) test(`200 cuerpos al azar sin mallas rotas, tanda ${tanda + 1}`, () => { for (let s = tanda * 50 + 1; s <= tanda * 50 + 50; s++) { const f = alAzar(semilla(s)); c.calcular(f); assert.equal(rota(), '', `semilla ${s}: ${JSON.stringify(f)}`); assert.ok(c.alto >= 1.45); } });
test('los 30 cuerpos predefinidos son válidos, distintos y sin mallas rotas', () => { assert.equal(cuerpos.length, 30); assert.equal(new Set(cuerpos.map((k) => JSON.stringify(k.valores))).size, 30); for (const k of cuerpos) { for (const [id, v] of Object.entries(k.valores)) assert.ok(POR_ID.has(id) && (v as number) >= minimo(POR_ID.get(id)!) && (v as number) <= 1, `${k.nombre}: ${id}`); c.calcular(k.valores as Record<string, number>); assert.equal(rota(), '', k.nombre); } });
test('contenido coherente: zonas, moldeado directo y formas de busto', () => { const Z = new Set(ZONAS.map((z) => z.id)); for (const k of CONTROLES) assert.ok(Z.has(k.zona) && k.mas, k.id); for (const d of [...DIRECTAS.cuerpo, ...DIRECTAS.cara]) for (const k of [d.x, d.y, d.perfil]) assert.ok(!k || POR_ID.has(k.replace('-', '')), `${d.id}: ${k}`); for (const f of FORMAS_BUSTO) for (const k of Object.keys(f.valores)) assert.equal(POR_ID.get(base(k))?.zona, 'busto', k); assert.ok(new Set(c.zona).size >= DIRECTAS.cuerpo.length); assert.ok(new Set(c.zonaCara).size >= DIRECTAS.cara.length); });
test('izquierda y derecha se editan por separado', () => {
  let f = cambiar({}, 'busto', 0.5); f = cambiar(f, 'busto', 1, 'i'); assert.deepEqual([valor(f, 'busto', 'i'), valor(f, 'busto', 'd')], [1, 0.5]); assert.deepEqual(cambiar(f, 'busto', 0.2), { busto: 0.2 });
  c.calcular({}); const b = c.pos.slice(); c.calcular({ 'brazo.i': 1 }); let i = 0, d = 0; for (let v = 0; v < NB; v++) { const m = Math.abs(c.pos[v * 3 + 2] - b[v * 3 + 2]); if (c.base[v * 3] > 0.05) i = Math.max(i, m); if (c.base[v * 3] < -0.05) d = Math.max(d, m); } assert.ok(i > 0.003 && d < 1e-6, `${i} ${d}`);
  const s = c.reposo; c.calcular({ busto: 0.7 }); const t = s.slice(); c.calcular({ 'busto.i': 0.7, 'busto.d': 0.7 }); for (let k = 0; k < NB * 3; k++) assert.ok(Math.abs(s[k] - t[k]) < 1e-5);
});
test('los candados conservan lo elegido y la zona al azar no toca el resto', () => { const f = { altura: 0.5, 'busto.i': 0.3, 'busto.d': -0.2, cadera: 1 }; const n = reemplazar(f, alAzar(semilla(5)), ['altura', 'busto']); assert.deepEqual([n.altura, n['busto.i'], n['busto.d'], n.busto], [0.5, 0.3, -0.2, undefined]); const z = reemplazar(f, alAzar(semilla(5)), [], 'cadera'); assert.equal(z.altura, 0.5); assert.equal(z.peso, undefined); });
test('el borrador incremental llega a la misma forma que el cálculo completo', () => { c.calcular({}); for (let i = 1; i <= 20; i++) c.calcular({ cadera: i / 20, 'busto.d': 1 - i / 20, altura: -i / 40 }, {}, true); const a = c.reposo.slice(); c.calcular({ cadera: 1, altura: -0.5 }); for (let k = 0; k < a.length; k++) assert.ok(Math.abs(a[k] - c.reposo[k]) < 2e-5); });
