/** Ropa interior: cada corpiño da otra silueta, nada se mete en la piel y los cuerpos siguen siendo adultos. */
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Capas, EN_SU_LUGAR } from '../src/prendas/prenda.ts'; import { arreglo, conForma, PRENDAS, telaDe, TELAS } from '../src/prendas/vestir.ts'; import { CUERPOS, cuerpo, prenda } from './comun.ts';
const c = cuerpo(), CORPINOS = [...PRENDAS.values()].filter((f) => f.lugar === 'busto' && !f.hechura).map((f) => f.id), INTERIOR = [...PRENDAS.values()].filter((f) => f.capa === 'interior').map((f) => f.id), P = new Map([...INTERIOR, 'remera'].map((id) => [id, prenda(id, c)])), Q = (id: string, tela?: string) => ({ id, ...EN_SU_LUGAR, color: '', ...(tela ? { tela } : {}) });
const vestir = (cu: Record<string, number>, ids: ReturnType<typeof Q>[]) => {
  const m = Object.fromEntries(ids.flatMap((q) => { const x = PRENDAS.get(q.id)!.molde; return x ? [[x, 1]] : []; })); c.calcular(conForma(cu, ids), m); const k = new Capas(); k.limpiar();
  for (const q of ids) { const p = P.get(q.id)!, f = PRENDAS.get(q.id)!, t = telaDe(q); p.ajustar(c, t.asentar, f.corte, { calce: 0, arremangue: 0, cuerpoTela: TELAS.get(arreglo(q).tela)!.cuerpo }); p.colocar(c, k, q, t); k.sumar(p, c, t); } return k;
};
test('la misma remera cambia de forma con cada corpiño', () => {
  const formas = [[], ...CORPINOS.map((id) => [id])].map((x) => { vestir({}, [...x.map((id) => Q(id)), Q('remera', 'lycra')]); return [x[0] ?? 'sin', P.get('remera')!.pos.slice()] as const; });
  for (let a = 0; a < formas.length; a++) for (let b = a + 1; b < formas.length; b++) { let m = 0; const A = formas[a][1], B = formas[b][1]; for (let i = 0; i < A.length; i += 3) m = Math.max(m, Math.hypot(A[i] - B[i], A[i + 1] - B[i + 1], A[i + 2] - B[i + 2])); assert.ok(m > 0.004, `${formas[a][0]} y ${formas[b][0]}: ${(m * 1000).toFixed(1)} mm`); }
});
test('lo interior no se mete en la piel en ninguno de los seis cuerpos', () => {
  for (const [n, cu] of Object.entries(CUERPOS)) for (const id of INTERIOR) { const k = vestir(cu, [Q(id)]), p = P.get(id)!; for (let i = 0; i < p.cantidad; i++) { const j = i * 3, b = c.grilla.cercano(p.pos[j], p.pos[j + 1], p.pos[j + 2], 0.12); if (b < 0) continue; let h = 0; for (let e = 0; e < 3; e++) h += (p.pos[j + e] - c.pos[b * 3 + e]) * c.normal[b * 3 + e]; assert.ok(-h - k.hundido[b] < 0.0015, `${n}, ${id}: ${(-h * 1000).toFixed(1)} mm`); } }
});
test('las telas finas y elásticas marcan más que las gruesas', () => {
  const m = ['lycra', 'saten', 'algodon', 'denim', 'lana'].map((t) => TELAS.get(t)!.marca); for (let i = 1; i < m.length; i++) assert.ok(m[i] < m[i - 1]);
});
test('la forma del corpiño respeta los límites de los controles y no toca el resto del cuerpo', () => {
  for (const id of CORPINOS) for (const v of [-1, 0, 1]) { const antes = { busto: v, alturaBusto: v, altura: -1, edad: 0 }, r = conForma(antes, [Q(id)]); for (const [k, x] of Object.entries(r)) { assert.ok(x >= -1 && x <= 1, k); if (!/busto/i.test(k)) assert.equal(x, antes[k as 'altura']); } }
});
test('la remera no se cruza en la línea media entre los pechos', () => {
  for (const id of [...CORPINOS, '']) { vestir(CUERPOS.bustoGrande, [...(id ? [Q(id)] : []), Q('remera', 'lycra')]); const p = P.get('remera')!; for (let i = 0; i < p.cantidad; i++) { const x = p.ajustada[i * 3]; if (Math.abs(x) > 0.004 && Math.abs(x) < 0.05 && p.ajustada[i * 3 + 2] > 0.05) assert.ok(p.pos[i * 3] * Math.sign(x) > -0.002, `${id || 'sin'}: ${(p.pos[i * 3] * 1000).toFixed(1)}`); } }
});
