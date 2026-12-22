/* Elige las 40 caras predefinidas: de 400 al azar, las más distintas entre sí y repartidas en tonos de piel.
   node --experimental-transform-types --no-warnings herramientas/caras.ts */
import { writeFileSync } from 'node:fs';
import { caraAlAzar, geometria, semilla, type Forma } from '../src/cuerpo/controles.ts';
import { NB } from '../src/cuerpo/cuerpo.ts'; import { ojosAlAzar, pielAlAzar, velloAlAzar } from '../src/nucleo/azar.ts'; import { cuerpo } from '../pruebas/comun.ts';
const ELLAS = ['Abril', 'Amaru', 'Aurora', 'Brisa', 'Catalina', 'Delfina', 'Emilia', 'Fátima', 'Greta', 'Hana', 'Inés', 'Jimena', 'Kiara', 'Luz', 'Malena', 'Naomi', 'Olivia', 'Pilar', 'Renata', 'Salma', 'Tamara', 'Uma', 'Violeta', 'Zoe'];
const ELLOS = ['Adrián', 'Bruno', 'Ciro', 'Dante', 'Elías', 'Facundo', 'Gael', 'Hugo', 'Iván', 'Joaquín', 'Kenji', 'León', 'Mateo', 'Nahuel', 'Omar', 'Tomás'];
const c = cuerpo(), V: number[] = []; for (let i = 0; i < NB; i += 3) if (c.cabeza[i] > 200) V.push(i);
const L = Array.from({ length: 400 }, (_, s) => { const r = semilla(s + 1), k = caraAlAzar(r, s % 5 < 2), f = k.forma; for (const id of ['manchas', 'acne']) delete f[id]; const ojos = ojosAlAzar(r, k.hondo).i; delete (ojos as { sectorAncho?: number }).sectorAncho; c.calcular(geometria(f)); return { hombre: k.hombre, hondo: k.hondo, valores: f, piel: pielAlAzar(r, k), ojos: { ...ojos, sectorAncho: 0 }, tonos: velloAlAzar(r, k.hondo), v: Float32Array.from(V.flatMap((i) => [c.reposo[i * 3], c.reposo[i * 3 + 1], c.reposo[i * 3 + 2]])) }; });
const dist = (a: (typeof L)[0], b: (typeof L)[0]) => { let q = 0; for (let i = 0; i < a.v.length; i++) q += (a.v[i] - b.v[i]) ** 2; return Math.sqrt((q * 3) / a.v.length) * 1000 + Math.abs(a.hondo - b.hondo) * 6; };
// Del montón se descartan las más alejadas del promedio: distintas, sí; raras, no
const medio = L[0].v.map((_, i) => L.reduce((s, x) => s + x.v[i], 0) / L.length), raro = new Map(L.map((x) => [x, Math.hypot(...x.v.map((q, i) => q - medio[i]))])), corte = [...raro.values()].sort((a, b) => a - b)[Math.floor(L.length * 0.72)];
const buenas = L.filter((x) => raro.get(x)! < corte), elegir = (P: typeof L, n: number, ya: typeof L) => { const s: typeof L = []; while (s.length < n) { let m = P[0], md = -1; for (const p of P) { if (s.includes(p)) continue; const d = Math.min(99, ...[...ya, ...s].map((q) => dist(p, q))); if (d > md) { md = d; m = p; } } s.push(m); } return s; };
const ellas = elegir(buenas.filter((x) => !x.hombre), 24, []), ellos = elegir(buenas.filter((x) => x.hombre), 16, []);
const salida = [...ellas.map((x, i) => ({ nombre: ELLAS[i], x })), ...ellos.map((x, i) => ({ nombre: ELLOS[i], x }))].map(({ nombre, x }) => ({ nombre, valores: x.valores as Forma, piel: x.piel, ojos: x.ojos, tonos: x.tonos }));
writeFileSync('contenido/caras.json', '[\n' + salida.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n'); console.log(salida.length);
