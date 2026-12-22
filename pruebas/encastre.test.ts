import { test } from 'node:test'; import assert from 'node:assert/strict'; 
import { alcance, atraer, falta, separada } from '../src/escena/guia.ts';
import { Capas, EN_SU_LUGAR, type Puesta } from '../src/prendas/prenda.ts'; import { arreglo, PRENDAS, telaDe, TELAS } from '../src/prendas/vestir.ts'; import { CUERPOS, cuerpo, prenda } from './comun.ts';
const q = (dx: number, dy = 0, dz = 0) => ({ id: 'remera', ...EN_SU_LUGAR, dx, dy, dz, color: '#000000' });
test('el imán atrapa cerca, no lejos, y su alcance tiene mínimo y máximo', () => {
  assert.equal(separada(atraer(q(0.05), 0.0024)), 0); assert.deepEqual(atraer(q(0.1), 0.0024), q(0.1));
  assert.equal(alcance(0.00001), 0.012); assert.equal(alcance(1), 0.08); assert.ok(alcance(0.001) < alcance(0.002));
  assert.equal(separada(atraer(q(0, 0, 0.06), 0.0024)), 0, 'también cuenta la profundidad'); assert.equal(atraer(q(0.03, 0.03, 0.06), 0.0024).dz, 0.06);
});
test('el imán no cambia el giro, el tamaño ni el color', () => { const a = { ...q(0.01), escala: 1.2, giro: [0, 0, 0.1, 0.99] as [number, number, number, number] }; assert.deepEqual(atraer(a, 0.0024), { ...a, dx: 0 }); });
test('la guía dice cuántos píxeles faltan, sin ceros negativos', () => { const g = { id: 'x', llevando: true, fuera: false, enLugar: false }; assert.deepEqual(falta({ ...g, x: 100, y: 50, ix: 88, iy: 50.3 }), { x: -12, y: 0 }); assert.ok(Object.is(falta({ ...g, x: 0.2, y: 0, ix: 0, iy: 0 }).x, 0)); });

const c = cuerpo(), P = new Map(['remera', 'jean', 'vestido'].map((id) => [id, prenda(id, c)]));
const poner = (cu: Record<string, number>, id: string, x: Partial<Puesta>) => { c.calcular(cu); const p = P.get(id)!, f = PRENDAS.get(id)!, q = { id, ...EN_SU_LUGAR, color: '', ...x }, t = telaDe(q); p.ajustar(c, t.asentar, f.corte, { calce: 0, arremangue: 0, cuerpoTela: TELAS.get(arreglo(q).tela)!.cuerpo }); p.colocar(c, new Capas(), q, t); return p; };
test('corrida, el frente queda delante de la piel y la espalda detrás: no se abren agujeros', () => {
  for (const [n, cu] of [['base', CUERPOS.base], ['grande', CUERPOS.grande]] as const) for (const id of ['remera', 'jean', 'vestido']) for (const x of [{ dx: 0.1 }, { dx: -0.2 }, { dz: 0.06 }, { dz: -0.06 }, { dx: 0.12, dy: -0.06 }]) {
    const p = poner(cu, id, x); let malos = 0, total = 0;
    for (let i = 0; i < p.cantidad; i++) { const j = i * 3; if (Math.abs(p.normal[j + 2]) < 0.8) continue; total++; const b = c.grilla.cercano(p.pos[j], p.pos[j + 1], p.pos[j + 2], 0.2); if (b < 0) continue; let h = 0; for (let e = 0; e < 3; e++) h += (p.pos[j + e] - c.pos[b * 3 + e]) * c.normal[b * 3 + e]; if (h < -0.012) malos++; }
    assert.ok(malos / total < (id === 'jean' ? 0.05 : 0.02), `${n} ${id} ${JSON.stringify(x)}: ${malos} de ${total} metidos en el cuerpo`);
  }
});
test('correrla un milímetro no la cambia de forma de golpe', () => { const a = poner(CUERPOS.bustoGrande, 'vestido', { dx: 0.0005 }).pos.slice(), b = poner(CUERPOS.bustoGrande, 'vestido', { dx: 0.0015 }).pos; const d = Array.from({ length: a.length / 3 }, (_, i) => Math.hypot(a[i * 3] + 0.001 - b[i * 3], a[i * 3 + 1] - b[i * 3 + 1], a[i * 3 + 2] - b[i * 3 + 2])).sort((x, y) => x - y); assert.ok(d[Math.floor(d.length * 0.99)] < 0.003, `${d[Math.floor(d.length * 0.99)]}`); });
