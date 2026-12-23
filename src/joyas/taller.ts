import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import { esfera, NB } from '../cuerpo/cuerpo.ts';
import type { Toma } from '../pose/agarre.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import { afuera, anclaCerca, lazo, puntoDe, type Entorno } from './lazo.ts';
import { corazon, cruz, en, estrella, girar, largo, mas, menos, mezcla, Obra, por, redondeada, unir, type Marco, type V3 } from './obra.ts';

/* Moldes de accesorios que se arman a partir de una ficha: sombreros, anteojos, guantes, correas y lo que se lleva en la mano. Medidas en milímetros. */
export type Tinte = (t?: 1 | 2 | string) => void;

// ---------- Sombreros ----------
export interface Sombrero {
  /** Copa: ancho respecto de la cabeza y altura sobre la vuelta, de abajo hacia arriba. */ copa: [number, number][]; /** Sin tapa. */ abierta?: boolean; /** Inclinación hacia atrás, en grados. */ cabeceo?: number;
  ala?: { a: number; /** Cuánto baja el borde: en general, a los costados, adelante y atrás. */ cae?: number; lados?: number; frente?: number; atras?: number; solo?: 'frente' | 'lados' | 'atras'; t?: 1 | 2; punta?: number };
  cinta?: { alto: number; y?: number; t?: 1 | 2 | string }; /** Hendidura de la copa: hondo y pellizco de adelante. */ hendidura?: [number, number]; /** Gajos o frunces: cantidad, hondo, cuánto giran al subir y desde qué altura. */ gajos?: [number, number, number?, number?]; /** Puntas del borde de arriba: cantidad y alto. */ picos?: [number, number]; /** Caída de la copa hacia un costado. */ cuelga?: [number, number];
  adornos?: { ang?: number; h?: number; arriba?: boolean; piezas: unknown[] }[]; t?: 1 | 2; /** La mitad de atrás, del color del detalle. */ dos?: boolean; /** Paneles curvos sobre la copa: dónde empieza y termina (grados), altura, alto y cuánto sale. */ solapas?: { de: number; a: number; y: number; alto: number; sale: number; t?: 1 | 2 | string }[]; /** Velo que cae: cuánto y hasta qué ángulo. */ velo?: { desde: number; largo: number; ang: number };
}
export interface Vuelta { o: V3; eje: V3; punto: (g: number, k: number, h: number, sale: number) => V3; pared: (g: number, h: number) => { p: V3; n: V3 }; frente: V3 }
export function sombrero(o: Obra, e: Entorno, s: Sombrero, ancla: Ancla, giro: number, k: number, tinta: Tinte): Vuelta | null {
  const b = ((s.cabeceo ?? 10) * Math.PI) / 180, l = lazo(e, { ancla, giro, medio: 0, aire: 0.0036, rigidez: 9, juego: 0, sobre: false, eje: [0, Math.cos(b), -Math.sin(b)] }); if (!l) return null;
  const P = l.P[1], K = P.length, eje = l.eje, c = P.reduce((a, q) => mas(a, q, 1 / K), [0, 0, 0] as V3), i0 = l.frente.i, dir = P.map((q) => { const d = menos(q, c), h = por(d, eje); return unir(mas(d, eje, -h)); });
  const en1 = (g: number) => { const x = (((i0 + (g / 360) * K) % K) + K) % K, i = Math.floor(x), w = x - i, j = (i + 1) % K; return { p: mezcla(P[i], P[j], w), d: unir(mezcla(dir[i], dir[j], w)) }; }, R = s.copa, alto = R[R.length - 1][1], gajo = (g: number, h: number) => (s.gajos ? (Math.abs(Math.sin(((g / 360) * s.gajos[0] + (h / alto) * (s.gajos[2] ?? 0)) * Math.PI)) ** 0.7) * s.gajos[1] : 0);
  const punto = (g: number, q: number, h: number, sale: number): V3 => {
    const { p, d } = en1(g), a = (g * Math.PI) / 180, t = h / alto; let r = mas(c, menos(p, c), q), y = h, z = sale;
    if (s.gajos && h > 0) z += gajo(g, h) * Math.max(0, Math.min(1, (h - (s.gajos[3] ?? 0)) / 12)) * Math.min(1, q * 1.6);
    if (s.hendidura && t > 0.3) { const f = Math.min(1, (t - 0.3) / 0.6), lado = Math.abs(Math.sin(a)) * q; y -= s.hendidura[0] * Math.max(0, 1 - (lado / 0.5) ** 2) * (q < 0.9 ? 1 : 0.35) * f; z -= s.hendidura[1] * f * Math.exp(-(((Math.abs(g > 180 ? g - 360 : g) - 38) / 24) ** 2)) * q; }
    if (s.picos && t > 0.98) y += s.picos[1] * (0.5 + 0.5 * Math.cos(a * s.picos[0]));
    r = mas(mas(r, d, z * k), eje, y * k); if (s.cuelga && t > 0) { const w = t * t; r = mas(mas(r, cruz(eje, unir(mas(l.frente.n, eje, -por(l.frente.n, eje)))), s.cuelga[0] * k * w), eje, -s.cuelga[1] * k * w); } return r;
  };
  const G = Array.from({ length: 96 }, (_, i) => (i / 96) * 360), filas: V3[][] = [], A = s.ala; tinta(s.t);
  const piel = (F: V3[][]) => { for (const f of F) { let p = -1; for (const q of f) p = afuera(e, q, 0.0022, false, p); } return F; };
  if (A) {
    const w = (g: number) => { const x = Math.cos((g * Math.PI) / 180), y = Math.abs(Math.sin((g * Math.PI) / 180)); return A.solo === 'frente' ? Math.max(0, x) ** 0.55 : A.solo === 'atras' ? Math.max(0, -x) ** 0.6 : A.solo === 'lados' ? Math.max(0, (y - 0.72) / 0.28) ** 0.4 : 1 + (A.punta ?? 0) * Math.max(0, x) ** 3; }, baja = (g: number, u: number) => { const x = Math.cos((g * Math.PI) / 180), y = Math.sin((g * Math.PI) / 180) ** 2; return -(u ** 1.5) * ((A.cae ?? 0) + (A.lados ?? 0) * y + (A.frente ?? 0) * Math.max(0, x) ** 2 + (A.atras ?? 0) * Math.max(0, -x) ** 2) * w(g); };
    const U = [0, 0.25, 0.5, 0.75, 1], F: V3[][] = []; for (const u of U) F.push(G.map((g) => punto(g, 1, baja(g, u) - 1.6, A.a * u * w(g)))); for (const u of [...U].reverse()) F.push(G.map((g) => punto(g, 1, baja(g, u), A.a * u * w(g)))); tinta(A.t ?? s.t); o.anillos(piel(F), false, false, 0.6, true); tinta(s.t);
  }
  for (let i = 0; i < R.length; i++) { const n = i + 1 < R.length ? Math.max(1, Math.round(Math.hypot(R[i + 1][1] - R[i][1], (R[i + 1][0] - R[i][0]) * 90) / 9)) : 1; for (let j = 0; j < n; j++) { const u = j / n, a = R[i], z = R[Math.min(R.length - 1, i + 1)]; filas.push(G.map((g) => punto(g, a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u, 0))); } }
  if (!s.abierta) filas.push(G.map((g) => punto(g, 0.015, alto, 0))); else { /* con canto, para que no se vea de papel */ const u = R[R.length - 1]; filas.push(G.map((g) => punto(g, u[0], u[1], -2)), G.map((g) => punto(g, R[0][0], R[0][1], -1.6))); }
  piel(filas); if (s.dos) for (const [t, si] of [[s.t, (g: number) => g <= 82 || g >= 278], [2, (g: number) => g >= 79 && g <= 281]] as [1 | 2 | undefined, (g: number) => boolean][]) { tinta(t); const I = G.map((_, i) => (t === 2 ? i : (i + 48) % 96)).filter((i) => si(G[i])); o.anillos(filas.map((F) => I.map((i) => F[i])), false, false, 0.55, true, true); } else o.anillos(filas, false, false, 0.55, true);
  const copaEn = (h: number) => { for (let i = 1; i < R.length; i++) if (h <= R[i][1]) { const u = (h - R[i - 1][1]) / (R[i][1] - R[i - 1][1] || 1); return R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u; } return R[R.length - 1][0]; }, pared = (g: number, h: number) => { const q = copaEn(h), p = punto(g, q, h, 0), x = punto(g + 2, q, h, 0), y = punto(g, copaEn(h + 3), h + 3, 0), n = unir(cruz(menos(x, p), menos(y, p))); afuera(e, p, 0.0022, false); return { p, n }; };
  if (s.cinta) { const { alto: h, y = 1 } = s.cinta; tinta(s.cinta.t ?? 2); o.anillos(piel([[y, 0], [y, 1.3], [y + h / 2, 1.5], [y + h, 1.3], [y + h, 0]].map(([z, x]) => G.map((g) => punto(g, copaEn(z), z, x + 0.3)))), false, false, 0.6, true); }
  for (const q of s.solapas ?? []) { tinta(q.t ?? 2); const n = Math.max(6, Math.round((q.a - q.de) / 4)), A = Array.from({ length: n + 1 }, (_, i) => q.de + ((q.a - q.de) * i) / n), F: V3[][] = []; for (const [u, w] of [[0, 0], [0, 0.8], [0.12, 1], [0.88, 1], [1, 0.8], [1, 0]]) F.push(A.map((g, i) => { const b = Math.min(i, n - i) / n, r = b < 0.12 ? Math.sqrt(1 - (1 - b / 0.12) ** 2) : 1, y = q.y + q.alto * (0.5 + (u - 0.5) * (0.55 + 0.45 * r)); return punto(g, copaEn(y), y, q.sale * w * (b ? 1 : 0.1) + 0.3); })); o.anillos(F, false, false, 0.6, true, true); }
  if (s.velo) { const { desde, largo: L, ang } = s.velo, A = Array.from({ length: 41 }, (_, i) => -ang + (2 * ang * i) / 40), F = Array.from({ length: 13 }, (_, j) => A.map((g) => { const u = j / 12, h = desde - L * u, p = punto((g + 360) % 360, h > 0 ? copaEn(Math.min(h, alto)) * (1 - 0) : 1, h, 6 + 20 * Math.sin(Math.min(1, u * 1.3) * 1.57) + 1.6 * Math.sin(g * 0.45) * u); afuera(e, p, 0.006, false); return p; })); tinta(2); o.anillos(F, false, false, 0.4, true, true); }
  return { o: c, eje, punto, pared, frente: l.frente.n };
}

// ---------- Anteojos ----------
export interface Lentes { forma: string; /** Medio ancho y medio alto de cada cristal. */ a: number; b: number; /** Del centro de la cara al centro del cristal. */ c?: number; /** Grosor y hondo del marco. */ r: number; hondo?: number; /** Marco solo arriba. */ medio?: boolean; /** Sin marco. */ aire?: boolean; puente?: 'arco' | 'doble' | 'recto'; patilla?: { alto: number; grosor: number; t?: 1 | 2 | string }; /** 0 sin cristal, 1 opaco. */ cristal: number; /** Color de los cristales: si falta, el del detalle. */ tono?: 1 | 2 | string; /** Una sola pieza. */ mascara?: boolean; curva?: number; y?: number; brillos?: number; giro?: number; cadena?: boolean }
export function contornoLente(f: string, a: number, b: number): [number, number][] {
  if (f === 'corazon') return corazon(a).map(([x, y]) => [x, y * (b / a) + b * 0.1]); if (f === 'estrella') return suavizada(estrella(a * 1.25), 1).map(([x, y]) => [x, y * (b / a)]); if (f === 'cuadrada') return redondeada(a, b, Math.min(a, b) * 0.28, 5); if (f === 'rectangulo') return redondeada(a, b, b * 0.55, 6);
  const n = f === 'hexagono' ? 6 : f === 'octogono' ? 8 : 40; if (n < 10) return Array.from({ length: n * 3 }, (_, i) => { const p = (j: number): [number, number] => { const g = ((j + (n === 8 ? 0.5 : 0)) / n) * 2 * Math.PI; return [Math.cos(g) * a * 1.04, Math.sin(g) * b * 1.1]; }, u = p(Math.floor(i / 3)), v = p(Math.floor(i / 3) + 1), w = (i % 3) / 3; return [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w]; });
  return Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * Math.PI, x = Math.cos(g), y = Math.sin(g); /* x hacia afuera de la cara */
    if (f === 'gato') { const q = Math.sign(x) * Math.abs(x) ** 0.8, w = Math.sign(y) * Math.abs(y) ** 0.8; return [q * a * (1 + 0.12 * Math.max(0, w)), w * b + Math.max(0, q) ** 2 * b * 0.62 * (0.4 + 0.6 * Math.max(0, w))]; }
    if (f === 'aviador') return [x * a * (1 - 0.13 * Math.max(0, -y)) + 0.1 * a * Math.max(0, -y), (y > 0 ? y ** 0.75 * 0.78 : y * 1.18) * b - (x < 0 ? -0.12 * x * b * Math.max(0, -y) : 0)];
    if (f === 'mariposa') return [Math.sign(x) * Math.abs(x) ** 0.75 * a, Math.sign(y) * Math.abs(y) ** 0.75 * b * (0.82 + 0.26 * x)];
    if (f === 'navegante') return [Math.sign(x) * Math.abs(x) ** 0.72 * a * (1 + 0.07 * y), Math.sign(y) * Math.abs(y) ** 0.72 * b];
    return [x * a, y * b]; });
}
const suavizada = (l: [number, number][], n: number): [number, number][] => { for (let v = 0; v < n; v++) l = l.flatMap((p, i) => { const q = l[(i + 1) % l.length]; return [[p[0] * 0.8 + q[0] * 0.2, p[1] * 0.8 + q[1] * 0.2], [p[0] * 0.2 + q[0] * 0.8, p[1] * 0.2 + q[1] * 0.8]] as [number, number][]; }); return l; };
export function lentes(o: Obra, e: Entorno, s: Lentes, giro: number, tam: number, tinta: Tinte): Marco {
  const c = e.c, E = c.globos.map((x) => esfera(c.pos, x.g)), [L, R] = E[0][0] > E[1][0] ? [E[0], E[1]] : [E[1], E[0]], x: V3 = unir([L[0] - R[0], L[1] - R[1], 0]), k = (tam * ((L[0] - R[0]) / (2 * c.ojos[0])) ** 0.7) / 1000, med: V3 = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2 + (s.y ?? -1) * k, (L[2] + R[2]) / 2 + L[3]];
  const cab = (8 * Math.PI) / 180, y: V3 = [0, Math.cos(cab), Math.sin(cab)], g = (giro * Math.PI) / 180, z = cruz(x, y); let m: Marco = { o: med, x: girar(x, z, g), y: girar(y, z, g), z }; const cx = s.c ?? s.a + 10, B = contornoLente(s.forma, s.a, s.b), curva = s.curva ?? 0.0022, comba = (px: number, py: number) => -curva * px * px - 0.0012 * py * py;
  // Hacia adelante hasta librar cejas, pómulos y pestañas
  const ancho = s.mascara ? s.a : cx + s.a; let sale = 9; for (let v = 0; v < NB; v++) { const d: V3 = [c.pos[v * 3] - m.o[0], c.pos[v * 3 + 1] - m.o[1], c.pos[v * 3 + 2] - m.o[2]], h = por(d, m.z) / k; if (h < -40 || h > 60) continue; const px = por(d, m.x) / k, py = por(d, m.y) / k; if (Math.abs(px) > ancho + 2 || Math.abs(px) < 9.5 || Math.abs(py) > s.b + 3) continue; sale = Math.max(sale, h - comba(px, py) + 1.6); }
  m = { ...m, o: mas(m.o, m.z, sale * k) }; const pt = (px: number, py: number, h = 0): V3 => en(m, px * k, py * k, (comba(px, py) + h) * k), hondo = s.hondo ?? s.r * 2, N = m.z;
  const vidrio = (l: [number, number][], ox: number, signo: number) => { const q = l.map(([a, b]) => [ox + signo * a, b] as [number, number]); if (signo < 0) q.reverse(); const n = q.length, cen: [number, number] = [q.reduce((a, b) => a + b[0] / n, 0), q.reduce((a, b) => a + b[1] / n, 0)], P: V3[] = [pt(cen[0], cen[1], 1)], T: number[] = []; for (const f of [0.5, 0.97]) for (const [a, b] of q) P.push(pt(cen[0] + (a - cen[0]) * f, cen[1] + (b - cen[1]) * f, 1 - 0.6 * f * f)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j); } return { P, T }; };
  const cristales: { P: V3[]; T: number[] }[] = [], marcoDe = (l: [number, number][], ox: number, signo: number) => { if (s.aire) return; const q = l.map(([a, b]) => [ox + signo * a, b] as [number, number]); let P = q.map(([a, b]) => pt(a, b)), cerrado = true; if (s.medio) { const top = q.map((v, i) => ({ v, i })).filter(({ v }) => v[1] > -s.b * 0.12).sort((a, b) => a.v[0] - b.v[0]).map(({ v }) => pt(v[0], v[1])); P = top; cerrado = false; } o.barrido(P, P.map(() => N), cerrado, () => redondeada(s.r * k, (hondo / 2) * k, Math.min(s.r, hondo / 2) * 0.55 * k, 2), 0.6); };
  tinta(1); const mitad = s.mascara ? ([[Math.max(...B.map((v) => v[0])), 0]] as [number, number][]) : null;
  if (s.mascara) { const M: [number, number][] = [], n = 60; for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI, X = Math.cos(t), Y = Math.sin(t), px = Math.sign(X) * Math.abs(X) ** 0.6 * s.a, py = Math.sign(Y) * Math.abs(Y) ** 0.6 * s.b; M.push([px, py + (Y < 0 ? 0.62 * s.b * Math.exp(-((px / 13) ** 2)) : 0)]); } marcoDe(M, 0, 1); cristales.push(vidrio(M, 0, 1)); }
  else for (const q of [1, -1]) { marcoDe(B, q * cx, q); cristales.push(vidrio(B, q * cx, q)); }
  const borde = Math.max(...B.map((v) => v[0])), alto0 = s.mascara ? s.b * 0.35 : Math.max(...B.filter((v) => v[0] > borde * 0.86).map((v) => v[1])) * 0.75, dentro = -Math.min(...B.map((v) => v[0])), tubo = (P: V3[], r: number) => o.barrido(P, P.map(() => N), false, () => Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * 2 * Math.PI) * r * k, Math.sin((i / 8) * 2 * Math.PI) * r * k] as [number, number]));
  if (!s.mascara) { const x0 = cx - dentro, arco = (y0: number, alto: number, r: number) => tubo(Array.from({ length: 9 }, (_, i) => { const u = (i / 8) * 2 - 1; return pt(u * (x0 + 0.4), y0 + alto * (1 - u * u), 1.2 * (1 - u * u)); }), r); if (s.puente === 'recto') arco(s.b * 0.3, 0.6, Math.max(s.r * 0.9, 1.1)); else if (s.puente === 'doble') { arco(s.b * 0.62, 0.5, s.r * 0.85); arco(s.b * 0.12, 2.6, s.r * 0.85); } else arco(s.b * 0.14, 3, Math.max(0.8, s.r * 0.85));
    // Plaquetas que apoyan en la nariz
    for (const q of [1, -1]) o.esfera({ ...m, o: pt(q * (x0 * 0.92), -s.b * 0.22, -3.2) }, [1.1 * k, 2.6 * k, 1.5 * k], 8, 6); }
  // Patillas: de la bisagra a la oreja, por fuera de la sien, y bajan por detrás
  const pa = s.patilla ?? { alto: s.r * 1.6, grosor: 1.4 }; tinta(pa.t ?? 1); for (const q of [1, -1]) {
    const bx = q * ((s.mascara ? s.a : cx + borde) + s.r * 0.3), A = pt(bx, alto0, -hondo * 0.3), O = puntoDe(c, anclaCerca(c, q * 0.0745, 1.6765, 0.0414)), D = puntoDe(c, anclaCerca(c, q * 0.0705, 1.645, 0.022)), arriba = mas(mas(O.p, [q, 0, 0], 0.0012), [0, 1, 0], 0.0022), P: V3[] = [], Q: V3[] = []; let pista = -1;
    for (let i = 0; i <= 14; i++) { const u = i / 14, w = mezcla(A, arriba, u); w[0] += q * 0.0035 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u < 0.625 ? 1 : 0); if (i > 1 && i < 14) pista = afuera(e, w, pa.grosor * 0.5 * k + 0.0004, false, pista); P.push(w); }
    const fin = mas(mas(D.p, [q, 0, 0], 0.0016), [0, 0, -1], 0.002); for (let i = 1; i <= 5; i++) { const u = i / 5; P.push(mas(mezcla(arriba, fin, u), [0, 1, -0.5], 0.006 * Math.sin(Math.PI * u))); } for (let i = 1; i < P.length - 1; i++) Q.push(mezcla(P[i], mezcla(P[i - 1], P[i + 1], 0.5), 0.5)); const F = [P[0], ...Q, P[P.length - 1]];
    o.barrido(F, F.map((): V3 => [q, 0, 0]), false, (i) => redondeada((pa.alto / 2) * k * (i > 14 ? 0.72 : 1 - 0.25 * Math.min(1, i / 12)), (pa.grosor / 2) * k, (pa.grosor / 2) * 0.7 * k, 1), 0.6);
    tinta(1); if (!s.aire || s.cristal) o.esfera({ ...m, o: A }, [Math.max(1.1, s.r * 0.8) * k, Math.max(1.4, pa.alto * 0.5) * k, Math.max(1.4, hondo * 0.4) * k], 8, 6); tinta(pa.t ?? 1);
    if (s.brillos) { tinta('#f2f7ff'); for (let i = 0; i < s.brillos; i++) { const [a, b] = B[Math.round((0.04 + 0.11 * i) * B.length) % B.length]; o.gema({ ...m, o: pt(q * (cx + a), b, hondo / 2) }, s.r * 0.75 * k); } tinta(pa.t ?? 1); }
    if (s.cadena) { tinta(2); const a = mas(P[13], [q, 0, 0], 0.001), nuca = puntoDe(c, anclaCerca(c, 0, 1.5, -0.06)), fin = mas(nuca.p, nuca.n, 0.002), C = Array.from({ length: 15 }, (_, i): V3 => { const u = i / 14, w: V3 = mezcla(a, fin, u); w[1] -= 0.045 * Math.sin(Math.PI * u); w[0] += q * 0.02 * Math.sin(Math.PI * u); return w; }); for (let v = 0; v < 30; v++) for (let i = 1; i < 14; i++) { C[i] = mezcla(C[i], mezcla(C[i - 1], C[i + 1], 0.5), 0.6); C[i][1] -= 0.0012; let r = afuera(e, C[i], 0.0016, true); if (r >= 0 && e.c.pos[r * 3 + 1] > a[1] - 0.05) C[i][0] += q * 0.001; } o.hilar(C, C.map((): V3 => [q, 0, 0]), false, { de: 'cadena', r: 0.0009 * tam }); tinta(pa.t ?? 1); }
  }
  void mitad; if (s.cristal) { tinta(s.tono ?? 2); o.alfa = s.cristal; for (const { P, T } of cristales) o.malla(P, T, 0.3); o.alfa = null; } return m;
}

// ---------- Guantes ----------
export interface Guante { /** Hasta dónde sube: 0 la muñeca, 1 el codo, 1.6 cerca del hombro. */ hasta: number; /** Dónde empieza, en la misma medida (negativo: la mano). */ desde?: number; /** Cuánto cubre de cada dedo, de pulgar a meñique: 0 nada, 1 la última falange, 2 entero. */ dedos: number | number[]; aire?: number; /** Ribete de los bordes. */ vivo?: number; /** Agujero sobre los nudillos. */ nudillos?: boolean }
interface Corte { V: Int32Array; W: Float32Array; T: number[]; uv: number[]; bordes: number[][] }
const CORTES = new WeakMap<Cuerpo, Map<string, Corte>>();
/** Recorta la piel del brazo con bordes limpios. Se hace una sola vez por molde: después solo sigue al cuerpo. */
function cortar(c: Cuerpo, g: Guante, lado: number): Corte {
  let M = CORTES.get(c); if (!M) CORTES.set(c, (M = new Map())); const clave = JSON.stringify([g, lado]); let r = M.get(clave); if (r) return r;
  const l = lado ? 'r' : 'l', J = c.agarre.enBase(c), j = (n: string) => J.get(`${n}.${l}`)!, H = j('brazo1'), C = j('ante1'), W = j('mano'), B = c.base, S = new Float32Array(NB).fill(-1), U = new Float32Array(NB), A = new Float32Array(NB), id = c.agarre.nombres, cubre = (f: number) => (typeof g.dedos === 'number' ? g.dedos : g.dedos[f - 1]);
  const fa = unir(menos(C, W)), px = unir(cruz(fa, [0, 1, 0])), py = cruz(fa, px), la = largo(menos(C, W)); for (let v = 0; v < NB; v++) {
    if (B[v * 3] * (lado ? -1 : 1) < 0.15) continue; let br = 0; const F = [0, 0, 0, 0, 0, 0]; for (let k = v * 4; k < v * 4 + 4; k++) { const n = id[c.huesoI[k]], w = c.huesoW[k] / 255; if (!n.endsWith(`.${l}`)) continue; if (/^(brazo|ante|mano|dedo)/.test(n)) br += w; if (n.startsWith('dedo')) F[+n[4]] += w; } if (br < 0.3) continue;
    const p: V3 = [B[v * 3], B[v * 3 + 1], B[v * 3 + 2]], d = menos(p, W), t = por(d, fa) / la, u = unir(menos(H, C)), t2 = 1 + por(menos(p, C), u) / la, a = t > 0.98 ? Math.max(t, t2) : t; U[v] = a * la; A[v] = Math.atan2(por(d, py), por(d, px)); let s = Math.min(g.hasta - a, g.desde === undefined ? 9 : a - g.desde);
    let f = 0; for (let k = 1; k <= 5; k++) if (F[k] > F[f]) f = k; if (f && F[f] > 0.5) { const a1 = j(`dedo${f}1`), a3 = j(`dedo${f}3`), e = menos(a3, a1), q = por(menos(p, a1), e) / por(e, e); s = Math.min(s, (cubre(f) - q) * 0.3); }
    if (g.nudillos) { const n1 = mezcla(j('dedo31'), j('dedo41'), 0.5); s = Math.min(s, (largo(menos(p, mas(n1, unir(cruz(menos(j('dedo21'), j('dedo51')), menos(n1, W))), (lado ? 1 : -1) * 0.012))) - 0.013) * 8); } S[v] = s;
  }
  const V: number[] = [], P: number[] = [], T: number[] = [], uv: number[] = [], ya = new Map<number, number>(), vert = (a: number, b: number) => { const k = a === b ? a * 65536 + a : Math.min(a, b) * 65536 + Math.max(a, b); let i = ya.get(k); if (i === undefined) { i = V.length / 2; ya.set(k, i); const w = a === b ? 0 : S[a] / (S[a] - S[b]); V.push(a, b); P.push(w); uv.push((U[a] + (U[b] - U[a]) * w), A[a] * 0.034); } return i; }, segs = new Map<number, number>(), X = c.triForma;
  for (let t = 0; t < X.length; t += 3) { const q = [X[t], X[t + 1], X[t + 2]]; if (q.every((v) => S[v] <= 0)) continue; const pol: number[] = [], cor: number[] = []; for (let k = 0; k < 3; k++) { const a = q[k], b = q[(k + 1) % 3]; if (S[a] > 0) pol.push(vert(a, a)); if (S[a] > 0 !== S[b] > 0 && S[a] !== S[b]) { if (S[a] === -1 && S[b] > 0.2) { /* fuera de la zona: el borde queda en el vértice */ } const i = vert(a, b); pol.push(i); cor.push(S[a] > 0 ? i : -i - 1); } } for (let k = 1; k + 1 < pol.length; k++) T.push(pol[0], pol[k], pol[k + 1]); if (cor.length === 2) { const sal = cor.find((x) => x >= 0)!, ent = -cor.find((x) => x < 0)! - 1; segs.set(sal, ent); } }
  const bordes: number[][] = []; while (segs.size) { const [i0] = segs.keys(), f: number[] = []; let i: number | undefined = i0; while (i !== undefined && segs.has(i)) { f.push(i); const s: number = segs.get(i)!; segs.delete(i); i = s; } if (f.length > 5) bordes.push(f); }
  r = { V: Int32Array.from(V), W: Float32Array.from(P), T, uv, bordes }; if (M.size > 30) M.clear(); M.set(clave, r); return r;
}
export function guante(o: Obra, e: Entorno, g: Guante, lado: number, sobre: boolean, tinta: Tinte): V3 {
  const c = e.c, q = cortar(c, g, lado), P: V3[] = [], N: V3[] = [], h = (g.aire ?? 1.3) / 1000; for (let i = 0; i < q.W.length; i++) { const a = q.V[i * 2], b = q.V[i * 2 + 1], w = q.W[i], n: V3 = [0, 0, 0], p: V3 = [0, 0, 0], al = sobre ? e.alto[a] * (1 - w) + e.alto[b] * w : 0; for (let k = 0; k < 3; k++) { n[k] = c.normal[a * 3 + k] * (1 - w) + c.normal[b * 3 + k] * w; p[k] = c.pos[a * 3 + k] * (1 - w) + c.pos[b * 3 + k] * w; } P.push(mas(p, unir(n), h + al)); N.push(unir(n)); }
  tinta(1); o.malla(P, q.T, 0.2, q.uv); if (g.vivo) { tinta(2); for (const b of q.bordes) { let L = b.map((i) => P[i]); for (let v = 0; v < 2; v++) L = L.map((p, i) => mezcla(p, mezcla(L[(i + 1) % L.length], L[(i + L.length - 1) % L.length], 0.5), 0.5)); o.hilar(L, b.map((i) => N[i]), true, { de: 'tubo', r: g.vivo / 1000 }); } }
  return P.reduce((a, p) => mas(a, p, 1 / P.length), [0, 0, 0] as V3);
}

// ---------- Correas ----------
/** Tira que recorre el cuerpo por los puntos dados (del cuerpo base) y se tensa sobre la piel y la ropa. */
export interface Correa { p: V3[]; ancho: number; grosor: number; t?: 1 | 2; par?: boolean; cerrada?: boolean; libre?: boolean }
export function correa(o: Obra, e: Entorno, s: Correa, k: number, sobre: boolean, tinta: Tinte): void {
  for (const q of s.par ? [1, -1] : [1]) {
    const F = s.p.map((p) => { const { p: x, n, b } = puntoDe(e.c, anclaCerca(e.c, p[0] * q, p[1], p[2])), y = mas(x, n, (s.grosor / 2) * k); afuera(e, y, (s.grosor / 2) * k + 0.0006, sobre, b); return y; }), P: V3[] = [], fijo: boolean[] = [], n = F.length, tramos = s.cerrada ? n : n - 1;
    for (let i = 0; i < tramos; i++) { const a = F[i], b = F[(i + 1) % n], m = Math.max(2, Math.round(largo(menos(b, a)) / 0.012)); for (let j = 0; j < m; j++) { P.push(mezcla(a, b, j / m)); fijo.push(!j); } } if (!s.cerrada) { P.push(F[n - 1]); fijo.push(true); }
    const K = P.length, pista = P.map(() => -1); for (let v = 0; v < 70; v++) for (let i = 0; i < K; i++) { if (fijo[i] && (v < 40 || (!s.cerrada && (!i || i === K - 1)))) { continue; } const a = P[(i + K - 1) % K], b = P[(i + 1) % K]; if (!s.cerrada && (!i || i === K - 1)) continue; for (let d = 0; d < 3; d++) P[i][d] = P[i][d] * 0.15 + (a[d] + b[d]) * 0.425; pista[i] = afuera(e, P[i], (s.grosor / 2) * k + 0.0006, sobre, pista[i]); }
    let N = P.map((p, i): V3 => { const b = (pista[i] < 0 ? e.c.grilla.cercano(p[0], p[1], p[2], 0.2, -1) : pista[i]) * 3; return b < 0 ? [0, 0, 1] : [e.c.normal[b], e.c.normal[b + 1], e.c.normal[b + 2]]; }); for (let v = 0; v < 5; v++) N = N.map((x, i) => unir(mas(mas(x, N[(i + 1) % K]), N[(i + K - 1) % K]), x));
    tinta(s.t); o.hilar(P, N, !!s.cerrada, { de: 'cinta', ancho: s.ancho * k, grosor: s.grosor * k });
  }
}
/** Marco de lo que se lleva en una mano o en el antebrazo. */
export function enMano(e: Entorno, lado: number, como: 'puño' | 'colgado' | 'antebrazo', r: number): Marco {
  const h = e.c.agarre.puno(e.c, lado, r), o1 = h.o; if (como === 'puño') { return { o: o1, y: h.y, z: h.z, x: cruz(h.y, h.z) }; }
  if (como === 'colgado') { const o = o1, x0 = unir([h.y[0], 0, h.y[2]]), x: V3 = x0[2] < 0 ? [-x0[0], 0, -x0[2]] : x0; return { o, x, y: [0, 1, 0], z: cruz(x, [0, 1, 0]) }; }
  const o = mezcla(h.codo, h.muneca, 0.42), d = menos(h.muneca, h.codo), z = unir([d[0], 0, d[2]]); return { o, z, y: [0, 1, 0], x: cruz([0, 1, 0], z) };
}
const BRAZO = /^(brazo|ante|mano|dedo)/;
/** Medio ancho del antebrazo, con la manga, y altura de su lomo donde cuelga la manija. */
export function grosorBrazo(e: Entorno, m: Marco, lado: number): [number, number] { const c = e.c, l = lado ? '.r' : '.l'; let r = 0.02, y = 0; for (let v = 0; v < NB; v++) { const n = c.agarre.nombres[c.huesoI[v * 4]]; if (!n.startsWith('ante') || !n.endsWith(l)) continue; const h = e.alto[v], d: V3 = [c.pos[v * 3] + c.normal[v * 3] * h - m.o[0], c.pos[v * 3 + 1] + c.normal[v * 3 + 1] * h - m.o[1], c.pos[v * 3 + 2] + c.normal[v * 3 + 2] * h - m.o[2]]; const x = Math.abs(por(d, m.x)); if (Math.abs(por(d, m.z)) > 0.03) continue; r = Math.max(r, x); if (x < 0.012 && Math.abs(por(d, m.z)) < 0.018) y = Math.max(y, por(d, m.y)); } return [r, y]; }
/** Lo que cuelga de la mano no atraviesa el cuerpo ni la ropa: se corre hacia afuera dentro de la manija y, si no alcanza, se inclina. */
export function apartar(o: Obra, e: Entorno, m: Marco, lado: number, como: 'puño' | 'colgado' | 'antebrazo', corre: number): void {
  const s = lado ? -1 : 1, fuera0 = como === 'puño' ? ([s, 0, 0] as V3) : como === 'antebrazo' ? m.x : m.z, q = fuera0[0] * s < 0 ? -1 : 1, F = por0(fuera0, q), Y: V3 = como === 'puño' ? por0(m.y, m.y[1] < 0 ? -1 : 1) : [0, 1, 0], eje = unir(cruz(F, Y)), L: V3[] = [], I = [9, 9, 9], S = [-9, -9, -9];
  for (let i = 0; i < o.pos.length; i += 3) { const d: V3 = [o.pos[i] - m.o[0], o.pos[i + 1] - m.o[1], o.pos[i + 2] - m.o[2]], l: V3 = [por(d, F), por(d, Y), por(d, eje)]; if (l[1] > -0.045) continue; for (let k = 0; k < 3; k++) { I[k] = Math.min(I[k], l[k]); S[k] = Math.max(S[k], l[k]); } } if (I[0] > 8) return;
  const c = e.c, R = Math.hypot(I[1], S[2], I[2], S[0], I[0]) + 0.02, ponerP = (x: number, y: number, z: number) => { const d: V3 = [x - m.o[0], y - m.o[1], z - m.o[2]]; if (d[1] < 0.05 && por(d, d) < (R + 0.1) ** 2) L.push([por(d, F), por(d, Y), por(d, eje)]); };
  for (let v = 0; v < NB; v++) { if (BRAZO.test(c.agarre.nombres[c.huesoI[v * 4]])) continue; const h = e.alto[v]; ponerP(c.pos[v * 3] + c.normal[v * 3] * h, c.pos[v * 3 + 1] + c.normal[v * 3 + 1] * h, c.pos[v * 3 + 2] + c.normal[v * 3 + 2] * h); }
  for (const p of e.prendas) for (let v = 0; v < p.vista.length; v += 6) { const b = p.cerca[v / 3 | 0]; if (b >= 0 && BRAZO.test(c.agarre.nombres[c.huesoI[b * 4]])) continue; ponerP(p.vista[v], p.vista[v + 1], p.vista[v + 2]); }
  let ang = 0, x = 0; for (; ang <= 48; ang += 2) { const g = (ang * Math.PI) / 180, C = Math.cos(g), N = Math.sin(g); x = 0; for (const p of L) { /* el punto, visto desde el bolso ya inclinado */ const a = p[0] * C + p[1] * N, b = -p[0] * N + p[1] * C; if (b < I[1] || b > S[1] || p[2] < I[2] - 0.002 || p[2] > S[2] + 0.002 || a > S[0]) continue; x = Math.max(x, a - I[0] + 0.004); } if (x <= corre) break; }
  if (!ang && !x) return; x = Math.min(x, corre); const g = (ang * Math.PI) / 180, C = Math.cos(g), N = Math.sin(g), gira = (d: V3): V3 => { const a = por(d, F), b = por(d, Y), z = por(d, eje), u = a * C - b * N, w = a * N + b * C; return [F[0] * u + Y[0] * w + eje[0] * z, F[1] * u + Y[1] * w + eje[1] * z, F[2] * u + Y[2] * w + eje[2] * z]; };
  for (let i = 0; i < o.pos.length; i += 3) { const r = gira([o.pos[i] - m.o[0] + F[0] * x, o.pos[i + 1] - m.o[1] + F[1] * x, o.pos[i + 2] - m.o[2] + F[2] * x]), n = gira([o.normal[i], o.normal[i + 1], o.normal[i + 2]]); for (let k = 0; k < 3; k++) { o.pos[i + k] = m.o[k] + r[k]; o.normal[i + k] = n[k]; } }
}
const por0 = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
export type { Toma };
