/** Pelo: lo común a las pruebas, que van en varios archivos para correr a la vez. */
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { test } from 'node:test';
import { Grilla } from '../src/cuerpo/grilla.ts'; import { validarPeinado } from '../src/pelo/peinado.ts'; import { obstaculoDe, Pelo, type Obstaculo } from '../src/pelo/pelo.ts';
import { Capas, EN_SU_LUGAR } from '../src/prendas/prenda.ts'; import { catalogo, cuerpo, CUERPOS, prenda } from './comun.ts';
export const c = cuerpo(), pelo = new Pelo(c), estilos = JSON.parse(readFileSync(new URL('../contenido/pelos.json', import.meta.url), 'utf8')) as { id: string; nombre: string; tipo: string; peinado: unknown }[], de = (id: string) => validarPeinado(estilos.find((e) => e.id === id)!.peinado)!;
export function vestir(ids: string[]): [Capas, Obstaculo | null] {
  const k = new Capas(), l = ids.map((id) => { const f = catalogo.find((x) => x.id === id)!, p = prenda(id, c); p.ajustar(c, f.tela.asentar); p.colocar(c, k, { id, ...EN_SU_LUGAR, color: '#ffffff' }, f.tela); k.sumar(p, c, f.tela); return p; }); return [k, obstaculoDe(l, c, new Grilla())];
}
/** Porcentaje de puntos del pelo metidos más de 1,5 mm en la piel o en la ropa. El primer centímetro nace del cráneo y no cuenta. */
export function metidos(o: Obstaculo | null): { piel: number; ropa: number; piso: number } {
  let piel = 0, ropa = 0, piso = 0; const X = pelo.pos, hondo = (P: Float32Array, N: Float32Array, a: number, i: number) => (X[i] - P[a]) * N[a] + (X[i + 1] - P[a + 1]) * N[a + 1] + (X[i + 2] - P[a + 2]) * N[a + 2];
  for (let v = 0; v < pelo.vertices; v++) {
    const i = v * 3, [x, y, z] = [X[i], X[i + 1], X[i + 2]]; assert.ok(Number.isFinite(x + y + z + pelo.normal[i] + pelo.normal[i + 1] + pelo.normal[i + 2])); if (y < -0.002) piso++; if (pelo.dist(v) < 0.012) continue;
    const b = c.grilla.cercano(x, y, z, 0.05) * 3; if (b >= 0 && hondo(c.pos, c.normal, b, i) < -0.0015) piel++;
    if (o && y < pelo.marco.oy - 0.1) { const a = o.grilla.cercano(x, y, z, 0.03) * 3; if (a >= 0) { const h = hondo(o.pos, o.normal, a, i); if (h < -0.0015 && (x - o.pos[a]) ** 2 + (y - o.pos[a + 1]) ** 2 + (z - o.pos[a + 2]) ** 2 - h * h < 2e-4) ropa++; } }
  }
  const n = Math.max(1, pelo.vertices) / 100; return { piel: piel / n, ropa: ropa / n, piso };
}
export const enCuerpos = (cuales: string[]) => { for (const nombre of cuales) test(`ningún estilo atraviesa cabeza, hombros, ropa ni piso: ${nombre}`, () => {
  c.calcular(CUERPOS[nombre as keyof typeof CUERPOS]); let pp = 0, pr = 0;
  for (const ropa of [['jean', 'remera'], ['vestido']]) { const [k, o] = vestir(ropa); for (const e of estilos) { pelo.generar(c, k, validarPeinado(e.peinado)!, o); const q = metidos(o); pp = Math.max(pp, q.piel); pr = Math.max(pr, q.ropa); assert.ok(q.piel < 0.5 && q.ropa < 0.3 && !q.piso, `${e.id} con ${ropa}: ${JSON.stringify(q)}`); } }
  console.log(`   peor estilo: ${pp.toFixed(2)} % en la piel, ${pr.toFixed(2)} % en la ropa`);
}); };
