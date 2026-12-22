import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Capas, EN_SU_LUGAR, type Prenda, type Puesta } from '../src/prendas/prenda.ts'; import type { Cuerpo } from '../src/cuerpo/cuerpo.ts';
import { catalogo, cuerpo, CUERPOS, prenda } from './comun.ts';
const c = cuerpo(), P = new Map(catalogo.map((f) => [f.id, prenda(f.id, c)])), F = new Map(catalogo.map((f) => [f.id, f])), puesta = (id: string, q: Partial<Puesta> = {}): Puesta => ({ id, ...EN_SU_LUGAR, color: '#fff', ...q });
/**
 * Milímetros que la tela queda por dentro de la piel ya hundida, medido con vecino recalculado.
 * En el pliegue de la axila brazo y torso se tocan y no hay lugar para la tela: ahí se admiten hasta 4 puntos y 8 mm.
 */
function dentro(p: Prenda, c: Cuerpo, k: Capas): number {
  let peor = 0, pliegue = 0;
  for (let i = 0; i < p.cantidad; i++) {
    const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], b = c.grilla.cercano(x, y, z, 0.12); if (b < 0) continue;
    const j = b * 3, n = c.normal, h = -((x - c.pos[j]) * n[j] + (y - c.pos[j + 1]) * n[j + 1] + (z - c.pos[j + 2]) * n[j + 2]) - k.hundido[b];
    const brazo = c.pesos[b * 6] + c.pesos[b * 6 + 1]; if (h > 0.0015 && h < 0.008 && brazo > 60 && ++pliegue <= 4) continue;
    peor = Math.max(peor, h);
  }
  return peor * 1000;
}
for (const [nombre, m] of Object.entries(CUERPOS)) test(`talle y capas: ${nombre}`, () => {
  c.calcular(m); for (const [id, p] of P) p.ajustar(c, F.get(id)!.tela.asentar);
  for (const juego of [['zapatillas', 'jean', 'remera'], ['corpino', 'faja', 'vestido'], ['corpino', 'faja', 'zapatillas', 'jean', 'remera']]) { const k = new Capas(); for (const id of juego) { const p = P.get(id)!; p.colocar(c, k, puesta(id), F.get(id)!.tela); k.sumar(p, c, F.get(id)!.tela); const d = dentro(p, c, k); assert.ok(d < 1.5, `${id} en ${nombre}: ${d.toFixed(2)} mm adentro`); } }
});
test('cada prenda sigue el talle: la cadera ancha ensancha el jean', () => { const ancho = () => { const p = P.get('jean')!; p.ajustar(c); p.colocar(c, new Capas(), puesta('jean'), F.get('jean')!.tela); let a = 0; for (let i = 0; i < p.pos.length; i += 3) a = Math.max(a, p.pos[i]); return a; }; c.calcular({}); const a = ancho(); c.calcular(CUERPOS.caderaAncha); assert.ok(ancho() > a + 0.02); });
test('lejos del cuerpo la prenda queda exactamente donde se la suelta', () => { c.calcular({}); const p = P.get('zapatillas')!; p.ajustar(c); p.colocar(c, new Capas(), puesta('zapatillas', { dx: 2 }), F.get('zapatillas')!.tela); const a = p.pos.slice(); p.colocar(c, new Capas(), puesta('zapatillas', { dx: 2.001, dy: 0.5 }), F.get('zapatillas')!.tela); for (let i = 0; i < a.length; i += 3) { assert.ok(Math.abs(p.pos[i] - a[i] - 0.001) < 1e-5); assert.ok(Math.abs(p.pos[i + 1] - a[i + 1] - 0.5) < 1e-5); } });
test('la capa de arriba queda por fuera de la de abajo en toda la cintura', () => { c.calcular({}); for (const [id, p] of P) p.ajustar(c, F.get(id)!.tela.asentar); const k = new Capas(), j = P.get('jean')!, r = P.get('remera')!; j.colocar(c, k, puesta('jean'), F.get('jean')!.tela); k.sumar(j, c, F.get('jean')!.tela); const max = new Map<number, number>(); for (let i = 0; i < j.cantidad; i++) max.set(j.cerca[i], Math.max(max.get(j.cerca[i]) ?? 0, j.distancia[i])); r.colocar(c, k, puesta('remera'), F.get('remera')!.tela); let mal = 0, n = 0; for (let i = 0; i < r.cantidad; i++) { const q = max.get(r.cerca[i]); if (q === undefined || q > 0.018) continue; n++; if (r.distancia[i] < q) mal++; } assert.ok(n > 40); assert.equal(mal, 0); });
test('ojos, cejas y pestañas quedan en la cara con cualquier cuerpo', () => {
  for (const m of Object.values(CUERPOS)) { c.calcular(m); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < 13380; i++) if (c.cabeza[i]) { y0 = Math.min(y0, c.pos[i * 3 + 1]); y1 = Math.max(y1, c.pos[i * 3 + 1]); }
    for (const id of ['ojos', 'cejas', 'pestanas']) { const p = prenda(id, c); p.ajustar(c); p.colocar(c, new Capas(), puesta(id), { separacion: -1, grosor: 0, hundir: 0 } as never); for (let i = 0; i < p.cantidad; i++) assert.ok(p.pos[i * 3 + 1] > y0 && p.pos[i * 3 + 1] < y1 && Math.abs(p.pos[i * 3]) < 0.12, id); } }
});
