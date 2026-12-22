import assert from 'node:assert/strict'; import { test } from 'node:test';
import { cuerpo, CUERPOS, prenda } from './comun.ts'; import { Capas, EN_SU_LUGAR } from '../src/prendas/prenda.ts'; import { arreglo, PRENDAS, telaDe, TELAS } from '../src/prendas/vestir.ts';
/** Una prenda de cada molde del taller, con los tres calces, en dos de los seis cuerpos (en los seis con TODAS=1). Se reparte en tres archivos que corren a la vez. */
export function talles(parte: number): void {
  const c = cuerpo(), vistos = new Set<string>(), L = [...PRENDAS.values()].filter((f) => f.hechura && f.corte && !vistos.has(f.patron!) && vistos.add(f.patron!)).map((f, i) => ({ f, i })).filter(({ i }) => i % 3 === parte), fallas: string[] = [];
  test(`talles ${parte + 1}/3: cada molde calza sin romperse, sin estirarse y sin atravesar la piel`, () => {
    const P = new Map(L.map(({ f }) => [f.id, prenda(f.id, c)]));
    for (const [n, [nombre, m]] of Object.entries(CUERPOS).entries()) { c.calcular(m); for (const { f, i } of L) {
      if (!process.env.TODAS && n % 3 !== Math.floor(i / 3) % 3) continue; const p = P.get(f.id)!, x = { id: f.id, ...EN_SU_LUGAR, color: '#ffffff' }, t = telaDe(x), quien = `${f.id} en ${nombre}`;
      const poner = (calce: number) => { const k = new Capas(); p.ajustar(c, f.tela.asentar, f.corte, { calce, arremangue: 0, cuerpoTela: TELAS.get(arreglo(x).tela)!.cuerpo }); p.colocar(c, k, x, t); }, T = p.triForma, N = p.neutra, L2 = (X: Float32Array, a: number, b: number) => Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]);
      poner(0); const normal = p.pos.slice(), r = [-1, 0, 1].map((calce) => {
        poner(calce); let pico = 0; for (let q = 0; q < T.length; q += 3) for (let k = 0; k < 3; k++) { const a = T[q + k], b = T[q + ((k + 1) % 3)], l = L2(p.pos, a, b); if (!Number.isFinite(l)) { fallas.push(`${quien}: número roto`); return 0; } pico = Math.max(pico, l - Math.max(L2(N, a, b) * 3.5, L2(normal, a, b) * 1.6)); }
        if (pico > 0.06) fallas.push(`${quien}, calce ${calce}: estirada ${(pico * 1000).toFixed(0)} mm`); let s = 0, mete = 0, peor = 0; for (let q = 0; q < p.cantidad; q++) { s += Math.min(0.2, p.distancia[q]); const j = q * 3, b = p.cerca[q]; if (b < 0) continue; let h = 0; for (let k = 0; k < 3; k++) h += (p.pos[j + k] - c.pos[b * 3 + k]) * c.normal[b * 3 + k]; if (h < -0.002) { mete++; peor = Math.min(peor, h); } }
        if (mete > p.cantidad * 0.01) fallas.push(`${quien}, calce ${calce}: ${((mete / p.cantidad) * 100).toFixed(1)} % adentro de la piel, hasta ${(peor * 1000).toFixed(0)} mm`); return s / p.cantidad; });
      if (!(r[0] < r[1] + 2e-4 && r[1] < r[2] + 1e-4)) fallas.push(`${quien}: calces desordenados ${r.map((v) => (v * 1000).toFixed(1))}`);
    } }
    assert.deepEqual(fallas, []);
  });
}
