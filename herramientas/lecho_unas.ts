// Lecho de cada uña: 3 columnas por 3 filas (de la raíz a la punta) apoyadas en vértices de la malla base, que nunca se renumeran.
// Uso: node --experimental-transform-types herramientas/lecho_unas.ts   -> src/unas/lecho.json
import { writeFileSync } from 'node:fs';
import { cuerpo } from '../pruebas/comun.ts';
const c = cuerpo(); c.calcular({}); const B = c.base, T = c.triForma, P = (v: number) => [B[v * 3], B[v * 3 + 1], B[v * 3 + 2]];
/** Mano: pulgar a meñique. Pie: dedo gordo a chico. Donde el pliegue no da vértices parejos, van puntos [x, z] en milímetros que se bajan sobre el dedo. */
const LADO: (number[] | number[][])[] = [
  [9438, 9434, 9441, 9439, 9444, 9440, 9437, 9445, 9436], [8740, 8736, 8743, 8741, 8746, 8742, 9647, 9648, 9646], [8932, 8928, 8935, 8933, 8938, 8934, 9686, 9687, 9685], [9124, 9120, 9127, 9125, 9130, 9126, 9725, 9726, 9724], [9316, 9312, 9319, 9317, 9322, 9318, 9764, 9765, 9763],
  [11567, 12775, 11568, 11587, 12776, 11588, 11606, 12774, 11605],
  ...[[180, 176.7, 173.4, 200.9, 202.9, 204.7], [194.6, 192, 189.4, 192.3, 194.2, 196], [209.9, 207.4, 204.9, 180.3, 182, 183.7], [222, 219.8, 217.6, 160.8, 162.4, 164.2]].map(([a, b, d, x, y, z]) => [x, y, z].flatMap((q) => [a, b, d].map((k) => [k, q]))),
];
const caer = ([x, z]: number[]): number[] => { let m: number[] = [], my = -1; x /= 1000; z /= 1000; for (let t = 0; t < T.length; t += 3) { const [a, b, d] = [P(T[t]), P(T[t + 1]), P(T[t + 2])]; if (a[1] > 0.05) continue; const D = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]), u = ((b[2] - d[2]) * (x - d[0]) + (d[0] - b[0]) * (z - d[2])) / D, v = ((d[2] - a[2]) * (x - d[0]) + (a[0] - d[0]) * (z - d[2])) / D; if (!(u >= 0 && v >= 0 && u + v <= 1)) continue; const y = u * a[1] + v * b[1] + (1 - u - v) * d[1]; if (y > my) { my = y; m = [T[t], T[t + 1], T[t + 2], +u.toFixed(4), +v.toFixed(4)]; } } if (!m.length) throw new Error(`sin piel en ${x}, ${z}`); return m; };
const espejo = new Map<number, number>(), otro = (v: number): number => { let r = espejo.get(v); if (r === undefined) { const [x, y, z] = P(v); let md = 1e9; r = v; for (const w of new Set(T)) { const d = Math.hypot(B[w * 3] + x, B[w * 3 + 1] - y, B[w * 3 + 2] - z); if (d < md) { md = d; r = w; } } if (md > 5e-4) throw new Error(`${v} no tiene espejo: ${md}`); espejo.set(v, r); } return r; };
const lugar = (q: number[]) => [0, 1, 2].map((k) => q[3] * P(q[0])[k] + q[4] * P(q[1])[k] + (1 - q[3] - q[4]) * P(q[2])[k]);
/** La columna 0 queda del lado que hace que la uña mire para afuera. */
const derecha = (g: number[][]): number[][] => { const [a, b, d, e] = [0, 2, 1, 7].map((i) => lugar(g[i])), u = b.map((x, i) => x - a[i]), v = e.map((x, i) => x - d[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = g[4][0] * 3; return n[0] * c.normal[w] + n[1] * c.normal[w + 1] + n[2] * c.normal[w + 2] > 0 ? g : [2, 1, 0, 5, 4, 3, 8, 7, 6].map((i) => g[i]); };
const izq = LADO.map((l) => l.map((x) => (typeof x === 'number' ? [x, x, x, 1, 0] : caer(x)))), der = izq.map((l) => l.map((q) => [otro(q[0]), otro(q[1]), otro(q[2]), q[3], q[4]]));
for (const g of izq) { const a = lugar(g[3]), b = lugar(g[5]), d = lugar(g[1]), e = lugar(g[7]); console.log(`ancho ${(Math.hypot(...a.map((x, i) => x - b[i])) * 1000).toFixed(1)} mm, lecho ${(Math.hypot(...d.map((x, i) => x - e[i])) * 1000).toFixed(1)} mm`); }
writeFileSync(new URL('../src/unas/lecho.json', import.meta.url), '[\n' + [...izq.slice(0, 5), ...der.slice(0, 5), ...izq.slice(5), ...der.slice(5)].map((g) => '  ' + JSON.stringify(derecha(g))).join(',\n') + '\n]\n');
