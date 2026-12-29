import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Matrix4, PerspectiveCamera } from 'three';
import { validar, INICIAL } from '../src/nucleo/estado.ts';
import { ATADO, editarSectores, escribirMapa, hayCortes, leerMapa, mismaForma, PEINADO, ponerEstilo, RAICES, SECTORES, sinCortes, validarPeinado, type Peinado } from '../src/pelo/peinado.ts';
import { Peluquero, type Mira } from '../src/pelo/peluquero.ts'; import { Capas } from '../src/prendas/prenda.ts';
import { CUERPOS } from './comun.ts'; import { c, de, estilos, pelo } from './comun_pelo.ts';
const capas = new Capas(), W = 600, H = 600;
/** Cámara a la altura de la cabeza, girada en grados alrededor del personaje. */
const mirar = (giro: number, d = 3): Mira => { const k = new PerspectiveCamera(20, W / H, 0.1, 20), g = (giro * Math.PI) / 180, y = pelo.marco.oy - 0.2; k.position.set(Math.sin(g) * d, y, Math.cos(g) * d); k.lookAt(0, y, 0); k.updateMatrixWorld(); return { m: new Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse).elements, ancho: W, alto: H }; };
const ver = (m: Mira, p: ArrayLike<number>) => { const e = m.m, w = e[3] * p[0] + e[7] * p[1] + e[11] * p[2] + e[15]; return [((e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12]) / w + 1) * 0.5 * W, (1 - (e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13]) / w) * 0.5 * H]; };
const enCabeza = (i: number) => { const r = pelo.raices[i], v = [0, 0, 0]; for (let e = 0; e < 3; e++) for (let k = 0; k < 3; k++) v[k] += c.pos[r.v[e] * 3 + k] * r.w[e]; return v; };
const raiz = (x: number, y: number, z: number) => { let m = 0, d = 9; pelo.raices.forEach((r, i) => { const l = Math.hypot(r.x - x, r.y - y, r.z - z); if (l < d) { d = l; m = i; } }); return m; };
const cortar = (p: Peinado, giro: number, pasos: (k: Peluquero, m: Mira) => void, espejo = false): Peinado => { pelo.generar(c, capas, p); const k = new Peluquero(pelo), m = mirar(giro); k.empezar(c, m, espejo); pasos(k, m); const r = k.terminar(p); return r ? { ...p, ...r } : p; };
const largo = de('lacio_largo'), bajas = () => pelo.puntas().map((h) => h.y);

test('las raíces son siempre las mismas y el mapa se guarda sin perder más de medio milímetro en lo corto', () => {
  assert.equal(pelo.raices.length, RAICES); assert.equal(escribirMapa(new Float32Array(RAICES).fill(Infinity)), ''); const a = Float32Array.from({ length: RAICES }, (_, i) => (i % 5 ? (i / RAICES) ** 2 * 1.7 : Infinity)), s = escribirMapa(a), b = leerMapa(s); assert.equal(s.length, RAICES * 2);
  a.forEach((v, i) => { if (v === Infinity) assert.equal(b[i], Infinity); else assert.ok(Math.abs(b[i] - v) < Math.max(0.0005, v * 0.002), `${v} ${b[i]}`); }); assert.equal(escribirMapa(b), s); assert.equal(leerMapa(escribirMapa(new Float32Array(RAICES)))[7], 0, 'al ras');
});
test('lo guardado antes de la peluquería se abre igual; un mapa roto se descarta', () => {
  for (const e of estilos.slice(0, 30)) { const p = validarPeinado(e.peinado)!; assert.equal(p.mapa, ''); assert.equal(p.mapaExt, ''); assert.ok(!hayCortes(p)); }
  for (const mapa of [3, null, 'corto', '!'.repeat(RAICES * 2), 'A'.repeat(RAICES * 2 + 1)]) assert.equal(validarPeinado({ ...PEINADO, mapa })!.mapa, ''); const p = { ...INICIAL, pelo: { ...PEINADO, mapa: 'Bx'.repeat(RAICES) } }; assert.deepEqual(validar(JSON.parse(JSON.stringify(p))), p);
});
test('la tijera corta lo que cruza el trazo, recto o curvo, y solo del lado que se ve', () => {
  for (const cuerpo of [CUERPOS.base, CUERPOS.alta, CUERPOS.baja]) {
    c.calcular(cuerpo); pelo.generar(c, capas, largo); const antes = pelo.puntas(), pecho = pelo.marco.oy - 0.35, Y = ver(mirar(0), [0, pecho, 0.1])[1];
    const p = cortar(largo, 0, (k) => { k.trazo(0, Y, W, Y, false); }); assert.ok(p.mapa); pelo.generar(c, capas, p); const d = pelo.puntas(), corto = d.filter((h, i) => h.y > antes[i].y + 0.03).length; assert.ok(corto > 20, `corta ${corto}`); assert.ok(d.some((h) => h.y < pecho - 0.1), 'atrás queda largo');
    const q = cortar(largo, 0, (k) => { k.trazo(0, Y, W, Y, true); }); pelo.generar(c, capas, q); assert.ok(bajas().every((y) => y > pecho - 0.07), `todo: ${Math.min(...bajas())} ${pecho}`);
  }
  c.calcular({}); const v = cortar(largo, 0, (k) => { k.trazo(0, 250, W / 2, 420, true); k.trazo(W / 2, 420, W, 250, true); }); pelo.generar(c, capas, v); const L = pelo.puntas().filter((h) => Math.abs(h.x) > 0.02), lejos = L.filter((h) => Math.abs(h.x) > 0.1), cerca = L.filter((h) => Math.abs(h.x) < 0.05), m = (l: typeof L) => l.reduce((s, h) => s + h.y, 0) / l.length; assert.ok(lejos.length && cerca.length && m(lejos) > m(cerca) + 0.02, 'la V queda más corta en los costados');
});
test('un trazo que no toca pelo, o que se cancela, no cambia nada', () => { c.calcular({}); assert.equal(cortar(largo, 0, (k) => { k.trazo(0, 5, W, 5, true); }), largo); pelo.generar(c, capas, largo); const a = pelo.color.slice(0, pelo.vertices * 4), k = new Peluquero(pelo); k.empezar(c, mirar(0), false); k.trazo(0, 380, W, 380, true); pelo.tejer(largo); assert.notDeepEqual(pelo.color.slice(0, pelo.vertices * 4), a, 'se marca lo que cae'); k.cancelar(); pelo.tejer(largo); assert.deepEqual(pelo.color.slice(0, pelo.vertices * 4), a); });
test('el corte sigue en su lugar con otro cuerpo, otra densidad y otra textura', () => {
  c.calcular({}); const p = cortar(largo, 0, (k) => { k.trazo(0, 330, W, 330, true); }), topes = leerMapa(p.mapa); for (const [cuerpo, q] of [[CUERPOS.alta, p], [CUERPOS.baja, { ...p, fibra: { ...p.fibra, densidad: 1 } }], [{}, { ...p, fibra: { ...p.fibra, patron: 6 } }]] as const) { c.calcular(cuerpo); pelo.generar(c, capas, q); let n = 0; for (const h of pelo.hebras) if (!h.fija && !h.ext) { n++; assert.ok(h.largo <= Math.max(0.0041, topes[h.cel]) + 1e-6); } assert.ok(n > 100); }
});
test('la máquina rapa donde nace el pelo, no donde cuelga; con espejo, de los dos lados', () => {
  c.calcular({}); const i = raiz(0.07, 1.74, 0.02), j = raiz(-0.07, 1.74, 0.02), pasar = (espejo: boolean, peine: number) => cortar(largo, 90, (k, m) => { const [x, y] = ver(m, enCabeza(i)); k.maquina(x - 8, y, x + 8, y, 14, peine); }, espejo);
  const solo = leerMapa(pasar(false, 0.003).mapa), dos = leerMapa(pasar(true, 0.003).mapa); assert.ok(Math.abs(solo[i] - 0.003) < 1e-4); assert.equal(solo[j], Infinity); assert.ok(Math.abs(dos[j] - 0.003) < 1e-4); pelo.raices.forEach((r, k) => { if (r.x < -0.02) assert.equal(solo[k], Infinity, 'el otro lado no se ve'); });
  const p = pasar(true, 0); pelo.generar(c, capas, p); assert.ok(pelo.hebras.filter((h) => h.cel === i || h.cel === j).every((h) => h.no)); assert.equal(cortar(largo, 0, (k) => { k.maquina(20, 560, 60, 560, 14, 0); }), largo); assert.equal(cortar(p, 90, (k, m) => { const [x, y] = ver(m, enCabeza(i)); k.maquina(x, y, x, y, 3, 0.02); }), p, 'un peine más largo no alarga');
});
test('zona entera: de un toque, sin arrastrar', () => { c.calcular({}); const p = cortar(largo, 90, (k, m) => { const [x, y] = ver(m, enCabeza(raiz(0.07, 1.74, 0.05))); k.zona(x, y, 20, 0.1); }), t = leerMapa(p.mapa); let n = 0; t.forEach((l, i) => { const s = pelo.sectorDe[i] === SECTORES.indexOf('ladoI'); if (s) n++; assert.equal(Number.isFinite(l), s); }); assert.ok(n > 40); });
test('crecer devuelve lo cortado de a poco, hasta el largo del peinado', () => {
  c.calcular({}); const p = cortar(largo, 90, (k, m) => { const [x, y] = ver(m, enCabeza(raiz(0.07, 1.74, 0.05))); k.zona(x, y, 20, 0); }), i = raiz(0.07, 1.74, 0.05), regar = (seg: number) => { pelo.entero = true; const q = cortar(p, 90, (k, m) => { const [x, y] = ver(m, enCabeza(i)); for (let t = 0; t < seg; t += 0.05) k.crecer(x, y, 90, 0.05); }); pelo.entero = false; return q; };
  const poco = leerMapa(regar(0.5).mapa)[i], mucho = leerMapa(regar(6).mapa)[i]; assert.ok(poco > 0.01 && poco < 0.2, `${poco}`); assert.equal(mucho, Infinity); pelo.entero = true; pelo.generar(c, capas, largo); const k = new Peluquero(pelo); k.empezar(c, mirar(90), false); assert.deepEqual(k.crecer(W / 2, 200, 40, 0.1), { toca: true, falta: false }); assert.equal(k.terminar(largo), null); pelo.entero = false;
});
test('pinza: lo apartado se junta arriba, no se corta y vuelve a su lugar', () => {
  c.calcular({}); pelo.generar(c, capas, largo); const antes = pelo.pos.slice(0, pelo.vertices * 3), arriba = [0, 1, 2, 5]; pelo.apartadas = ['flequillo', 'arriba']; const p = cortar(largo, 0, (k) => { k.trazo(0, 330, W, 330, true); for (let g = 0; g < W; g += 20) k.maquina(g, 0, g, 300, 20, 0); }), t = leerMapa(p.mapa); assert.ok(p.mapa); t.forEach((l, i) => { if (arriba.includes(pelo.sectorDe[i])) assert.equal(l, Infinity); }); pelo.apartadas = []; pelo.generar(c, capas, largo); assert.deepEqual(pelo.pos.slice(0, pelo.vertices * 3), antes);
});
test('pelo atado: la tijera acorta la cola y, al soltarla, el pelo queda corto', () => {
  c.calcular({}); for (const forma of ['cola', 'trenza'] as const) { const p: Peinado = { ...largo, atados: [{ ...ATADO, forma, giro: 180, alto: 10, largo: 0.5 }] }; pelo.generar(c, capas, p); const C = pelo.colas[0], y = C.P[C.P.length >> 1]; const q = cortar(p, 180, (k, m) => { const [, v] = ver(m, y); k.trazo(0, v, W, v, false); assert.equal(k.colasCortadas().length, 1); assert.ok(pelo.hebras.some((h) => h.fija && !h.propia && h.marca < h.largo), 'se marca lo que cae de la cola'); }); assert.ok(q.atados[0].largo > 0.12 && q.atados[0].largo < 0.4, `${forma} ${q.atados[0].largo}`); pelo.generar(c, capas, { ...q, atados: [] }); const media = () => bajas().reduce((a, b) => a + b, 0) / bajas().length, d = media(); pelo.generar(c, capas, { ...p, atados: [] }); assert.ok(d > media() + 0.03, `suelto queda más corto: ${d} ${media()}`); }
});
test('editar el largo de una parte borra ahí el corte a mano; otro estilo lo borra todo', () => { c.calcular({}); const p = cortar(largo, 0, (k) => { k.trazo(0, 330, W, 330, true); }), s = SECTORES.indexOf('nuca'), q = leerMapa(editarSectores(p, ['nuca'], { largo: 0.4 }).mapa), t = leerMapa(p.mapa); q.forEach((l, i) => assert.equal(l, pelo.sectorDe[i] === s ? Infinity : t[i])); assert.equal(editarSectores(p, SECTORES, { largo: 0.4 }).mapa, ''); assert.equal(editarSectores(p, SECTORES, { volumen: 0.4 }).mapa, p.mapa); assert.equal(ponerEstilo(p, estilos[0].peinado).mapa, ''); assert.ok(!mismaForma(p, largo)); assert.ok(!hayCortes(sinCortes(p))); });
