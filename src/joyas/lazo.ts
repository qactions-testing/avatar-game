import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import type { Obstaculo } from '../pelo/pelo.ts';
import type { Prenda } from '../prendas/prenda.ts';
export type { V3 };
import { cruz, girar, largo, mas, menos, mezcla, por, unir, type V3 } from './obra.ts';

/** Lo que rodea a una joya: el cuerpo, lo que abulta la ropa sobre la piel y las prendas puestas. */
export interface Entorno { c: Cuerpo; alto: Float32Array; prendas: Prenda[]; ropa: Obstaculo | null; pelo: { pos: Float32Array; cantidad: number } | null; /** Cálculo rápido mientras se mueve una barra. */ borrador?: boolean }

const VEC = new WeakMap<Cuerpo, Int32Array>();
/** Para cada lado de cada triángulo de piel, el triángulo que está del otro lado. */
function vecindad(c: Cuerpo): Int32Array {
  let r = VEC.get(c); if (r) return r; const T = c.triForma, m = new Map<number, number>(); r = new Int32Array(T.length).fill(-1);
  for (let e = 0; e < T.length; e++) { const a = T[e], b = T[e - (e % 3) + ((e + 1) % 3)], k = Math.min(a, b) * 65536 + Math.max(a, b), o = m.get(k); if (o === undefined) m.set(k, e); else { r[e] = (o / 3) | 0; r[o] = (e / 3) | 0; } } VEC.set(c, r); return r;
}
export function puntoDe(c: Cuerpo, a: Ancla): { p: V3; n: V3; b: number } { const T = c.triForma, w = [1 - a.a - a.b, a.a, a.b], p: V3 = [0, 0, 0], n: V3 = [0, 0, 0]; let b = T[a.tri * 3], m = -1; for (let k = 0; k < 3; k++) { const v = T[a.tri * 3 + k]; if (w[k] > m) { m = w[k]; b = v; } for (let e = 0; e < 3; e++) { p[e] += w[k] * c.pos[v * 3 + e]; n[e] += w[k] * c.normal[v * 3 + e]; } } return { p, n: unir(n), b }; }
/** Ancla en la piel más cercana a un punto del cuerpo base. */
export function anclaCerca(c: Cuerpo, x: number, y: number, z: number): Ancla {
  const T = c.triForma, B = c.base; let r: Ancla = { tri: 0, a: 1 / 3, b: 1 / 3 }, md = 1e9; const q: V3 = [x, y, z], P = (v: number): V3 => [B[v * 3], B[v * 3 + 1], B[v * 3 + 2]];
  for (let t = 0; t < T.length; t += 3) { const v = T[t] * 3; if (Math.abs(B[v] - x) > 0.05 || Math.abs(B[v + 1] - y) > 0.05 || Math.abs(B[v + 2] - z) > 0.05) continue; const A = P(T[t]), u = menos(P(T[t + 1]), A), w = menos(P(T[t + 2]), A), d = menos(q, A), uu = por(u, u), uw = por(u, w), ww = por(w, w), k = uu * ww - uw * uw || 1e-12; let a = (ww * por(d, u) - uw * por(d, w)) / k, b = (uu * por(d, w) - uw * por(d, u)) / k; a = Math.max(0, Math.min(1, a)); b = Math.max(0, Math.min(1, b)); if (a + b > 1) { const s = a + b; a /= s; b /= s; } const e = largo(menos(q, mas(mas(A, u, a), w, b))); if (e < md) { md = e; r = { tri: t / 3, a, b }; } }
  return r;
}
const ESPEJOS = new WeakMap<Cuerpo, Map<string, Ancla>>();
/** El mismo lugar del otro lado del cuerpo. */
export function espejo(c: Cuerpo, a: Ancla): Ancla { let m = ESPEJOS.get(c); if (!m) ESPEJOS.set(c, (m = new Map())); const k = `${a.tri},${a.a},${a.b}`; let r = m.get(k); if (!r) { const T = c.triForma, w = [1 - a.a - a.b, a.a, a.b], q = [0, 0, 0]; for (let i = 0; i < 3; i++) for (let e = 0; e < 3; e++) q[e] += w[i] * c.base[T[a.tri * 3 + i] * 3 + e]; r = anclaCerca(c, -q[0], q[1], q[2]); if (m.size > 200) m.clear(); m.set(k, r); } return r; }

/** Vuelta del plano (p, eje) sobre la piel, empezando por el triángulo dado. Sigue la malla: nunca salta de un dedo a otro ni del torso al brazo. */
function vuelta(e: Entorno, tri: number, p: V3, eje: V3, sobre: boolean): { pts: V3[]; largo: number; toca: number[] } | null {
  const c = e.c, T = c.triForma, V = vecindad(c), P = c.pos, D = (v: number) => (P[v * 3] - p[0]) * eje[0] + (P[v * 3 + 1] - p[1]) * eje[1] + (P[v * 3 + 2] - p[2]) * eje[2] || 1e-12;
  const corta = (t: number) => { const s = D(T[t * 3]) > 0; return D(T[t * 3 + 1]) > 0 !== s || D(T[t * 3 + 2]) > 0 !== s; };
  if (!corta(tri)) { const vi = new Set([tri]), cola = [tri]; let ok = false; for (let i = 0; i < cola.length && i < 1500 && !ok; i++) for (let k = 0; k < 3; k++) { const o = V[cola[i] * 3 + k]; if (o < 0 || vi.has(o)) continue; vi.add(o); if (corta(o)) { tri = o; ok = true; break; } cola.push(o); } if (!ok) return null; }
  const pts: V3[] = [], toca: number[] = []; let total = 0, t = tri, viene = -1;
  for (let n = 0; n < 3000; n++) {
    let sale = -1; for (let k = 0; k < 3; k++) { if (k === viene) continue; const a = T[t * 3 + k], b = T[t * 3 + ((k + 1) % 3)], x = D(a), y = D(b); if (x > 0 === y > 0) continue; if (viene < 0 && x < 0) continue; sale = k; const w = x / (x - y), N = c.normal, q: V3 = [0, 0, 0]; for (let j = 0; j < 3; j++) { const ha = sobre ? e.alto[a] : 0, hb = sobre ? e.alto[b] : 0; q[j] = (P[a * 3 + j] + N[a * 3 + j] * ha) * (1 - w) + (P[b * 3 + j] + N[b * 3 + j] * hb) * w; } if (pts.length) total += largo(menos(q, pts[pts.length - 1])); pts.push(q); toca.push(a, b); break; }
    if (sale < 0) return null; const o = V[t * 3 + sale]; if (o < 0) return pts.length > 5 ? { pts, largo: total, toca } : null; viene = -1; const lado = [T[t * 3 + sale], T[t * 3 + ((sale + 1) % 3)]]; for (let k = 0; k < 3; k++) if (lado.includes(T[o * 3 + k]) && lado.includes(T[o * 3 + ((k + 1) % 3)])) viene = k; t = o; if (t === tri) break;
  }
  return t === tri && pts.length > 4 ? { pts, largo: total + largo(menos(pts[0], pts[pts.length - 1])), toca } : null;
}
const centro = (l: V3[]): V3 => { let s: V3 = [0, 0, 0], w = 0; for (let i = 0; i < l.length; i++) { const q = l[(i + 1) % l.length], d = largo(menos(q, l[i])); s = mas(s, mezcla(l[i], q, 0.5), d); w += d; } return [s[0] / w, s[1] / w, s[2] / w]; };
/** Hacia dónde corre el miembro en ese lugar: el corte más corto, y después la línea que une los centros de los cortes de al lado. */
function ejeDe(e: Entorno, tri: number, p: V3, n: V3): V3 | null {
  const u = unir(cruz(n, Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), v = cruz(n, u); let eje: V3 | null = null, ml = 1e9; for (let k = 0; k < 10; k++) { const g = (k / 10) * Math.PI, a = mas([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], v, Math.sin(g)), r = vuelta(e, tri, p, a, false); if (r && r.largo < ml) { ml = r.largo; eje = a; } }
  // Se inclina mientras la vuelta se acorte de verdad: en el cuello, que va hacia adelante, busca su propio ángulo
  if (!eje) return null; for (const paso of [0.21, 0.21, 0.21, 0.12, 0.12]) { let mejor: V3 | null = null, l0 = ml * (1 - paso * 0.16); const w = cruz(eje, n), x = largo(w) > 0.1 ? unir(w) : u, y = cruz(eje, x); for (const [a, s] of [[x, 1], [x, -1], [y, 1], [y, -1]] as [V3, number][]) { const g = girar(eje, a, paso * s), r = vuelta(e, tri, p, g, false); if (r && r.largo < l0) { l0 = r.largo; mejor = g; } } if (!mejor) { if (paso < 0.2) break; continue; } eje = mejor; ml = l0; }
  // En el torso y la cabeza, derecho
  if (ml > 0.42 && Math.abs(eje[1]) > 0.4) eje = [0, 1, 0]; return eje[1] < 0 ? [-eje[0], -eje[1], -eje[2]] : eje;
}
export interface Lazo { /** Tres vueltas: borde de abajo, medio y borde de arriba, con los mismos puntos. */ P: [V3[], V3[], V3[]]; N: V3[]; eje: V3; largo: number; /** Lugar de la vuelta frente al ancla. */ frente: { p: V3; n: V3; t: V3; i: number; /** De abajo hacia arriba, siguiendo la inclinación de la cinta. */ y: V3 } }
interface Pedido { ancla: Ancla; giro: number; /** Medio ancho de lo que da la vuelta. */ medio: number; /** Aire entre la piel y el medio del hilo. */ aire: number; /** Cuánto se resiste a tomar la forma del cuerpo, en grados. */ rigidez: number; /** Juego: lo que cuelga por su peso. */ juego: number; sobre: boolean; hacia?: 'arriba' | 'hombro'; /** Eje ya elegido. */ eje?: V3 }
/** Vuelta tensa alrededor de donde esté el ancla: dedo, muñeca, cuello, cintura. La envolvente convexa asegura que nada la atraviese. */
export function lazo(e: Entorno, q: Pedido): Lazo | null {
  const c = e.c, { p, n } = puntoDe(c, q.ancla), cerca = (r: ReturnType<typeof vuelta>) => { if (!r || q.hacia !== 'arriba') return r; /* de la cabeza, solo lo de arriba */ const pts = r.pts.filter((x) => largo(menos(x, p)) < 0.165); return pts.length > 5 ? { ...r, pts, largo: 0.5 } : null; }; let eje: V3 | null;
  if (q.eje) eje = q.eje; else if (q.hacia === 'arriba') eje = unir(cruz([1, 0, 0], n)); // vincha: de oreja a oreja
  else if (q.hacia === 'hombro') { const s = puntoDe(c, hombro(c, p[0] > 0 ? -1 : 1)).p; eje = unir(cruz(menos(s, p), [0, 0, 1])); if (eje[1] < 0) eje = [-eje[0], -eje[1], -eje[2]]; }
  else eje = ejeDe(e, q.ancla.tri, p, n);
  if (!eje) return null; if (q.giro) eje = girar(eje, unir(mas(n, eje, -por(n, eje))), (q.giro * Math.PI) / 180);
  const media = cerca(vuelta(e, q.ancla.tri, p, eje, q.sobre)); if (!media || media.largo > 4) return null; const o = centro(media.pts), u = unir(mas(n, eje, -por(n, eje))), w = cruz(eje, u), K = media.largo > 0.3 ? 128 : 72;
  // Prendas que pasan por ahí: lo que tapa la zona de la vuelta y unos anillos alrededor
  const ropa: V3[][] = [[], [], []], hs = [-q.medio, 0, q.medio]; if (q.sobre && e.prendas.length) { const marca = new Uint8Array(NB); let l = [...new Set(media.toca)]; for (const v of l) marca[v] = 1; for (let k = 0; k < 3; k++) { const s: number[] = []; for (const v of l) for (let j = c.vec.ini[v]; j < c.vec.ini[v + 1]; j++) { const x = c.vec.lista[j]; if (!marca[x]) { marca[x] = 1; s.push(x); } } l = s; } for (const z of e.prendas) { const P = z.vista, T = z.triForma; for (let t = 0; t < T.length; t += 3) { const b = z.cerca[T[t]]; if (b < 0 || !marca[b]) continue; const d = [0, 1, 2].map((k) => { const v = T[t + k] * 3; return (P[v] - p[0]) * eje[0] + (P[v + 1] - p[1]) * eje[1] + (P[v + 2] - p[2]) * eje[2]; }); for (let k = 0; k < 3; k++) for (let h = 0; h < 3; h++) { const x = d[k] - hs[h], y = d[(k + 1) % 3] - hs[h]; if (x > 0 === y > 0) continue; const a = T[t + k] * 3, f = T[t + ((k + 1) % 3)] * 3, r = x / (x - y); ropa[h].push([P[a] + (P[f] - P[a]) * r, P[a + 1] + (P[f + 1] - P[a + 1]) * r, P[a + 2] + (P[f + 2] - P[a + 2]) * r]); } } } }
  if (q.hacia === 'arriba') for (let k = 0; k < 3; k++) ropa[k] = ropa[k].filter((x) => largo(menos(x, p)) < 0.165); // la vincha no baja a buscar la ropa
  const cae = mas([0, -1, 0], eje, eje[1]), H = hs.map((h, k) => { const r = k === 1 || !q.medio ? media : cerca(vuelta(e, q.ancla.tri, mas(p, eje, h), eje, q.sobre)), l = [...(r && r.largo < media.largo * 1.5 ? r.pts : media.pts), ...ropa[k]], s = new Float64Array(K); for (let i = 0; i < K; i++) { const g = (i / K) * 2 * Math.PI, x = mas([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], w, Math.sin(g)); let m = -9; for (const t of l) { const d = (t[0] - o[0]) * x[0] + (t[1] - o[1]) * x[1] + (t[2] - o[2]) * x[2]; if (d > m) m = d; } s[i] = m; } return s; });
  if (q.rigidez > 15) { const m = H[0].map((_, i) => Math.max(H[0][i], H[1][i], H[2][i])); H[0] = H[1] = H[2] = m; }
  else if (q.medio) for (let i = 0; i < K; i++) { /* bajo una panza la cinta no se acuesta: es dura */ const t = q.medio * 0.9; H[0][i] = Math.max(H[0][i], H[2][i] - t); H[2][i] = Math.max(H[2][i], H[0][i] - t); H[1][i] = Math.max(H[1][i], (H[0][i] + H[2][i]) / 2); }
  const suaves = H.map((h) => { const s = alisar(h, q.rigidez, K); let x = 0; for (let i = 0; i < K; i++) x = Math.max(x, h[i] - s[i]); return s.map((v) => v + x + q.aire); }), dir = Array.from({ length: K }, (_, i): V3 => { const g = (i / K) * 2 * Math.PI; return mas([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], w, Math.sin(g)); });
  if (q.juego) for (const s of new Set(suaves)) for (let i = 0; i < K; i++) s[i] += q.juego * (1 + por(dir[i], cae) * 0.999);
  const P = suaves.map((s, k) => dir.map((d, i) => { const g = ((s[(i + 1) % K] - s[(i + K - 1) % K]) * K) / (4 * Math.PI), t = cruz(eje, d); return mas(mas(mas(o, eje, hs[k]), d, s[i]), t, g); })) as Lazo['P'];
  // Lugar de la vuelta frente al ancla, mirando desde el centro: así no se corre cuando la ropa la aleja del cuerpo
  const rx = menos(p, o), ru = por(rx, u), rw = por(rx, w), rl = Math.hypot(ru, rw) || 1;
  const lado = (x: V3) => (por(menos(x, o), u) * rw - por(menos(x, o), w) * ru) / rl; let mejor = 1e9, f: Lazo['frente'] = { p: P[1][0], n: dir[0], t: [1, 0, 0], i: 0, y: eje }; for (let i = 0; i < K; i++) { const a = P[1][i], b = P[1][(i + 1) % K], ca = lado(a), cb = lado(b); if (ca > 0 === cb > 0) continue; const k = ca / (ca - cb), x = mezcla(a, b, k), l = -(por(menos(x, o), u) * ru + por(menos(x, o), w) * rw) / rl; if (l < mejor) { const nn = unir(mezcla(dir[i], dir[(i + 1) % K], k)); mejor = l; f = { p: x, n: nn, t: cruz(eje, nn), i: i + k, y: q.medio ? unir(menos(mezcla(P[2][i], P[2][(i + 1) % K], k), mezcla(P[0][i], P[0][(i + 1) % K], k))) : eje }; } }
  return { P, N: dir, eje, largo: media.largo, frente: f };
}
function alisar(h: Float64Array, grados: number, K: number): Float64Array { if (grados < 1) return h.slice(); const s = (grados / 360) * K, R = Math.min(K, Math.ceil(s * 3)), w = Array.from({ length: R * 2 + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), t = w.reduce((a, b) => a + b); return h.map((_, i) => { let x = 0; for (let j = -R; j <= R; j++) x += w[j + R] * h[(i + j + K * 4) % K]; return x / t; }); }
const HOMBROS = new WeakMap<Cuerpo, Record<number, Ancla>>();
/** Donde apoya una correa: entre el cuello y el hombro. */
export function hombro(c: Cuerpo, lado: number): Ancla { let r = HOMBROS.get(c); if (!r) HOMBROS.set(c, (r = {})); return (r[lado] ??= anclaCerca(c, 0.095 * lado, 1.45, 0.012)); }

/** Mantiene un punto afuera de la piel, lo que haya encima y la ropa. */
export function afuera(e: Entorno, p: V3, r: number, sobre: boolean, pista = -1): number {
  const c = e.c, b = c.grilla.cercano(p[0], p[1], p[2], 0.2, pista); if (b >= 0) { const j = b * 3, N = c.normal, P = c.pos, d = r + (sobre ? e.alto[b] : 0) - ((p[0] - P[j]) * N[j] + (p[1] - P[j + 1]) * N[j + 1] + (p[2] - P[j + 2]) * N[j + 2]); if (d > 0) for (let k = 0; k < 3; k++) p[k] += N[j + k] * d; }
  if (sobre && e.ropa) { const o = e.ropa, i = o.grilla.cercano(p[0], p[1], p[2], 0.06) * 3; if (i >= 0) { const d = r - ((p[0] - o.pos[i]) * o.normal[i] + (p[1] - o.pos[i + 1]) * o.normal[i + 1] + (p[2] - o.pos[i + 2]) * o.normal[i + 2]); if (d > 0 && d < 0.08) for (let k = 0; k < 3; k++) p[k] += o.normal[i + k] * d; } }
  return b;
}
const CUELLOS = new WeakMap<Cuerpo, number[]>();
/** Cuello: centro y radio medio a la altura en que apoya una cadena. */
function cuello(c: Cuerpo): { o: V3; r: number } { let l = CUELLOS.get(c); if (!l) { l = []; for (let i = 0; i < NB; i++) if (Math.abs(c.base[i * 3 + 1] - 1.478) < 0.012 && Math.abs(c.base[i * 3]) < 0.075) l.push(i); CUELLOS.set(c, l); } let o: V3 = [0, 0, 0]; const a = [9, 9, 9], b = [-9, -9, -9]; for (const i of l) for (let k = 0; k < 3; k++) { const x = c.pos[i * 3 + k]; a[k] = Math.min(a[k], x); b[k] = Math.max(b[k], x); } o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; return { o, r: (b[0] - a[0] + b[2] - a[2]) / 4 }; }
/** Correa cruzada: del bolso sale hacia los costados a la altura de sus argollas, tirante sobre la cadera, y no cuelga por debajo. */
export function tirar(e: Entorno, l: Lazo, y: number, r: number, medio: number, sobre: boolean): void {
  const M = l.P[1], K = M.length, abajo = M.map((q) => q[1] < y); if (abajo.every((x) => x) || !abajo.some((x) => x)) return; const ini = abajo.findIndex((x, i) => x && !abajo[(i + K - 1) % K]), I: number[] = []; for (let i = ini; abajo[i % K] && I.length < K; i++) I.push(i % K);
  const A = M[(ini + K - 1) % K], B = M[(I[I.length - 1] + 1) % K], Q = I.map((i): V3 => [M[i][0], y, M[i][2]]), pista = I.map(() => -1), n = Q.length; for (let v = 0; v < 60; v++) for (let i = 0; i < n; i++) { const a = i ? Q[i - 1] : A, b = i < n - 1 ? Q[i + 1] : B, q = Q[i]; for (let k = 0; k < 3; k++) q[k] = q[k] * 0.1 + (a[k] + b[k]) * 0.45; pista[i] = afuera(e, q, r, sobre, pista[i]); }
  I.forEach((i, k) => { const a = k ? Q[k - 1] : A, b = k < n - 1 ? Q[k + 1] : B, t = unir(menos(b, a)), j = Math.max(0, pista[k]) * 3, N = e.c.normal, z = unir(mas([N[j], N[j + 1], N[j + 2]], t, -(N[j] * t[0] + N[j + 1] * t[1] + N[j + 2] * t[2]))); let w = cruz(z, t); if (por(w, l.eje) < 0) w = [-w[0], -w[1], -w[2]]; l.P[0][i] = mas(Q[k], w, -medio); l.P[1][i] = Q[k]; l.P[2][i] = mas(Q[k], w, medio); l.N[i] = z; });
}
export interface Collar { P: V3[]; N: V3[]; /** Punto más bajo, donde va el dije. */ f: V3; n: V3 }
/** Hilo que da la vuelta al cuello y baja hasta el ancla. Se tensa solo sobre el cuerpo y la ropa; `cae` lo redondea hacia abajo. */
export function collar(e: Entorno, ancla: Ancla, r: number, cae: number, sobre: boolean): Collar {
  const c = e.c, { p, n, b } = puntoDe(c, ancla), f: V3 = mas(p, n, r); afuera(e, f, r, sobre, b); const { o, r: R } = cuello(c), niveles = e.borrador ? [20, 40] : [20, 40, 80]; let P: V3[] = [], pista: number[] = [];
  niveles.forEach((K, nivel) => {
    // Arranca grande y por fuera del cuerpo: al achicarse encuentra la piel siempre desde afuera
    if (!nivel) for (let i = 0; i < K; i++) { const g = (i / K) * 2 * Math.PI, co = Math.cos(g), si = Math.sin(g), y0 = o[1] + 0.022; P.push(co > 0 ? [f[0] * co + si * (R + 0.085), y0 - (y0 - f[1]) * co, o[2] + (f[2] - o[2] + 0.07 * Math.abs(si)) * co ** 0.4] : [si * (R + 0.085), y0, o[2] + co * (R + 0.05)]); pista.push(-1); }
    else { const Q: V3[] = [], q: number[] = []; for (let i = 0; i < P.length; i++) { Q.push(P[i], mezcla(P[i], P[(i + 1) % P.length], 0.5)); q.push(pista[i], pista[i]); } P = Q; pista = q; }
    P[0] = [...f]; const vueltas = [110, 50, 40][nivel], g = (cae * 0.08) / K / K;
    for (let k = 0; k < vueltas; k++) for (const par of [1, 0]) for (let i = par || 2; i < K; i += 2) { const a = P[i - 1], d = P[(i + 1) % K], q = P[i], /* 0 en la nuca, 1 al frente */ ang = Math.abs((i / K) * 2 - 1), pesa = ang < 0.35 && q[1] > o[1] + 0.012 ? g + 4 / K / K : ang > 0.4 ? g : 0; /* en la nuca baja solo hasta la base del cuello */ for (let j = 0; j < 3; j++) q[j] += ((a[j] + d[j]) / 2 - q[j]) * (nivel ? 0.95 : 0.6); q[1] -= pesa; pista[i] = afuera(e, q, r, sobre, pista[i]); }
  });
  const N = P.map((_, i): V3 => { const j = (pista[i] < 0 ? b : pista[i]) * 3; return [c.normal[j], c.normal[j + 1], c.normal[j + 2]]; }); for (let k = 0; k < 3; k++) { const s = N.map((x) => [...x] as V3); for (let i = 0; i < N.length; i++) N[i] = unir(mas(mas(s[i], s[(i + 1) % N.length], 0.5), s[(i + N.length - 1) % N.length], 0.5)); }
  return { P, N, f: P[0], n };
}

/** Altura libre sobre un punto de la piel: lo que abulta la ropa y, para lo que va en la cabeza, el pelo. */
export function altura(e: Entorno, p: V3, n: V3, b: number, sobre: boolean, conPelo: boolean): number {
  let h = sobre ? e.alto[b] : 0;
  if (sobre) for (const z of e.prendas) { const P = z.vista, T = z.triForma; for (let t = 0; t < T.length; t += 3) { const v = T[t] * 3, x = P[v] - p[0], y = P[v + 1] - p[1], w = P[v + 2] - p[2]; if (x * x + y * y + w * w > 0.03) continue; const A: V3 = [P[v], P[v + 1], P[v + 2]], i = T[t + 1] * 3, j = T[t + 2] * 3, u: V3 = [P[i] - A[0], P[i + 1] - A[1], P[i + 2] - A[2]], q: V3 = [P[j] - A[0], P[j + 1] - A[1], P[j + 2] - A[2]], pv = cruz(n, q), det = por(u, pv); if (Math.abs(det) < 1e-12) continue; const s: V3 = [-x, -y, -w], a = por(s, pv) / det; if (a < 0 || a > 1) continue; const qv = cruz(s, u), c2 = por(n, qv) / det; if (c2 < 0 || a + c2 > 1) continue; const d = por(q, qv) / det; if (d > h && d < 0.12) h = d; } }
  if (conPelo && e.pelo) { const l: number[] = [], P = e.pelo.pos; for (let i = 0; i < e.pelo.cantidad * 3; i += 3) { const x = P[i] - p[0], y = P[i + 1] - p[1], z = P[i + 2] - p[2], d = x * n[0] + y * n[1] + z * n[2]; if (d > 0.001 && d < 0.09 && x * x + y * y + z * z - d * d < 0.00012) l.push(d); } if (l.length > 6) { l.sort((x, y) => x - y); h = Math.max(h, l[Math.floor(l.length * 0.85)]); } }
  return h;
}
export const enBrazo = (c: Cuerpo, v: number): boolean => c.pesos[v * 6] + c.pesos[v * 6 + 1] + c.pesos[v * 6 + 2] + c.pesos[v * 6 + 3] > 100;
/** Cuánto hay que alejar una caja para que nada de lo que tiene detrás la atraviese. */
export function apoyo(e: Entorno, o: V3, x: V3, y: V3, z: V3, a: number, bAbajo: number, bArriba: number, sobre: boolean, /** El adorno está en un brazo o una mano. */ brazo: boolean): number {
  // Los brazos cuelgan al costado y no sostienen nada
  let h = -9; const ver = (P: ArrayLike<number>, n: number, alto?: Float32Array, N?: Float32Array) => { for (let i = 0; i < n; i++) { const j = i * 3; if (alto && !brazo && enBrazo(e.c, i)) continue; const k = alto && sobre ? alto[i] : 0, q: V3 = [P[j] + (N ? N[j] * k : 0) - o[0], P[j + 1] + (N ? N[j + 1] * k : 0) - o[1], P[j + 2] + (N ? N[j + 2] * k : 0) - o[2]], d = por(q, z); if (d < h || d > 0.1) continue; if (Math.abs(por(q, x)) > a) continue; const v = por(q, y); if (v > bArriba || v < -bAbajo) continue; h = d; } };
  ver(e.c.pos, NB, e.alto, e.c.normal); if (sobre && e.ropa) ver(e.ropa.pos, e.ropa.n); return h;
}
