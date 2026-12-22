/** Ropa sobre cuerpos al azar: 60 en cada corrida; con TODOS=1, los 200. */
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { alAzar, semilla } from '../src/cuerpo/controles.ts'; import { Capas, EN_SU_LUGAR } from '../src/prendas/prenda.ts'; import { catalogo, cuerpo, prenda } from './comun.ts';
const c = cuerpo(), P = new Map(catalogo.map((f) => [f.id, prenda(f.id, c)])), F = new Map(catalogo.map((f) => [f.id, f]));
test('la ropa no se mete en la piel de ningún cuerpo al azar', () => {
  for (let s = 1; s <= (process.env.TODOS ? 200 : 60); s++) { c.calcular(alAzar(semilla(s))); for (const [id, p] of P) p.ajustar(c, F.get(id)!.tela.asentar);
    for (const juego of [['corpino', 'faja', 'vestido'], ['corpino', 'faja', 'zapatillas', 'jean', 'remera']]) { const k = new Capas(); for (const id of juego) { const p = P.get(id)!, t = F.get(id)!.tela; p.colocar(c, k, { id, ...EN_SU_LUGAR, color: '' }, t); k.sumar(p, c, t);
      for (let i = 0; i < p.cantidad; i++) { const j = i * 3, b = c.grilla.cercano(p.pos[j], p.pos[j + 1], p.pos[j + 2], 0.12); if (b < 0) continue; let h = 0; for (let e = 0; e < 3; e++) h += (p.pos[j + e] - c.pos[b * 3 + e]) * c.normal[b * 3 + e]; assert.ok(-h - k.hundido[b] < 0.0015, `semilla ${s}, ${id}: ${(-h * 1000).toFixed(1)} mm`); } } } }
});
