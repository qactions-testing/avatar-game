import assert from 'node:assert/strict'; import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'; import { execSync } from 'node:child_process'; import { join } from 'node:path'; import { test } from 'node:test';
import { parche } from '../src/pintura/desplegar.ts'; import { guardar, INICIAL, recuperar } from '../src/nucleo/estado.ts'; import { cuerpo, catalogo } from './comun.ts';
const c = cuerpo(), raiz = new URL('..', import.meta.url).pathname;
test('el tatuaje conserva su tamaño real sobre la piel', () => {
  c.calcular({}); let t0 = 0, md = 1e9; for (let t = 0; t < c.triForma.length; t += 3) { const v = c.triForma[t] * 3, d = Math.hypot(c.pos[v] - 0.1, c.pos[v + 1] - 0.7, c.pos[v + 2] - 0.2); if (d < md) { md = d; t0 = t / 3; } }
  const q = parche(c, { tri: t0, a: 1 / 3, b: 1 / 3 }, 0.08), d = q.plano; assert.ok(q.tri.length > 20); const e: number[] = [];
  for (let i = 0; i < q.tri.length; i++) { const a = c.triForma[q.tri[i] * 3], b = c.triForma[q.tri[i] * 3 + 1], j = i * 6, r = Math.hypot(c.pos[a * 3] - c.pos[b * 3], c.pos[a * 3 + 1] - c.pos[b * 3 + 1], c.pos[a * 3 + 2] - c.pos[b * 3 + 2]), p = Math.hypot(d[j] - d[j + 2], d[j + 1] - d[j + 3]); if (Math.hypot(d[j], d[j + 1]) < 0.06) e.push(Math.abs(p / r - 1)); }
  e.sort((a, b) => a - b); console.log(`   deformación mediana ${(e[e.length >> 1] * 100).toFixed(1)} %, percentil 90 ${(e[Math.floor(e.length * 0.9)] * 100).toFixed(1)} %`); assert.ok(e[e.length >> 1] < 0.08);
});
test('guardar y recuperar; un dato roto no rompe el arranque', () => { let v: string | null = null; const d = { setItem: (_: string, s: string) => { v = s; }, getItem: () => v }; assert.equal(recuperar(d), null); guardar({ ...INICIAL, cuerpo: { cadera: 0.37 } }, d); assert.equal(recuperar(d)?.cuerpo.cadera, 0.37); v = '{"version":1'; assert.equal(recuperar(d), null); });
test('catálogo válido', () => { assert.equal(new Set(catalogo.map((f) => f.id)).size, catalogo.length); for (const f of catalogo) { assert.ok(['interior', 'calzado', 'exterior', 'accesorio'].includes(f.capa)); for (const k of f.colores) assert.match(k, /^#[0-9a-f]{6}$/); } });
test('ni /marcas ni /referencias llegan a Git ni a la versión pública', () => {
  assert.equal(execSync('git ls-files marcas referencias entrada', { cwd: raiz, encoding: 'utf8' }).trim().split('\n').filter((x) => x && !/(README\.md|\.gitkeep)$/.test(x)).join(), '');
  const lista = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? lista(p) : [p]; });
  assert.ok(existsSync(join(raiz, 'dist')), 'primero corré npm run build');
  for (const f of lista(join(raiz, 'dist'))) { assert.doesNotMatch(f, /marcas|referencias|entrada/i); if (/\.(js|html|css|json)$/.test(f)) assert.doesNotMatch(readFileSync(f, 'utf8'), /["'(]\/?(marcas|referencias)\//); }
});
