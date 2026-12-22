import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NB } from '../src/cuerpo/cuerpo.ts';
import { Esqueleto } from '../src/pose/esqueleto.ts';
import { aplicar, CuerpoPosado, dePrenda, despegar } from '../src/pose/piel.ts';
import { LISTA_POSES, QUIETA } from '../src/pose/poses.ts';
import { Capas, EN_SU_LUGAR } from '../src/prendas/prenda.ts';
import { PRENDAS } from '../src/prendas/vestir.ts';
import { recuperar, validar, INICIAL } from '../src/nucleo/estado.ts';
import { cuerpo, CUERPOS, indice, prenda } from './comun.ts';

const c = cuerpo(), e = new Esqueleto(indice.cuerpo.huesos), M = new Float32Array(e.n * 12);
test('hay 20 poses, con id único y nombre', () => { assert.equal(LISTA_POSES.length, 20); assert.equal(new Set(LISTA_POSES.map((p) => p.id)).size, 20); for (const p of LISTA_POSES) assert.ok(p.nombre); assert.equal(LISTA_POSES[0].id, QUIETA); });
test('cada punto de la piel tiene huesos que suman uno', () => { for (let v = 0; v < 19158; v++) { let s = 0; for (let k = 0; k < 4; k++) { s += c.huesoW[v * 4 + k]; assert.ok(c.huesoI[v * 4 + k] < e.n); } assert.ok(Math.abs(s - 255) <= 2, `${v}: ${s}`); } });
test('en la postura quieta nada se mueve', () => { c.calcular({}); e.medir(c); e.matrices(e.quieta(), M); const s = [0, 0, 0]; for (let v = 0; v < NB; v += 7) { aplicar(M, c.huesoI, c.huesoW, v, c.pos, v, s, 1); for (let k = 0; k < 3; k++) assert.ok(Math.abs(s[k] - c.pos[v * 3 + k]) < 3e-4 * 10); } });
for (const [n, f] of Object.entries(CUERPOS)) test(`cuerpo ${n}: en las 20 poses los pies llegan al piso y ningún hueso se estira`, () => {
  c.calcular(f); e.medir(c); const s = [0, 0, 0];
  for (const p of LISTA_POSES) {
    const q = e.resolver(p); e.matrices(q, M); assert.ok(M.every(Number.isFinite), p.id); let y = [9, 9];
    for (let v = 0; v < NB; v++) if (c.base[v * 3 + 1] < 0.12) { aplicar(M, c.huesoI, c.huesoW, v, c.pos, v, s, 1); const l = c.base[v * 3] > 0 ? 0 : 1; y[l] = Math.min(y[l], s[1]); }
    y = y.map((x, l) => x - ((l ? p.piernas?.d : p.piernas?.i)?.alto ? 9 : 0)); for (const x of y) assert.ok(x < 0.02, `${p.id}: un pie queda a ${(x * 100).toFixed(1)} cm del piso`);
    // Los huesos no cambian de largo
    for (const [a, b] of [['brazo1', 'ante1'], ['ante1', 'mano'], ['muslo1', 'pierna1'], ['pierna1', 'pie']]) for (const l of ['l', 'r']) { const P = [a, b].map((k) => { const i = e.id.get(`${k}.${l}`)!, j = e.j[i]; return [0, 1, 2].map((m) => M[i * 12 + m * 4] * j[0] + M[i * 12 + m * 4 + 1] * j[1] + M[i * 12 + m * 4 + 2] * j[2] + M[i * 12 + m * 4 + 3]); }), J = [a, b].map((k) => e.j[e.id.get(`${k}.${l}`)!]), L = (x: number[][]) => Math.hypot(x[0][0] - x[1][0], x[0][1] - x[1][1], x[0][2] - x[1][2]); assert.ok(Math.abs(L(P) - L(J as number[][])) < 5e-3, `${p.id} ${a}.${l}`); }
  }
});
for (const id of ['remera', 'jean', 'pollera', 'vestido', 'tapado', 'camisa', 'recto', 'musculosa']) test(`${id}: el cuerpo no atraviesa la prenda en ninguna pose`, () => {
  const f = PRENDAS.get(id)!, z = prenda(id, c); let peor = 0, cual = '';
  for (const n of ['base', 'grande']) {
    c.calcular(CUERPOS[n]); e.medir(c); z.ajustar(c, f.tela.asentar, f.corte, { calce: 0, arremangue: 0, cuerpoTela: 0.5 }); const k = new Capas(); k.limpiar(); z.colocar(c, k, { id, ...EN_SU_LUGAR, color: '' }, f.tela); z.vista.set(z.pos);
    const a = dePrenda(z, c, e, false, f.corte!.dobla !== 'piernas'), q = new CuerpoPosado(c, M), s = [0, 0, 0];
    for (const p of LISTA_POSES) {
      e.matrices(e.resolver(p), M); q.armar(); const d = despegar(z.vista, z.cantidad, a, M, c, q, { cerca: z.cerca, prenda: z, minimo: 0.003 }), x = z.vista.map((v, i) => v + d[i]); let m = 0;
      for (let i = 0; i < z.cantidad; i++) { aplicar(M, a.i, a.w, i, x, i, s, 1); const b = q.cerca(s[0], s[1], s[2], z.cerca[i] >= 0 && c.pesos[z.cerca[i] * 6] + c.pesos[z.cerca[i] * 6 + 1] + c.pesos[z.cerca[i] * 6 + 2] + c.pesos[z.cerca[i] * 6 + 3] > 128); if (b < 0) continue; const h = [0, 1, 2].reduce((t, k) => t + (s[k] - q.pos[b * 3 + k]) * q.normal[b * 3 + k], 0); if (h < -0.004) m++; }
      if (m / z.cantidad > peor) { peor = m / z.cantidad; cual = `${n}/${p.id}`; }
    }
  }
  console.log(`   ${id}: a lo sumo ${(peor * 100).toFixed(2)} % de puntos a más de 4 mm adentro (${cual})`); assert.ok(peor < 0.02, `${cual}: ${(peor * 100).toFixed(1)} %`);
});
test('un personaje guardado antes de esta fase abre igual, de pie', () => { const v = JSON.parse(JSON.stringify(INICIAL)); delete v.pose; delete v.aire; const p = validar(v)!; assert.equal(p.pose, QUIETA); assert.equal(p.aire, true); assert.equal(validar({ ...v, pose: 'no-existe' })!.pose, QUIETA); assert.equal(recuperar({ getItem: () => JSON.stringify({ ...v, pose: 'disco', aire: false }) })!.pose, 'disco'); });
