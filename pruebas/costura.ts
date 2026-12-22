import assert from 'node:assert/strict'; import { test } from 'node:test';
import { cuerpo } from './comun.ts'; import { armarCatalogo } from '../src/prendas/catalogo.ts'; import { Horma } from '../src/prendas/taller/horma.ts'; import { armar, vincular } from '../src/prendas/taller/taller.ts';
/** Cose una de cada molde y una de cada cinco del resto, en tres archivos que corren a la vez. Con TODAS=1, el catálogo entero. */
export function coserParte(k: number): void {
  test(`costura ${k + 1}/3: sin agujeros, sin tela estirada y con un tamaño razonable`, () => {
    const h = new Horma(cuerpo()), vistos = new Set<string>(), l = armarCatalogo().filter((f) => f.hechura).filter((f, i) => { const nuevo = !vistos.has(f.patron!); vistos.add(f.patron!); return nuevo || i % 5 === 0 || !!process.env.TODAS; }).filter((_, i) => i % 3 === k); let peor = 0;
    for (const f of l) { const t0 = performance.now(), t = armar(f.hechura!, h), v = vincular(t, f.hechura!, h); peor = Math.max(peor, performance.now() - t0); let largas = 0;
      for (const x of t.p) assert.ok(Number.isFinite(x), `${f.id}: punto perdido`); for (let q = 0; q < t.tri.length; q += 3) { const p = [0, 1, 2].map((j) => t.en(t.tri[q + j])); if ([0, 1, 2].some((j) => Math.hypot(...p[j].map((x, m) => x - p[(j + 1) % 3][m])) > 0.13)) largas++; }
      assert.ok(largas <= 6, `${f.id}: ${largas} triángulos estirados`); assert.ok(t.tri.length / 3 >= 200 && t.tri.length / 3 <= 45000, `${f.id}: ${t.tri.length / 3} triángulos`); assert.ok(v.bin.byteLength > 1000); }
    console.log(`   ${l.length} prendas, la más lenta ${peor.toFixed(0)} ms`);
  });
}
