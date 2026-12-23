/** Tatuajes, maquillaje y uñas: catálogos, guardado y forma. */
import assert from 'node:assert/strict'; import { test } from 'node:test'; import { existsSync, readFileSync } from 'node:fs';
import { ACABADOS, buscarLooks, capaNueva, FORMAS, LOOKS, PINTADAS, ponerCapa, TIPOS, validarMaquillaje } from '../src/maquillaje/maquillaje.ts';
import { importar, exportar, type Guardado } from '../src/nucleo/biblioteca.ts'; import { INICIAL, validar } from '../src/nucleo/estado.ts';
import { buscarTatuajes, ESTILOS, LAMINA, LETRAS, limpiarTexto, TATUAJES } from '../src/pintura/tatuajes.ts';
import { apoyos, moldear, POR_UNA } from '../src/unas/malla.ts'; import { DISENOS, FORMAS_UNA, UNA, UNAS, UNAS_N, validarUnas, type Una } from '../src/unas/unas.ts';
import { cuerpo, CUERPOS } from './comun.ts';
const HEX = /^#[0-9a-f]{6}$/, unicos = (l: { id: string }[]) => assert.equal(new Set(l.map((x) => x.id)).size, l.length), RAIZ = new URL('..', import.meta.url), tat = { id: 'ancla', ancla: { tri: 5, a: 0.3, b: 0.3 }, tam: 0.1, giro: 0, color: '', opacidad: 0.9 };

test('Fase 13: 60 diseños o más entre tatuajes, looks y uñas, en los 14 estilos pedidos', () => {
  assert.ok(TATUAJES.size >= 160 && LOOKS.length >= 80 && DISENOS.length >= 80); assert.equal(FORMAS_UNA.length, 12); assert.equal(ESTILOS.length, 14);
});
test('tatuajes: ficha completa, archivo en su lugar y contexto en los de los pueblos', () => {
  for (const f of TATUAJES.values()) {
    assert.ok(f.nombre && f.tam > 0.01 && f.tam <= 0.6 && f.tintas.length >= 1 && f.tintas.length <= 4 && f.tintas.every((c) => HEX.test(c)), f.id); assert.match(f.fuente, /^(propio|openclipart:[\d,]+)$/);
    if (f.texto) assert.ok(LETRAS.has(f.letra!)); else assert.ok(existsSync(new URL(`public/tatuajes/${f.id}.webp`, RAIZ)), f.id); if (f.estilo === 'pueblos') assert.ok(f.pueblo && f.contexto!.length > 30, f.id);
  }
  assert.equal(new Set(LAMINA).size, LAMINA.length); const assets = readFileSync(new URL('ASSETS.md', RAIZ), 'utf8'); for (const f of TATUAJES.values()) for (const n of f.fuente.startsWith('open') ? f.fuente.slice(12).split(',') : []) assert.ok(assets.includes(`openclipart.org/detail/${n}`), `${f.id}: falta ${n} en ASSETS.md`);
});
test('tatuajes: buscar sin tildes y por estilo; el texto se limpia y se corta', () => {
  assert.ok(buscarTatuajes('CORAZON', '').length >= 2); assert.ok(buscarTatuajes('', 'japones').every((f) => f.estilo === 'japones')); assert.equal(buscarTatuajes('zzz', '').length, 0);
  assert.equal(limpiarTexto('a\u0000b\nc\nd\ne\nf'), 'a b\nc\nd\ne'); assert.equal(limpiarTexto('x'.repeat(99)).length, 60);
});
test('tatuajes: 1.000 superpuestos se guardan y vuelven iguales, en el mismo orden', () => {
  const l = Array.from({ length: 1000 }, (_, i) => ({ ...tat, giro: i / 7, ...(i % 3 ? {} : { espejo: true }), ...(i % 5 ? {} : { tintas: ['#112233', ''] }) })), p = validar(JSON.parse(JSON.stringify({ ...INICIAL, tatuajes: l })))!; assert.deepEqual(p.tatuajes, l);
  const raro = validar({ ...INICIAL, tatuajes: [{ ...tat, id: 'no_existe' }, { ...tat, ancla: { tri: 1e9, a: 0, b: 0 } }, { ...tat, tam: 99, tintas: ['url(x)'], letra: 'x', texto: 5 }] })!.tatuajes; assert.equal(raro.length, 1); assert.deepEqual([raro[0].tam, raro[0].tintas, 'letra' in raro[0], 'texto' in raro[0]], [0.6, [''], false, false]);
});
test('maquillaje: formas y looks válidos, con los 11 tipos de capa y los 5 acabados en uso', () => {
  for (const t of TIPOS) { unicos(FORMAS[t]); assert.ok(FORMAS[t].length, t); for (const f of FORMAS[t]) { if (!PINTADAS.includes(t)) continue; assert.ok(f.partes!.length <= 8 && f.suave!.length === 2 && f.suave![1] >= f.suave![0], f.id); for (const p of f.partes!) { const q = 'zona' in p ? p.zona : p.trazo; assert.ok(q.length >= 2 && q.length <= 32, `${t} ${f.id}`); for (const [x, y] of q) assert.ok(x >= -60 && x <= 80 && y >= 1540 && y <= 1750, `${t} ${f.id}: ${x}, ${y}`); } } }
  unicos(LOOKS); for (const l of LOOKS) { assert.deepEqual(validarMaquillaje(l.capas), l.capas, l.id); assert.ok(l.anio >= 1900 && l.anio <= 2026 && l.etiquetas.length, l.id); }
  const usa = LOOKS.flatMap((l) => l.capas); for (const t of TIPOS) assert.ok(usa.some((c) => c.tipo === t), t); for (const a of ACABADOS) assert.ok(usa.some((c) => c.acabado === a), a); assert.ok(buscarLooks('neon', '80').length === 1 && buscarLooks('1995', '').length >= 1);
});
test('maquillaje: varias sombras conviven, un solo labial, y siempre en orden de aplicación', () => {
  let l = ponerCapa([], capaNueva('labial')); l = ponerCapa(l, capaNueva('sombra', FORMAS.sombra[0].id)); l = ponerCapa(l, capaNueva('sombra', FORMAS.sombra[1].id)); l = ponerCapa(l, capaNueva('base')); l = ponerCapa(l, { ...capaNueva('labial', FORMAS.labial.at(-1)!.id), color: '#112233' });
  assert.deepEqual(l.map((c) => c.tipo), ['base', 'sombra', 'sombra', 'labial']); assert.equal(l[3].color, '#112233'); assert.deepEqual(validarMaquillaje([...l, ...l, { tipo: 'magia' }, null, { tipo: 'rubor', forma: 'x' }]), l); assert.deepEqual(validarMaquillaje('x'), []);
});
test('uñas: diseños válidos y guardado revisado una por una', () => {
  unicos(DISENOS); unicos(FORMAS_UNA); for (const d of DISENOS) { assert.ok(d.colores.length >= 1 && d.colores.length <= 3 && d.colores.every((c) => c === '' || HEX.test(c)) && ACABADOS.includes(d.acabado) && d.etiquetas.length, d.id); for (const c of d.capas) assert.ok(c.c >= 0 && c.c < d.colores.length, d.id); }
  assert.equal(validarUnas(undefined).length, UNAS_N); const v = validarUnas([{ forma: 'stiletto', largo: 9, diseno: 'x', colores: ['#112233', 'red'], acabado: 'metal' }, null]); assert.deepEqual(v[0], { forma: 'stiletto', largo: 1, diseno: UNA.diseno, colores: ['#112233', ''], acabado: 'metal' }); assert.deepEqual(v[1], UNA);
});
test('uñas: en seis cuerpos y las 12 formas, apoyan en el dedo, crecen hacia la punta y no traen números rotos', () => {
  const c = cuerpo(), N = POR_UNA * UNAS_N, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), can = new Float32Array(N * 3);
  for (const [n, m] of Object.entries(CUERPOS)) { c.calcular(m); for (let i = 0; i < UNAS_N; i++) for (const f of FORMAS_UNA) {
    const hacer = (largo: number) => moldear(c, i, { ...UNA, forma: f.id, largo } as Una, pos, nor, uv, can), a = hacer(0), b = hacer(1), nom = `${n} uña ${i} ${f.id}`; assert.ok(b.total > a.total, nom); assert.ok(a.ancho > 0.003 && a.ancho < 0.02, `${nom}: ${a.ancho}`);
    const p = pos.subarray(i * POR_UNA * 3, (i + 1) * POR_UNA * 3); assert.ok(p.every(Number.isFinite) && nor.subarray(i * POR_UNA * 3, (i + 1) * POR_UNA * 3).every(Number.isFinite), nom); const v = apoyos(i)[4] * 3; let d = 9; for (let k = 0; k < p.length; k += 3) d = Math.min(d, Math.hypot(p[k] - c.pos[v], p[k + 1] - c.pos[v + 1], p[k + 2] - c.pos[v + 2])); assert.ok(d < 0.004, `${nom}: a ${d * 1000} mm del dedo`);
  } }
});
test('lo guardado antes de la Fase 13 se abre a cara lavada y con uñas naturales; un look viejo no borra el maquillaje', () => {
  const { maquillaje: _m, unas: _u, ...viejo } = INICIAL, p = validar(viejo)!; assert.deepEqual([p.maquillaje, p.unas], [[], UNAS]);
  const base = { id: 'a', nombre: 'x', foto: '', fecha: 1 }, ida = (g: unknown) => importar(exportar([g as Guardado])).buenos[0]; const l = ida({ ...base, tipo: 'look', datos: { puestas: [] } }); assert.ok(!('maquillaje' in l.datos) && !('unas' in l.datos));
  const m = LOOKS[1].capas, n = ida({ ...base, tipo: 'look', datos: { puestas: [], maquillaje: m, unas: UNAS } }); assert.deepEqual((n.datos as { maquillaje: unknown }).maquillaje, m);
});
