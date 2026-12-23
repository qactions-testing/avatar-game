import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Capas, EN_SU_LUGAR } from '../src/prendas/prenda.ts'; import { meter } from '../src/prendas/meter.ts'; import { arreglo, bajoOtras, PRENDAS, telaDe, TELAS } from '../src/prendas/vestir.ts';
import { cuerpo, CUERPOS, prenda } from './comun.ts';

test('una mini debajo de algo largo no pierde el frente, tampoco con panza', () => {
  const c = cuerpo(), arriba = 'sweater_biblioteca', fallas: string[] = [];
  for (const mini of ['mini_pompa', 'mini_burbuja', 'mini_hebilla']) {
    const l = [mini, arriba].map((id) => ({ id, ...EN_SU_LUGAR, color: '#ffffff' })), P = l.map((q) => prenda(q.id, c));
    for (const [nombre, m] of Object.entries(CUERPOS)) {
      c.calcular(m); const capas = new Capas();
      l.forEach((q, i) => { const f = PRENDAS.get(q.id)!; P[i].ajustar(c, f.tela.asentar, f.corte, { calce: Math.min(0, bajoOtras(l as never, i).tope), arremangue: 0, cuerpoTela: TELAS.get(arreglo(q as never).tela)!.cuerpo }); P[i].colocar(c, capas, q as never, telaDe(q as never)); capas.sumar(P[i], c, telaDe(q as never)); });
      Capas.aplastar(P.map((p, i) => ({ p, t: telaDe(l[i] as never) })), c, capas.hundido); meter(P[0], P[1], c);
      const [p, a] = P; let ruedo = 9; for (let i = 0; i < a.cantidad; i++) if (Math.abs(a.vista[i * 3]) < 0.08 && a.vista[i * 3 + 2] > 0) ruedo = Math.min(ruedo, a.vista[i * 3 + 1]);
      // Frente de los muslos a cada altura: la tela tirante va por delante, nunca entre las piernas
      const medir = (y: number) => { let z = -9; for (let v = 0; v < c.pos.length; v += 3) if (Math.abs(c.pos[v]) < 0.14 && Math.abs(c.pos[v + 1] - y) < 0.012) z = Math.max(z, c.pos[v + 2]); return z; }, F = new Map<number, number>(), muslo = (y: number) => { const k = Math.round(y * 100); if (!F.has(k)) F.set(k, medir(k / 100)); return F.get(k)!; };
      let peor = 0, n = 0; for (let i = 0; i < p.cantidad; i++) { const j = i * 3; if (Math.abs(p.pos[j]) > 0.08 || p.pos[j + 2] < 0.05 || p.pos[j + 1] > ruedo - 0.02) continue; /* el forro ya va atrás */ if (p.pos[j + 2] < muslo(p.pos[j + 1])) continue; n++; peor = Math.max(peor, muslo(p.vista[j + 1]) - p.vista[j + 2]); }
      if (process.env.VER) console.log(mini, nombre, n, (peor * 1000).toFixed(0)); if (n > 5 && peor > 0.03) fallas.push(`${mini} en ${nombre}: el frente quedó ${(peor * 1000).toFixed(0)} mm detrás de los muslos`);
      if (nombre === 'grande') assert.ok(n > 5, `${mini}: no se midió nada`);
    }
  }
  assert.deepEqual(fallas, []);
});
