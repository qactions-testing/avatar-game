import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict'; import { existsSync } from 'node:fs'; import { test } from 'node:test'; import textos from '../src/textos.json' with { type: 'json' }; import hormas from '../contenido/hormas.json' with { type: 'json' };
import { NB } from '../src/cuerpo/cuerpo.ts'; import { decada, FICTICIAS } from '../src/marcas/marcas.ts'; import { armarCatalogo } from '../src/prendas/catalogo.ts'; import { Capas, type Prenda, type Puesta } from '../src/prendas/prenda.ts'; import { PRENDAS, TELAS, pieDe } from '../src/prendas/vestir.ts';
import { CUERPOS, cuerpo, prenda } from './comun.ts';

const c = cuerpo(), TODO = armarCatalogo().filter((f) => f.capa === 'calzado'), Z = TODO.filter((f) => f.zapato), puesta = (id: string): Puesta => ({ id, dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1], escala: 1, color: '#ffffff' });
const DEDOS = Array.from({ length: NB }, (_, v) => v).filter((v) => c.base[v * 3] > 0 && c.base[v * 3 + 1] < 0.05 && c.base[v * 3 + 2] > 0.13 && v % 3 === 0);
/** Desde cada dedo sale un rayo: tiene que chocar con el zapato. Devuelve el vértice que asoma, o −1. */
function asoma(p: Prenda): number {
  const P = p.pos, t = p.triForma, cerca: number[] = []; for (let i = 0; i < t.length; i += 3) if (P[t[i] * 3] > 0 && P[t[i] * 3 + 1] < 0.1 && P[t[i] * 3 + 2] > 0.08) cerca.push(i);
  for (const v of DEDOS) { const n = [0, 1, 2].map((k) => c.normal[v * 3 + k]), o = [0, 1, 2].map((k) => c.pos[v * 3 + k]); if (n[1] < 0.35) continue; let choca = false;
    for (const i of cerca) { const a = t[i] * 3, b = t[i + 1] * 3, d = t[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[d] - P[a], wy = P[d + 1] - P[a + 1], wz = P[d + 2] - P[a + 2], hx = n[1] * wz - n[2] * wy, hy = n[2] * wx - n[0] * wz, hz = n[0] * wy - n[1] * wx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-14) continue; const sx = o[0] - P[a], sy = o[1] - P[a + 1], sz = o[2] - P[a + 2], g = (sx * hx + sy * hy + sz * hz) / det; if (g < -1e-4 || g > 1.0001) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, h = (n[0] * qx + n[1] * qy + n[2] * qz) / det; if (h < -1e-4 || g + h > 1.0001) continue; const l = (wx * qx + wy * qy + wz * qz) / det; if (l > -0.0004 && l < 0.13) { choca = true; break; } }
    if (!choca) return v; }
  return -1;
}
test('cantidades de la fase 16: 35 hormas y 150 calzados distintos', () => {
  const formas = new Set(Z.map((f) => JSON.stringify(f.zapato))).size, H = Object.keys(hormas).length + TODO.length - Z.length; console.log(`   ${H} hormas, ${TODO.length} calzados (${formas} formas distintas en el zapatero)`); assert.ok(H >= 35); assert.ok(TODO.length >= 150); assert.ok(formas >= Z.length * 0.8, `${formas} formas`);
  for (const h of Object.keys(hormas)) assert.ok(Z.some((f) => (f as unknown as { patron: string }).patron === h), `horma sin calzado: ${h}`); for (const x of [1980, 1990, 2000, 2010, 2020]) assert.ok(Z.filter((f) => decada(f.anio) === x).length >= 12, `${x}`);
});
test('cada calzado está completo', () => { for (const f of Z) { const m = FICTICIAS.get(f.marca!); assert.ok(m && f.anio! >= Math.max(1980, m.desde) && f.anio! <= 2026, `${f.id}: marca o año`); assert.ok(f.modelo && f.ocasiones!.length && f.ocasiones!.every((o) => o in textos.ropero.ocasiones), f.id); assert.ok(f.colores.length > 1 && [...f.colores, f.color2, f.tercero!.color].every((x) => /^#[0-9a-f]{6}$/.test(x)), `${f.id}: colores`); for (const t of [f.material, f.material2!, f.tercero!.material]) assert.ok(TELAS.has(t), `${f.id}: ${t}`); assert.ok(existsSync(new URL(`../public/f3/ropero_${f.id}.webp`, import.meta.url)), `${f.id}: falta la miniatura`); } });
for (let k = 0; k < 4; k++) test(`la suela sostiene al pie y los dedos quedan adentro, en seis cuerpos (${k + 1}/4)`, () => {
  for (const f of Z.filter((_, i) => i % 4 === k)) {
    const p = prenda(f.id, c), d: number[] = []; assert.ok(p.pos.length / 3 < 14000, `${f.id}: ${p.pos.length / 3} puntos`);
    for (const [n, m] of Object.entries(CUERPOS)) {
      c.calcular(m, {}, false, pieDe([puesta(f.id)])); p.ajustar(c); p.colocar(c, new Capas(), puesta(f.id), PRENDAS.get(f.id)!.tela); assert.ok(p.pos.every(Number.isFinite), `${f.id} ${n}`);
      let suela = 9, pie = 9; for (let i = 1; i < p.pos.length; i += 3) suela = Math.min(suela, p.pos[i]); for (let i = 1; i < NB * 3; i += 3) pie = Math.min(pie, c.pos[i]); assert.ok(pie - suela > 0.004, `${f.id} ${n}: el pie atraviesa la suela`); d.push(pie - suela);
      if (f.cerrado && (n === 'base' || n === 'grande')) { const v = asoma(p); assert.ok(v < 0, `${f.id} ${n}: el dedo del vértice ${v} asoma`); }
    }
    assert.ok(Math.max(...d) / Math.min(...d) < 1.5, `${f.id}: ${d.map((x) => (x * 1000).toFixed(0))}`);
  }
});

test('moldes y hormas no comparten nombre: una clave repetida pisaría a la otra', () => { const de = (n: string) => Object.keys(JSON.parse(readFileSync(new URL(`../contenido/${n}.json`, import.meta.url), 'utf8'))), m = new Set(de('moldes')); assert.deepEqual(de('hormas').filter((k) => m.has(k)), []); });
