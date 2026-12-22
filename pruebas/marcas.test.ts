/** Marcas: modelos ajenos que se ajustan al cuerpo, logos, fichas y separación entre la versión privada y la pública. */
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { adaptar, encajar, limpiar, Maniqui } from '../src/marcas/adaptar.ts'; import { buscarLugar, calcar, LUGARES, lugaresDe } from '../src/marcas/calco.ts'; import { esMuneco, tipoPorNombre, validarFicha } from '../src/marcas/ficha.ts'; import { decada, FICTICIAS, LOGOS } from '../src/marcas/marcas.ts'; import { leerModelo } from '../src/marcas/modelo.ts'; import { cargarSimplificador } from '../src/marcas/simplificar.ts'; import type { TipoModelo } from '../src/marcas/tipos.ts';
import { useJuego } from '../src/nucleo/juego.ts'; import { EN_SU_LUGAR, Prenda, type Logo } from '../src/prendas/prenda.ts'; import { arreglo, PRENDAS, validarPuestas } from '../src/prendas/vestir.ts';
import { ajeno } from './ajeno.ts'; import { catalogo, cuerpo, CUERPOS, prenda } from './comun.ts'; import { escribir, glb, LOGO, png } from './muestra.ts';
const c = cuerpo(), S = await cargarSimplificador(), man = new Maniqui(c), RAIZ = new URL('..', import.meta.url).pathname;

const CASOS: [string, TipoModelo, Parameters<typeof ajeno>[2], number][] = [['remera', 'arriba', { unidad: 0.01, brazos: 0, corrido: [1, -2, 0.3] }, 8], ['sweater', 'arriba', { unidad: 0.0254, brazos: 0, zArriba: true }, 12], ['sweater', 'arriba', { brazos: 75, vuelta: true, ancho: 1.1 }, 20], ['jean', 'abajo', { unidad: 0.0254, zArriba: true }, 10], ['jean', 'abajo', { unidad: 0.01, ancho: 1.1, vuelta: true }, 10], ['pollera', 'abajo', { unidad: 0.001, zArriba: true }, 22], ['vestido', 'vestidos', { unidad: 0.0254, corrido: [0, 1, 0] }, 8], ['tapado', 'abrigo', { unidad: 3, brazos: 80, vuelta: true }, 20], ['zapatillas', 'calzado', { mitad: true, vuelta: true, corrido: [0.5, 0, 0] }, 14]];
for (const [id, tipo, o, tope] of CASOS) test(`modelo ajeno: ${id} ${JSON.stringify(o)} vuelve a su lugar, en su tamaño y mirando adelante`, () => {
  const l = limpiar(ajeno(id, c, o), [0], tipo, S), a = adaptar(l, encajar(l, man, tipo), man, tipo), p = new Prenda(a.bin, a.entrada, c), q = prenda(id, c), d: number[] = [];
  for (let i = 0; i < p.cantidad; i += 4) { let m = 9; for (let j = 0; j < q.cantidad; j++) m = Math.min(m, Math.hypot(p.neutra[i * 3] - q.neutra[j * 3], p.neutra[i * 3 + 1] - q.neutra[j * 3 + 1], p.neutra[i * 3 + 2] - q.neutra[j * 3 + 2])); d.push(m * 1000); }
  d.sort((x, y) => x - y); assert.ok(d[d.length >> 1] < tope, `mediana ${d[d.length >> 1].toFixed(1)} mm`); assert.ok(a.triangulos <= 9000);
});
test('modelo ajeno: sigue al cuerpo en los seis talles, sin números rotos', () => {
  const l = limpiar(ajeno('remera', c, { unidad: 0.01, brazos: 0 }), [0], 'arriba', S), a = adaptar(l, encajar(l, man, 'arriba'), man, 'arriba'), p = new Prenda(a.bin, a.entrada, c), q = prenda('remera', c), ancho = (x: Prenda) => { let m = 0; for (let i = 0; i < x.ajustada.length; i += 3) if (Math.abs(x.ajustada[i + 1] - 1.05) < 0.2) m = Math.max(m, Math.abs(x.ajustada[i])); return m; };
  for (const [n, m] of Object.entries(CUERPOS)) { c.calcular(m); p.ajustar(c); q.ajustar(c); assert.ok(p.ajustada.every(Number.isFinite), n); assert.ok(Math.abs(ancho(p) - ancho(q)) < 0.03, `${n}: ${ancho(p)} contra ${ancho(q)}`); } c.calcular({});
});
test('lectura: GLB con textura y varias partes; un archivo roto se explica y no rompe', () => {
  const m = leerModelo(new Map([['a.glb', new Uint8Array(glb(ajeno('remera', c), png(4, 4, () => [255, 0, 0, 255]), { nombre: 'Mannequin_Head', pos: [0, 0, 0, 1, 0, 0, 0, 1, 0], tri: [0, 1, 2] }))]]));
  assert.deepEqual(m.partes.map((p) => p.nombre.includes('Head')), [false, true]); assert.ok(m.materiales[0].imagen!.length > 60); assert.ok(esMuneco('Mannequin_Head')); assert.ok(!esMuneco('Handle')); assert.throws(() => leerModelo(new Map([['r.glb', new TextEncoder().encode('glTF nada')]])));
});
test('lectura: OBJ con cuadrados y números negativos', () => { const m = leerModelo(new Map([['a.obj', new TextEncoder().encode('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nf -4/-4 -3/-3 -2/-2 -1/-1\n')]])); assert.equal(m.tri.length, 6); assert.throws(() => leerModelo(new Map([['a.obj', new TextEncoder().encode('v 0 0 0\nf 1 2 9\n')]]))); });
test('ficha: se completa con el nombre y la carpeta, y descarta lo inválido', () => {
  const f = validarFicha(null, 'Campera_vieja.glb', 'Mi marca'); assert.deepEqual([f.marca, f.nombre, f.categoria, f.licencia, f.anio], ['Mi marca', 'Campera vieja', 'abrigo', 'personal', null]); const g = validarFicha({ anio: 3000, categoria: 'calzado', licencia: 'x', nombre: 'a'.repeat(99), ajuste: { retoque: { escala: 1e9, brazos: 'no' } } }, 'l.png'); assert.equal(g.categoria, 'logo'); assert.equal(g.anio, null); assert.equal(g.nombre.length, 40); assert.equal(g.ajuste, undefined);
  assert.equal(validarFicha({ categoria: 'arriba', ajuste: { retoque: { escala: 1e9 } } }, 'x.glb').ajuste!.retoque.escala, 2); assert.equal(tipoPorNombre('Running Shoe L'), 'calzado');
});
test('marcas ficticias: 25, con logo, lema y colores; todo el ropero tiene marca, modelo y año posible', () => {
  assert.equal(FICTICIAS.size, 25); assert.equal(new Set([...FICTICIAS.values()].map((m) => m.nombre)).size, 25);
  for (const m of FICTICIAS.values()) { assert.ok(LOGOS.has(`fic:${m.id}`)); assert.ok(m.lema && m.rubro && m.colores.length >= 2 && m.logo.trazos.length); }
  for (const f of PRENDAS.values()) { const m = FICTICIAS.get(f.marca!); assert.ok(m, f.id); assert.ok(f.modelo && f.anio! >= m!.desde, `${f.id}: ${f.anio} antes de ${m!.desde}`); } assert.equal(decada(1987), 1980); assert.equal(decada(null), null);
});
const L = (x: Partial<Logo> = {}): Logo => ({ id: 'fic:kirafu', tri: 0, a: 1 / 3, b: 1 / 3, tam: 0.1, giro: 0, acabado: 'bordado', tinta: null, fondo: '#ffffff', repite: false, ...x });
test('logos: cada lugar cae donde dice, derecho y a escala real', () => {
  for (const f of catalogo.filter((x) => x.capa !== 'interior')) { const p = prenda(f.id, c); p.ajustar(c); const F = PRENDAS.get(f.id)!; for (const g of lugaresDe(F)) {
    const o = buscarLugar(p, g), t = o.tri * 3, m = [0, 1, 2].map((k) => (p.neutra[p.triForma[t] * 3 + k] + p.neutra[p.triForma[t + 1] * 3 + k] + p.neutra[p.triForma[t + 2] * 3 + k]) / 3), [, y, z] = LUGARES[g]; if (g === 'pecho' || g === 'espalda') { assert.ok(Math.abs(m[0]) < 0.03, `${f.id} ${g}`); assert.equal(m[2] > 0, z > 0); } assert.ok(Math.abs(m[1] - y) < (f.id === 'musculosa' ? 0.25 : 0.09), `${f.id} ${g}: ${m[1]}`);
    const r = calcar(p, L({ ...o }), 0.05); let n = 0, malos = 0; for (let i = 0; i < p.triForma.length; i += 3) for (let k = 0; k < 3; k++) { const a = p.triForma[i + k], b = p.triForma[i + ((k + 1) % 3)]; if (!r.sirve[a] || !r.sirve[b]) continue; const D = Math.hypot(r.d[a * 2] - r.d[b * 2], r.d[a * 2 + 1] - r.d[b * 2 + 1]), E = Math.hypot(p.ajustada[a * 3] - p.ajustada[b * 3], p.ajustada[a * 3 + 1] - p.ajustada[b * 3 + 1], p.ajustada[a * 3 + 2] - p.ajustada[b * 3 + 2]); if (Math.hypot(r.d[a * 2], r.d[a * 2 + 1]) > 0.05 || E < 0.004) continue; n++; if (D > E * 1.5 || D < E * 0.5) malos++; } if (g === 'patilla' || g === 'cristal') continue; /* de alambre o de un solo vidrio plano: casi no hay dónde medir */ assert.ok(n > 5, `${f.id} ${g}: ${n}`); assert.ok(malos / n < 0.2, `${f.id} ${g}: ${malos} de ${n} aristas deformadas`);
  } }
});
test('logos: lo guardado se valida, y uno que falta se conserva', () => {
  const [q] = validarPuestas([{ id: 'remera', ...EN_SU_LUGAR, color: '#ffffff', logos: [L(), L({ id: 'propio:no-esta', tam: 99 }), L({ id: '<x>' as string }), 7, L(), L(), L(), L()] }]), l = arreglo(q).logos; assert.ok(l.length <= 4); assert.equal(l[1].id, 'propio:no-esta'); assert.ok(l[1].tam <= 1); assert.ok(l.every((x) => x.id !== '<x>')); assert.deepEqual(arreglo({ id: 'remera', ...EN_SU_LUGAR, color: '#ffffff' }).logos, []);
});
test('borrar una prenda propia la saca también del historial', () => {
  const J = useJuego.getState, q = (id: string) => ({ id, ...EN_SU_LUGAR, color: '#ffffff' }); J().editar({ puestas: [q('jean'), q('remera')] }); J().reemplazarPrenda('remera', 'camisa'); assert.deepEqual(J().p.puestas.map((x) => x.id), ['jean', 'camisa']); J().reemplazarPrenda('camisa', null); assert.deepEqual(J().p.puestas.map((x) => x.id), ['jean']); J().deshacer(); assert.ok(J().p.puestas.every((x) => x.id !== 'camisa' && x.id !== 'remera'));
});

// ---------- Nada de /marcas llega a la versión pública ----------
const tmp = mkdtempSync(join(tmpdir(), 'marcas-')), M = join(tmp, 'marcas'), CANARIO = 'canario-zq7-no-publicar', vite = (modo: string[], salida: string, env: Record<string, string> = {}) => spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', ...modo], { cwd: RAIZ, encoding: 'utf8', env: { ...process.env, CI: '', VERCEL: '', MARCAS_DIR: M, SALIDA: join(tmp, salida), ...env } });
const archivos = (d: string): string[] => readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
test('versión pública sin rastros de /marcas; la privada sí los trae', () => {
  mkdirSync(join(M, CANARIO, 'pieza'), { recursive: true }); escribir(join(tmp, 'm')); const logo = LOGO.replace('</svg>', `<!--${CANARIO}--></svg>`), modelo = readFileSync(join(tmp, 'm', 'jean.glb')); writeFileSync(join(M, CANARIO, 'logo.svg'), logo); writeFileSync(join(M, CANARIO, 'logo.json'), JSON.stringify({ nombre: CANARIO })); writeFileSync(join(M, CANARIO, 'pieza', 'm.glb'), modelo); writeFileSync(join(M, CANARIO, 'pieza', 'ficha.json'), JSON.stringify({ nombre: CANARIO, anio: 1990 }));
  const h = (b: Buffer | string) => createHash('sha256').update(b).digest('hex'), propios = new Set([h(logo), h(modelo)]), rastros = (d: string) => archivos(d).filter((f) => { const b = readFileSync(f); return f.includes('/propio/') || propios.has(h(b)) || b.includes(CANARIO) || [...propios].some((x) => b.includes(x.slice(0, 24))); });
  const pub = vite([], 'pub'); assert.equal(pub.status, 0, pub.stderr); assert.deepEqual(rastros(join(tmp, 'pub')), []); const pri = vite(['--mode', 'privado'], 'pri'); assert.equal(pri.status, 0, pri.stderr); assert.ok(rastros(join(tmp, 'pri')).length >= 3, 'la versión privada debería traer el material');
  for (const env of [{ VERCEL: '1' }, { CI: 'true' }]) assert.notEqual(vite(['--mode', 'privado'], 'no', env).status, 0); rmSync(tmp, { recursive: true });
});
test('Git ignora /marcas y no tiene nada suyo guardado', () => {
  const git = (...a: string[]) => spawnSync('git', a, { cwd: RAIZ, encoding: 'utf8' }); assert.equal(git('check-ignore', '-q', 'marcas/x/logo.svg').status, 0); assert.equal(git('check-ignore', '-q', 'dist-privado/index.html').status, 0); assert.deepEqual(execFileSync('git', ['ls-files', 'marcas'], { cwd: RAIZ, encoding: 'utf8' }).trim().split('\n').filter((x) => x && x !== 'marcas/.gitkeep'), []);
});
