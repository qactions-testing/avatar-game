/** Pelo atado: lleva los mechones por el cráneo hasta un punto y arma ahí la cola, la trenza o el rodete. También las trenzas cosidas. */
import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Atado, Hileras, Peinado } from './peinado.ts';
import { A, B, DA, DB, radar } from './sombrero.ts';
export type V3 = [number, number, number];
/** Mechón por armar: puntos, hacia dónde mira la cinta y cuánta luz recibe cada punto. */
export interface Traza { P: V3[]; N: V3[]; luz?: number[]; /** Raíz de la que toma color. */ de: number; tipo?: 0 | 1 | 2; /** Va de su propia raíz al nudo: sin esa raíz, no está. */ propia?: boolean; patron?: number; /** Ancho respecto de un mechón común. */ w?: number; bola?: boolean; /** Trenza o twist aunque el resto vaya suelto. */ cordon?: 'trenzas' | 'twists' | 'locs' }
/** Lo que se sabe de cada raíz: lugar en la cabeza de referencia y en la actual. */
export interface RaizViva { i: number; x: number; y: number; z: number; ang: number; sobre: number; fle: boolean; p: V3; azar: number; azar2: number }
/** Centro de una cola, trenza o hilera que cuelga. `base`: metros de `P` que van antes de lo que cuelga. */
export interface Cola { /** Lugar en `atados`; -1, las trenzas cosidas. */ atado: number; P: V3[]; S: number[]; base: number; /** Raíces que junta. */ toma: number[]; nudo: V3 }
export interface Taller { c: Cuerpo; p: Peinado; oy: number; cz: number; ky: number; kx: number; oyb: number; czb: number; patron: number; linea: (ang: number) => number; /** Saca un punto de la piel, la ropa y el piso, a `r` de distancia. */ fuera: (q: V3, r: number, estado: { pista: number; ropa: number }, sobre: number) => V3 | null; traza: (t: Traza) => void; /** Avisa por dónde va el centro de lo que cuelga, para poder cortarlo. */ cola?: (c: Cola) => void }

const sum = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], por = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], largo = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unir = (a: V3): V3 => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mezcla = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const lim = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), suave = (a: number, b: number, x: number) => { const t = a === b ? 0 : lim((x - a) / (b - a)); return t * t * (3 - 2 * t); }, G = Math.PI / 180, ORO = 2.39996;
const azar = (n: number) => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };
const rumbo = (giro: number, alto: number): V3 => [Math.sin(giro * G) * Math.cos(alto * G), Math.sin(alto * G), Math.cos(giro * G) * Math.cos(alto * G)];

/** Qué raíces toma un atado. */
export function toma(a: Atado, r: { x: number; y: number; z: number; ang: number; fle: boolean }, oyb: number, czb: number): boolean {
  if (r.fle && !a.flequillo) return false; if (a.toma === 'todo') return true; if (a.toma === 'arriba') return r.y > oyb + 0.052; if (a.toma === 'costados') return r.ang > 32 && r.ang < 100 && r.y < oyb + 0.1 && r.z > czb - 0.012; return r.z > czb + 0.018 && r.y > oyb + 0.05;
}
/** Franja de una raíz entre las trenzas cosidas: −1 a la derecha, 1 a la izquierda. Fuera de la zona, null. */
export function enHileras(h: Hileras, r: { x: number; y: number; z: number }, oyb: number, czb: number): boolean { if (h.dibujo === 'no') return false; const t = Math.abs(Math.atan2(r.x, r.y - oyb - 0.02)) / G; return h.zona === 'todo' || (h.zona === 'costados' ? t > 38 : h.zona === 'izquierda' ? r.x > 0 && t > 38 : r.z > czb - 0.008); }

interface Meta { a: Atado; giro: number; d: V3; /** Lugar del atado y hacia dónde apunta. */ T: V3; eje: V3; r: number; destino: (d0: V3, i: number) => { d: V3; hasta: V3 }; toma: number[] }

export function recoger(k: Taller, raices: RaizViva[]): void {
  const { c, p, oy, cz, ky, kx, oyb, czb } = k, O: V3 = [0, oy + 0.045 * ky, cz], B0 = c.base, T0 = c.triForma;
  // ---- Cráneo sin orejas, como radio en cada dirección ----
  const tri: number[] = []; for (let t = 0; t < T0.length; t += 3) { const v = T0[t]; if (v >= NB || T0[t + 1] >= NB || T0[t + 2] >= NB || !c.cabeza[v]) continue; const x = Math.abs(B0[v * 3]), y = B0[v * 3 + 1], z = B0[v * 3 + 2]; if (x > 0.0745 && y > oyb - 0.075 && y < oyb + 0.034 && z > czb - 0.05 && z < czb + 0.034) continue; tri.push(v, T0[t + 1], T0[t + 2]); }
  let S = radar({ pos: c.pos, tri }, O, oy - 0.16 * ky, true); for (let v = 0; v < 10; v++) { const n = S.slice(); for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const q = b * A + a; if (S[q]) continue; let s = 0, m = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = b + y; if (e < 0 || e >= B) continue; const w = S[e * A + ((a + x + A) % A)]; if (w) { s += w; m++; } } if (m) n[q] = s / m; } S = n; }
  const radio = (d: V3): number => { const f = Math.acos(Math.max(-1, Math.min(1, d[1]))) / DB - 0.5, g = Math.atan2(d[0], d[2]) / DA + A * 1.5 - 0.5, b0 = Math.max(0, Math.min(B - 1, Math.floor(f))), b1 = Math.min(B - 1, b0 + 1), a0 = Math.floor(g), u = g - a0, v = lim(f - b0), q = (b: number, a: number) => S[b * A + (a % A)] || 0.1; return (q(b0, a0) * (1 - u) + q(b0, a0 + 1) * u) * (1 - v) + (q(b1, a0) * (1 - u) + q(b1, a0 + 1) * u) * v; };
  const en = (d: V3, alza: number): V3 => sum(O, d, radio(d) + alza), normalDe = (d: V3): V3 => { const u = unir(cruz(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)), v = cruz(d, u), e = 0.09, a = en(unir(sum(d, u, e)), 0), b = en(unir(sum(d, u, -e)), 0), f = en(unir(sum(d, v, e)), 0), g = en(unir(sum(d, v, -e)), 0); const n = unir(cruz(sum(a, b, -1), sum(f, g, -1))); return por(n, d) < 0 ? [-n[0], -n[1], -n[2]] : n; };
  /** Por encima de la oreja, nunca a través. */
  const sorteaOreja = (d: V3): V3 => { const g = Math.abs(Math.atan2(d[0], d[2])) / G, e = Math.asin(Math.max(-1, Math.min(1, d[1]))) / G, w = suave(54, 74, g) * (1 - suave(103, 116, g)), m = -9 * w - 75 * (1 - w); return e >= m ? d : unir([d[0], Math.tan(m * G) * Math.hypot(d[0], d[2]), d[2]]); };
  /** Del borde del pelo para arriba: nada cruza la frente ni la mejilla. */
  const sorteaCara = (d: V3): V3 => { const g = Math.abs(Math.atan2(d[0], d[2])) / G; if (g > 74) return d; const m = (k.linea(g) + 0.003 - 0.045) / 0.088, h = Math.hypot(d[0], d[2]); return d[1] / (h || 1e-6) >= m ? d : unir([d[0], m * h, d[2]]); };
  const arco = (a: V3, b: V3, t: number): V3 => { const w = Math.acos(Math.max(-1, Math.min(1, por(a, b)))); if (w < 1e-3) return b; const s = Math.sin(w) || 1e-6; return unir([0, 1, 2].map((q) => (a[q] * Math.sin((1 - t) * w) + b[q] * Math.sin(t * w)) / s) as V3); };
  const pt = k.patron, rulo = pt >= 6, denso = 0.6 + p.fibra.densidad * 0.8, rx = p.raya * 0.05;

  // ---- Trenzas cosidas ----
  const filas: { D: V3[]; r: number; ps: number }[] = [], H = p.hileras; if (H.dibujo !== 'no') {
    const n = H.cantidad, paso = 2 / n, rr = Math.max(0.0042, Math.min(0.0125, (0.3 / n) * 0.27)), aTope = H.dibujo === 'arriba' && p.atados.length > 0, tope = aTope ? p.atados[0] : null;
    for (let i = 0; i < n; i++) {
      const ps = (i + 0.5) * paso - 1, corre = H.dibujo === 'costado' ? -38 : 0; if (H.zona === 'costados' && Math.abs(ps) < 0.42) continue; if (H.zona === 'izquierda' && ps < 0.42) continue;
      const nace = (g: number): V3 => { const h = k.linea(Math.abs(g)) + 0.004; return unir([Math.sin(g * G) * 0.078 * kx, h * ky - 0.045 * ky, Math.cos(g * G) * 0.092]); };
      let a: V3, m: V3, b: V3; if (tope) { const g = -180 + (360 * (i + 0.5)) / n; a = nace(((g + 540) % 360) - 180); b = rumbo(tope.par && g < 0 ? -tope.giro : tope.giro, tope.alto); m = arco(a, b, 0.5); }
      else { const g = ((ps * 92 + corre + 540) % 360) - 180, f = Math.sign(ps || 1) * (180 - Math.abs(ps) * 66) + corre; a = nace(g); b = nace(((f + 540) % 360) - 180); b = unir([b[0], b[1] + 0.02, b[2]]); m = unir([Math.sin(ps * 74 * G), Math.cos(ps * 74 * G), -0.12]); if (corre) m = unir([m[0] * Math.cos(corre * G) + m[2] * Math.sin(corre * G), m[1], m[2] * Math.cos(corre * G) - m[0] * Math.sin(corre * G)]); }
      const D: V3[] = [], Q = 46; for (let q = 0; q <= Q; q++) { const t = q / Q; if (H.zona === 'adelante' && t > 0.52) break; let d = t < 0.5 ? arco(a, m, t * 2) : arco(m, b, t * 2 - 1); const e = arco(arco(a, m, t), arco(m, b, t), t); d = unir(mezcla(d, e, 0.55)); if (H.dibujo === 'zigzag') { const s = cruz(d, unir(sum(b, a, -1))); d = unir(sum(d, unir(s), Math.asin(Math.sin(t * 22)) * 0.07 * suave(0, 0.1, t))); } D.push(sorteaOreja(d)); } filas.push({ D, r: rr, ps });
    }
  }
  /** Fila más cercana a una dirección: cuál, en qué punto y si está cerca de la división. */
  const fila = (d: V3) => { let m = -2, m2 = -2, f = -1, at = 0; filas.forEach((l, i) => { let x = -2, y = 0; for (let q = 0; q < l.D.length; q++) { const w = por(l.D[q], d); if (w > x) { x = w; y = q; } } if (x > m) { m2 = m; m = x; f = i; at = y; } else if (x > m2) m2 = x; }); const a = Math.acos(Math.min(1, m)), b = Math.acos(Math.max(-1, Math.min(1, m2))); return { f, at, a, borde: b - a }; };

  // ---- Atados ----
  const metas: Meta[] = []; for (const a of p.atados) for (const lado of a.par ? [1, -1] : [1]) {
    const giro = a.giro * lado, d = rumbo(giro, a.alto), r = 0.0065 + a.tam * 0.0085, n = normalDe(d), T = en(d, r * 0.75), eje = unir([n[0], n[1] + (a.forma === 'cola' && a.alto > 15 ? 0.35 : 0), n[2]]);
    let destino: Meta['destino'] = () => ({ d, hasta: T });
    if (a.forma === 'banana') destino = (d0) => { const e = Math.max(a.alto - 34, Math.min(a.alto + 26, Math.asin(d0[1]) / G * 0.8 + 6)), q = rumbo(giro, e); return { d: q, hasta: en(q, 0.012 + a.tam * 0.01) }; };
    if (a.forma === 'corona') { const aro = aroDe(a); destino = (d0) => { let m = -2, q = d0; for (const x of aro) { const w = por(x, d0); if (w > m) { m = w; q = x; } } return { d: q, hasta: en(q, 0.006) }; }; }
    if (a.forma === 'rizos') { const l = nido(a, d); destino = (d0) => { let m = -2, q = d; for (const x of l) { const w = por(x, d0); if (w > m) { m = w; q = x; } } return { d: q, hasta: en(q, 0.004) }; }; }
    metas.push({ a, giro, d, T, eje, r, destino, toma: [] });
  }
  function aroDe(a: Atado): V3[] { const ab = 90 - a.alto * 0.55, eje = rumbo(180, 62), u: V3 = [1, 0, 0], v = cruz(eje, u); return Array.from({ length: 121 }, (_, i) => { const g = (i / 120) * 2 * Math.PI; return sorteaOreja(unir(sum(sum([eje[0] * Math.cos(ab * G), eje[1] * Math.cos(ab * G), eje[2] * Math.cos(ab * G)], u, Math.sin(ab * G) * Math.cos(g)), v, Math.sin(ab * G) * Math.sin(g)))); }); }
  function nido(a: Atado, d: V3): V3[] { const u = unir(cruz([0, 1, 0], d)), v = cruz(d, u), n = 11 + Math.round(a.tam * 7), R = 0.34 + a.tam * 0.28; return Array.from({ length: n }, (_, i) => { const r = R * Math.sqrt((i + 0.3) / n), g = i * ORO; return unir(sum(sum(d, u, Math.cos(g) * r), v, Math.sin(g) * r * 1.05)); }); }

  /** De la raíz al destino, pegado al cráneo. */
  const llevar = (r: RaizViva, d1: V3, hasta: V3, vol: number, tejida: Traza['cordon'], w: number, lejos = 1): void => {
    const d0 = unir(sum(r.p, O, -1)), w0 = Math.acos(Math.max(-1, Math.min(1, por(d0, d1)))), n = Math.max(4, Math.min(34, Math.ceil((w0 * 0.1) / 0.0075))), P: V3[] = [], N: V3[] = [], luz: number[] = [], r0 = largo(sum(r.p, O, -1)) - radio(d0), capa = (0.0022 + 0.0042 * lim(w0 / 1.6) + r.azar * 0.0028) * lejos;
    // De la nuca a un punto de adelante se va por arriba, no por debajo de la oreja
    const pasa = suave(1.1, 1.7, w0), medio = pasa ? unir(mezcla(arco(d0, d1, 0.5), [d0[0] * 0.25, 0.25 + 0.6 * lim(d0[1] + d1[1] + 0.6), -0.85], pasa)) : d1, rodeo = (t: number): V3 => (pasa ? arco(arco(d0, medio, t), arco(medio, d1, t), t) : arco(d0, d1, t));
    let D = Array.from({ length: n + 1 }, (_, i) => (i ? sorteaCara(sorteaOreja(rodeo(i / n))) : d0)); for (let v = 0; v < 8; v++) D = D.map((d, i) => (i && i < n ? unir(sum(sum(d, D[i - 1], 0.6), D[i + 1], 0.6)) : d));
    for (let i = 0; i <= n; i++) { const t = i / n, d = D[i], alza = (r0 - 0.0005) * (1 - t) ** 3 + capa * suave(0, 0.22, t) + vol * 0.03 * Math.sin(Math.PI * Math.pow(t, 0.75)) * lim(w0 / 0.8) * suave(-0.35, 0.35, d[1]); let q = en(d, alza + 0.0009); const cerca = suave(0.55, 1, t) * (w0 < 0.4 ? 1 : suave(0.42, 0, (1 - t) * w0)); q = mezcla(q, hasta, cerca * (i === n ? 1 : 0.82)); P.push(q); N.push(d); luz.push(1 - 0.35 * suave(0.75, 1, t)); }
    k.traza({ P, N, luz, de: r.i, propia: true, tipo: tejida ? 2 : 0, patron: Math.min(pt, 2), w, cordon: tejida });
  };
  const cordon: Traza['cordon'] = p.tejido === 'suelto' ? undefined : p.tejido;
  for (const r of raices) {
    const d0 = unir(sum(r.p, O, -1)); if (filas.length && enHileras(H, r, oyb, czb)) { const f = fila(d0); if (f.f < 0 || f.borde < (filas.length > 4 ? 0.12 : 0.05) || f.a > 1.1) continue; const D = filas[f.f].D, q = D[Math.min(D.length - 1, f.at + 2)]; llevar(r, q, en(q, filas[f.f].r * 0.55), 0, undefined, 0.62, 0.35); continue; }
    let m = -9, z: Meta | null = null, m2 = -9; for (const q of metas) if (toma(q.a, r, oyb, czb)) { if (q.a.par && Math.abs(q.giro) > 1 && q.a.forma !== 'nudo' && r.x > rx !== q.giro > 0) continue; const w = por(q.d, d0); if (w > m) { m2 = m; m = w; z = q; } else if (w > m2) m2 = w; } if (!z) continue;
    if (z.a.forma === 'nudo' && Math.acos(Math.max(-1, m2)) - Math.acos(Math.min(1, m)) < 0.06) { z.toma.push(r.i); continue; }
    z.toma.push(r.i); const q = z.destino(d0, r.i), u = unir(sum(d0, q.d, -por(d0, q.d))), punto = z.a.forma === 'banana' || z.a.forma === 'corona' || z.a.forma === 'rizos' ? q.hasta : sum(q.hasta, u, z.r * (0.35 + 0.5 * r.azar)); llevar(r, q.d, punto, z.a.volumen, cordon, 1);
  }

  // ---- Formas ----
  /** Recorrido del centro: sale por el eje, cae y descansa sobre el cuerpo. */
  const caida = (T: V3, eje: V3, L: number, ro: (u: number) => number, peso: number, sobre: number, paso = 0.0105): { P: V3[]; N: V3[] } => {
    const n = Math.max(6, Math.min(170, Math.ceil(L / paso))), h = L / n, P: V3[] = [], N: V3[] = [], e = { pista: -1, ropa: -1 }; let q: V3 = [...T], d: V3 = [...eje], a: V3 = unir([eje[0], 0.2, eje[2]]); for (let i = 0; i <= n; i++) {
      P.push(q); N.push(a); if (i === n) break; const s = i * h; d = unir([d[0] * 0.985, d[1] - (h / 0.0125) * (0.07 + Math.min(1, s / 0.07) * 0.24) * peso, d[2] * 0.985]); q = sum(q, d, h); const x = k.fuera(q, ro(s / L), e, sobre * suave(0.01, 0.06, s)); if (x) { const v = por(d, x); if (v < 0) d = unir(sum(d, x, -v)); a = unir(sum(a, x, 0.6)); if (x[1] > 0.5 && q[1] < oy - 0.12) d = unir([d[0] * 0.6, d[1], d[2] + (q[2] < cz ? -0.35 : 0.35)]); } else { const t: V3 = d, y: V3 = [q[0], 0.05, q[2] - cz]; a = unir(sum(a, unir(sum(y, t, -por(y, t))), 0.15)); }
    }
    return { P, N };
  };
  /** Marco a lo largo de un recorrido: costado y hacia afuera. */
  const marco = (P: V3[], N: V3[]) => { const U: V3[] = [], V: V3[] = []; for (let i = 0; i < P.length; i++) { const t = unir(sum(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)); let u = cruz(t, N[i]); if (largo(u) < 0.1) u = U[i - 1] ?? [1, 0, 0]; u = unir(u); if (i) u = unir(mezcla(U[i - 1], por(u, U[i - 1]) < 0 ? [-u[0], -u[1], -u[2]] : u, 0.35)); u = unir(sum(u, t, -por(u, t))); U.push(u); V.push(unir(cruz(u, t))); if (por(V[i], N[i]) < 0) V[i] = [-V[i][0], -V[i][1], -V[i][2]]; } return { U, V }; };
  const largos = (P: V3[]) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + largo(sum(P[i], P[i - 1], -1))); return S; };
  const muestra = (P: V3[], S: number[], s: number): V3 => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; return mezcla(P[i - 1], P[i], lim((s - S[i - 1]) / (S[i] - S[i - 1] || 1))); };
  /** Trenza o cuerda sobre un recorrido. `ro`: medio ancho a lo largo; `cola`: metros sueltos al final. */
  const tejer = (P0: V3[], N0: V3[], ro: (u: number) => number, modo: 'trenza' | 'cuerda' | 'espiga', de: number[], cola: number, semilla: number, plana = 1): void => {
    const S = largos(P0), L = S[S.length - 1], de1 = (i: number) => de[Math.floor(azar(i + semilla) * de.length)] ?? 0;
    if (modo === 'espiga') {
      const { U, V } = marco(P0, N0), at = (s: number, x: number, y: number): [V3, V3] => { const u = muestra(U, S, s), v = muestra(V, S, s), r = ro(s / L), q = 1 - 0.75 * suave(L - cola, L, s); return [sum(sum(muestra(P0, S, s), u, x * r * q), v, y * r * 0.62 * q), unir(sum([u[0] * x, u[1] * x, u[2] * x], v, y * 1.3 + 0.001))]; };
      const pasos = Math.ceil((L - cola) / 0.0062), F = [0, 1, 2, 3, 4, 5, 6, 7]; for (let i = 0; i < pasos; i++) for (const cara of [1, -1]) { const l = i % 2 ? 1 : -1, s0 = (i / pasos) * (L - cola); const P: V3[] = [], N: V3[] = [], luz: number[] = []; for (const j of F) { const t = j / 7, x = l * (1 - t * 1.12), y = cara * Math.sqrt(Math.max(0, 1 - x * x * 0.96)) * (1 - 0.28 * suave(0.6, 1, t)); const [q, m] = at(Math.min(L - cola * 0.6, s0 + t * 0.03), x, y); P.push(q); N.push(m); luz.push(1 - 0.5 * suave(0.55, 1, t) - 0.2 * suave(0.2, 0, t)); } k.traza({ P, N, luz, de: de1(i), tipo: 0, patron: 0, w: 0.95 }); }
      // Alma: sin ella se ve a través del cruce
      for (let i = 0; i < 6; i++) { const P: V3[] = [], N: V3[] = [], luz: number[] = [], g = (i / 6) * 6.283, m = Math.max(8, Math.ceil((L - cola) / 0.008)); for (let j = 0; j <= m; j++) { const [q, n] = at((j / m) * (L - cola * 0.8), Math.cos(g) * 0.42, Math.sin(g) * 0.42); P.push(q); N.push(n); luz.push(0.6); } k.traza({ P, N, luz, de: de1(i + 700), tipo: 0, patron: 0, w: 1.1 }); }
      for (let i = 0; i < 12; i++) { const P: V3[] = [], N: V3[] = [], g = i * ORO; for (let j = 0; j < 8; j++) { const t = j / 7, [q, m] = at(L - cola * 1.2 + t * cola * 1.2, Math.cos(g) * (0.7 + t), Math.sin(g) * (0.7 + t)); P.push(q); N.push(m); } k.traza({ P, N, de: de1(i + 900), tipo: 0, patron: 0 }); } return;
    }
    const cabos = modo === 'trenza' ? 3 : 2, r0 = ro(0.3), PE = modo === 'trenza' ? r0 * 5.6 : r0 * 6.5, m = Math.min(195, Math.max(12, Math.ceil(L / Math.max(PE / 15, L / 195)))), P1: V3[] = [], N1: V3[] = []; for (let i = 0; i <= m; i++) { P1.push(muestra(P0, S, (i / m) * L)); N1.push(muestra(N0, S, (i / m) * L)); } const { U, V } = marco(P1, N1);
    const cintas = Math.max(5, Math.min(8, Math.round((r0 * 0.56 * 6.28) / 0.0062))); for (let e = 0; e < cabos; e++) for (let j = 0; j < cintas; j++) {
      const P: V3[] = [], N: V3[] = [], luz: number[] = [], g = (j / cintas) * 6.283 + e, g2 = (e * cintas + j) * ORO; for (let i = 0; i <= m; i++) { const s = (i / m) * L, r = ro(s / L), f = (s / PE) * 6.283 + (e * 6.283) / cabos, fin = cola ? suave(L - cola, L - cola * 0.45, s) : 0, x = modo === 'trenza' ? Math.sin(f) * r * 0.62 : Math.cos(f) * r * 0.5, y = (modo === 'trenza' ? Math.sin(2 * f) * r * 0.3 : Math.sin(f) * r * 0.5) * plana, rt = r * (modo === 'trenza' ? 0.5 : 0.55), ca = Math.cos(g), sa = Math.sin(g), ap = suave(L - cola * 0.7, L, s); let a = x + ca * rt, b = y + sa * rt * plana; const nx = ca, ny = sa; a += (Math.cos(g2) * r * (0.28 + 0.5 * ap) - a) * fin; b += (Math.sin(g2) * r * (0.28 + 0.5 * ap) - b) * fin; P.push(sum(sum(P1[i], U[i], a), V[i], b)); N.push(unir(sum([U[i][0] * nx, U[i][1] * nx, U[i][2] * nx], V[i], ny + 0.15))); luz.push(modo === 'trenza' ? 0.62 + 0.38 * lim(0.55 + (y / (r * 0.3 * plana)) * 0.5 + sa * 0.25) : 0.68 + 0.32 * lim(0.5 + sa * 0.3 + Math.sin(f) * 0.45)); }
      k.traza({ P, N, luz, de: de1(e * 20 + j), tipo: 0, patron: 0, w: 0.95 });
    }
  };
  /** Mechón enroscado: vueltas que suben y se achican. */
  const espiral = (C: V3, eje: V3, R0: number, R1: number, alto: number, vueltas: number, fase: number, abre = 1): { P: V3[]; N: V3[] } => { const u = unir(cruz(Math.abs(eje[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], eje)), v = cruz(eje, u), n = Math.ceil(vueltas * 22), P: V3[] = [], N: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, g = fase + t * vueltas * 6.283, r = R0 + (R1 - R0) * Math.pow(t, abre); const e: V3 = sum([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], v, Math.sin(g)); P.push(sum(sum(C, e, r), eje, alto * t)); N.push(unir(sum(e, eje, 0.6))); } return { P, N }; };
  const aro = (T: V3, eje: V3, r: number, de: number[], sem: number): void => { for (let j = 0; j < 4; j++) { const { P, N } = espiral(sum(T, eje, -0.003 + j * 0.0035), eje, r, r, 0, 1.08, sem + j); k.traza({ P, N, luz: P.map(() => 0.7), de: de[j * 7 % (de.length || 1)] ?? 0, tipo: 0, patron: 0, w: 0.62 }); } };

  metas.forEach((z, iz) => {
    const { a, T, eje, r } = z, de = z.toma.length ? z.toma : raices.length ? [raices[0].i] : []; if (!de.length) return; const sem = iz * 50 + 7, media = a.toma !== 'todo', sobre = media ? 0.016 : 0.004, toma1 = (i: number) => de[Math.floor(azar(i + sem) * de.length)], des = a.despeinado; if (!z.toma.length && !filas.length) return;
    if (a.forma === 'cola' || a.forma === 'trenza' || a.forma === 'cuerda' || a.forma === 'espiga') {
      const L = Math.max(0.05, a.largo), sale = unir(sum(eje, [0, a.alto > 28 && !a.par ? 0.15 : a.alto > 28 ? -0.25 : a.alto > 5 ? -0.4 : -1.1, 0])), ini = sum(T, eje, 0.004); aro(ini, eje, r * 1.12, de, sem); const avisar = (P: V3[]) => k.cola?.({ atado: p.atados.indexOf(a), P, S: largos(P), base: 0, toma: z.toma, nudo: T });
      if (a.forma !== 'cola') { const rt = 0.011 + a.tam * 0.013, ro = (u: number) => rt * (0.62 + 0.38 * suave(0, 0.12, u)) * (1 - 0.45 * suave(0.3, 1, u)) * (1 + des * 0.35), C = caida(ini, sale, L, (u) => ro(u) * 0.95, 0.9, sobre); avisar(C.P); tejer(C.P, C.N, ro, a.forma, de, Math.min(0.055, L * 0.22), sem); const e = Math.max(1, C.P.length - 1 - Math.round((Math.min(0.055, L * 0.22) * 0.75) / (L / (C.P.length - 1)))); aro(C.P[e], unir(sum(C.P[e], C.P[e - 1], -1)), ro(0.9) * 0.55, de, sem + 3); return; }
      if (cordon) { avisar(caida(ini, sale, L, () => 0.006 + r * 0.6, 1.15, sobre).P); const n = Math.round(Math.min(64, 26 + de.length * 0.16)), R = r * 2.1; for (let i = 0; i < n; i++) { const g = i * ORO, q = Math.sqrt((i + 0.5) / n), u = unir(cruz([0, 1, 0.01], eje)), v = cruz(eje, u), o = sum(sum(ini, u, Math.cos(g) * q * r), v, Math.sin(g) * q * r), C = caida(o, unir(sum(sum(sale, u, Math.cos(g) * q * 0.22), v, Math.sin(g) * q * 0.2)), L * (0.86 + azar(i + sem) * 0.14), () => 0.006 + q * R * 0.3, 1.15, sobre + 0.005 * azar(i)); k.traza({ P: C.P, N: C.N, de: toma1(i), tipo: 2, cordon }); } return; }
      const PT = [1, 1.02, 1.05, 1.15, 1.25, 1.35, 1.5, 1.6, 1.75, 2.1, 2.4, 2.6][pt], R = (0.011 + a.tam * 0.016) * PT * (0.72 + p.fibra.densidad * 0.45), ro = (u: number) => R * (0.4 + 0.6 * suave(0, 0.22, u)) * (1 - 0.5 * suave(0.4, 1, u)), peso = [1, 1, 0.98, 0.94, 0.9, 0.86, 0.78, 0.7, 0.62, 0.5, 0.42, 0.36][pt], C = caida(ini, sale, L, (u) => ro(u) * 0.55 + 0.003, peso * (a.par && a.alto > 5 ? 1.8 : 1.3), sobre), M = marco(C.P, C.N), n = (avisar(C.P), Math.round)((rulo ? 95 : 105) * denso * (0.75 + a.tam * 0.6)), Sc = largos(C.P);
      for (let i = 0; i < n; i++) {
        const g = i * ORO, q = Math.sqrt((i + 0.5) / n), corte = L * (1 - (0.04 + p.puntas.desfilado * 0.3) * azar(i * 3 + sem) * (0.4 + 0.6 * q) - 0.05 * p.puntas.desfilado * q - (rulo ? 0.16 * azar(i * 5 + sem) : 0)), P: V3[] = [], N: V3[] = [], luz: number[] = [], e = { pista: -1, ropa: -1 }, on = azar(i * 7 + sem) * 6.28, f1 = 1 + (azar(i * 11 + sem) - 0.5) * 0.5; for (let j = 0; j < C.P.length; j++) {
          if (Sc[j] > corte) break; const u = Sc[j] / L, R1 = (ro(u) * f1 + des * 0.012 * u) * q, ab = 1 + 0.35 * u * (rulo ? 1.2 : 0.4), x: V3 = sum(sum(C.P[j], M.U[j], Math.cos(g) * R1 * ab + Math.sin(Sc[j] * 21 + on) * 0.0022 * u), M.V[j], Math.sin(g) * R1 * 0.72); if (j > 2) k.fuera(x, 0.0035 + 0.0045 * azar(i * 13 + sem), e, sobre * 0.8 * suave(0.01, 0.06, Sc[j]));
          P.push(x); const m = unir(sum(sum([0, 0, 0], M.U[j], Math.cos(g)), M.V[j], Math.sin(g) * 1.1 + 0.35)); N.push(m); luz.push((0.66 + 0.34 * lim(q * 1.25)) * (0.72 + 0.28 * suave(0, 0.03, Sc[j]))); }
        if (P.length > 2) k.traza({ P, N, luz, de: toma1(i), patron: pt, w: 1.12 });
      } return;
    }
    const Rb = 0.025 + a.tam * 0.032;
    if (a.forma === 'rodete') {
      const R2 = Rb * 0.56, R1 = Rb * 0.5, C = sum(T, eje, R2 * 0.95 - r * 0.6), u = unir(cruz(Math.abs(eje[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], eje)), v = cruz(eje, u), n = Math.round((64 + a.tam * 46) * (0.8 + denso * 0.3) * (cordon ? 0.42 : 1)), giro = iz % 2 ? -1 : 1, tw = 0.85; for (let i = 0; i < n; i++) {
        const t0 = azar(i * 3 + sem) * 6.283, f0 = i * ORO, vuelta = 2.6 + azar(i * 5 + sem) * 2.6, m = 26, P: V3[] = [], N: V3[] = [], luz: number[] = [], ex = (azar(i * 7 + sem) - 0.5) * 0.1 + (azar(i * 9 + sem) < des * 0.45 ? des * 0.32 * azar(i * 11 + sem) : 0), suelta = azar(i * 13 + sem) < (des - 0.15) * 0.3 ? 0.018 * des + 0.012 : 0; for (let j = 0; j <= m; j++) { const t = j / m, g = t0 + giro * t * vuelta, f = f0 + giro * tw * (g - t0) + Math.sin(g * 2 + i) * des * 0.35, lomo = 1 + 0.06 * Math.cos(2 * (f - giro * tw * g)) + ex * Math.sin(Math.PI * t) + des * 0.12 * Math.sin(g * 3 + sem), cf = Math.cos(f), sf = Math.sin(f), e = sum([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], v, Math.sin(g)), q = suelta * suave(0.7, 1, t); P.push(sum(sum(C, e, R1 + R2 * lomo * cf + q * 0.8), eje, R2 * 1.2 * lomo * sf + q * 0.5)); N.push(unir(sum([e[0] * cf, e[1] * cf, e[2] * cf], eje, sf))); luz.push(0.6 + 0.4 * lim(0.35 + 0.5 * sf + 0.45 * cf + 0.2 * Math.cos(2 * (f - giro * tw * g)))); }
        k.traza({ P, N, luz, de: toma1(i), tipo: cordon ? 2 : 0, patron: rulo ? 2 : Math.min(pt, 1), w: 1, cordon });
      } return;
    }
    if (a.forma === 'rodeteTrenzado') { const ra = Rb * 0.36, E = espiral(sum(T, eje, Rb * 0.82), eje, ra * 0.5, Rb * 0.95, -Rb * 0.72, 2.3, sem, 0.72); tejer(E.P, E.N.map((n, i) => unir(sum(n, eje, 1.4 - i / E.P.length))), () => ra * (1 + des * 0.2), 'trenza', de, 0, sem); return; }
    if (a.forma === 'nudo') { const R = 0.0085 + a.tam * 0.0135, ra = R * 0.52, E = espiral(sum(T, eje, -r * 0.5), eje, R, R * 0.12, R * 2.1, 3.1, sem, 1.15); tejer(E.P, E.N, (u) => ra * (1 - 0.3 * u), 'cuerda', de, 0, sem); return; }
    if (a.forma === 'pompon') { const R = (Rb + 0.012) * 1.25, C = sum(T, eje, R * 0.45), n = Math.round(150 + a.tam * 130); aro(T, eje, r * 1.2, de, sem); for (let i = 0; i < n; i++) { const y = 1 - (i / n) * 1.55, g = i * ORO, u = unir(cruz(Math.abs(eje[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], eje)), v = cruz(eje, u), h = Math.sqrt(1 - y * y), d = sum(sum([eje[0] * y, eje[1] * y, eje[2] * y], u, Math.cos(g) * h), v, Math.sin(g) * h), R1 = R * (0.9 + azar(i + sem) * 0.16 + des * 0.2 * azar(i * 3)), P: V3[] = [], N: V3[] = [], e = { pista: -1, ropa: -1 }; for (let j = 0; j <= 7; j++) { const t = j / 7, q = sum(mezcla(T, C, suave(0, 0.6, t)), d, R1 * t); q[1] -= (pt < 6 ? 0.02 : 0) * t * t; if (j > 1) k.fuera(q, 0.003, e, 0); P.push(q); N.push(d); } k.traza({ P, N, luz: P.map((_, j) => 0.6 + 0.06 * j), de: toma1(i), patron: pt, bola: rulo, tipo: rulo ? 1 : 0, w: 1.1 }); } return; }
    if (a.forma === 'banana') {
      const n = 76, an = 0.02 + a.tam * 0.016, ho = 0.024 + a.tam * 0.02; for (let i = 0; i < n; i++) { const t0 = (i + 0.5) / n, P: V3[] = [], N: V3[] = [], luz: number[] = [], capa = 0.86 + 0.14 * azar(i + sem) + des * 0.18 * azar(i * 3 + sem); for (let j = 0; j <= 20; j++) { const t = j / 20, g = -0.35 + t * 3.75, e = a.alto - 36 + t0 * 64 + t * 9, d = rumbo(z.giro, e), nn = normalDe(d), u = unir(cruz([0, 1, 0], d)), punta = Math.sqrt(Math.max(0.06, Math.sin(Math.PI * (0.12 + 0.87 * t0)))), q = sum(sum(en(d, 0.001 + ho * 0.2), u, Math.cos(g) * an * punta * capa * (t > 0.8 ? 1 - (t - 0.8) * 2.2 : 1)), nn, Math.sin(g) * ho * punta * capa + (t > 0.8 ? -(t - 0.8) * 0.012 : 0)); P.push(q); N.push(unir(sum([u[0] * Math.cos(g), u[1] * Math.cos(g), u[2] * Math.cos(g)], nn, Math.sin(g) + 0.1))); luz.push(0.62 + 0.38 * suave(0, 0.4, t) - 0.4 * suave(0.8, 1, t)); } k.traza({ P, N, luz, de: toma1(i), tipo: 0, patron: Math.min(pt, 1), w: 1.05 }); }
      // Puntas que asoman arriba
      if (des > 0.15) for (let i = 0; i < 14 * des; i++) { const d = rumbo(z.giro + (azar(i + 5) - 0.5) * 16, a.alto + 27), nn = normalDe(d), P: V3[] = [], N: V3[] = []; for (let j = 0; j <= 8; j++) { const t = j / 8; P.push(sum(sum(en(d, 0.008), nn, t * 0.03), unir([(azar(i) - 0.5) * 2, 0.6, (azar(i * 3) - 0.5) * 2]), t * t * 0.03)); N.push(nn); } k.traza({ P, N, de: toma1(i), tipo: 0, patron: 1 }); } return;
    }
    if (a.forma === 'corona') { const l = aroDe(a), ra = 0.0125 + a.tam * 0.009, P = l.map((d) => en(d, ra * 0.62)); tejer(P, l.map(normalDe), () => ra * (1 + des * 0.25), 'trenza', de, 0, sem); return; }
    if (a.forma === 'rizos') nido(a, z.d).forEach((d, i) => { const nn = normalDe(d), g = azar(i + sem) * 6.283, u0 = unir(cruz([0, 1, 0.02], nn)), v0 = cruz(nn, u0), e1: V3 = sum([u0[0] * Math.cos(g), u0[1] * Math.cos(g), u0[2] * Math.cos(g)], v0, Math.sin(g)), e2 = cruz(nn, e1), R = 0.0105 + a.tam * 0.006 + azar(i * 3 + sem) * 0.004, C = en(d, R * 0.72 + 0.006 * azar(i * 9)); for (let j = 0; j < 9; j++) { const x = (j / 8 - 0.5) * R * 1.9, r1 = R * (1 - 0.18 * Math.abs(j / 4 - 1)), P: V3[] = [], N: V3[] = [], luz: number[] = []; for (let q = 0; q <= 26; q++) { const t = q / 26, f = t * 9 + j * 0.08 + i, rr = r1 * (1 - 0.42 * t), m: V3 = sum([nn[0] * Math.sin(f), nn[1] * Math.sin(f), nn[2] * Math.sin(f)], e2, Math.cos(f)); P.push(sum(sum(C, e1, x + t * 0.004), m, rr)); N.push(m); luz.push(0.98 - 0.45 * t); } k.traza({ P, N, luz, de: toma1(i * 9 + j), tipo: 0, patron: 0, w: 0.95 }); } });
  });

  // ---- Mechones sueltos junto a la cara ----
  if (p.sueltos > 0) for (const l of [1, -1]) { const g = raices.filter((r) => r.x * l > 0 && r.ang > 34 && r.ang < 66 && r.sobre < 0.016).sort((a, b) => a.ang - b.ang); if (!g.length) continue; const n = 1 + Math.round(p.sueltos * 2); for (let j = 0; j < n; j++) {
    const r = g[Math.floor(((j + 0.5) / n) * g.length)], L = (0.1 + 0.11 * azar(r.i)) * (1 - 0.28 * j), on = azar(r.i + 3) * 6.28, C = caida(r.p, unir([l * 0.3, -0.75, 0.25]), L, () => 0.0065, 3, 0, 0.007), M = marco(C.P, C.N), S = largos(C.P), am = pt < 1 ? 0.002 : Math.min(0.0075, 0.0035 + pt * 0.0011); for (let i = 0; i < 5; i++) { const P = C.P.map((x, q) => { const t = S[q] / L; return sum(sum(x, M.U[q], (i / 4 - 0.5) * 0.0065 * (1 - 0.8 * t) + Math.sin(S[q] * 46 + on) * am * suave(0, 0.35, t)), M.V[q], Math.cos(S[q] * 46 + on) * am * 0.5 * suave(0, 0.35, t) + 0.001 * (i % 2)); }).slice(0, C.P.length - (i % 3)); k.traza({ P, N: C.N.slice(0, P.length), de: r.i, tipo: 0, patron: 0, w: 0.4 }); }
  } }

  // ---- Trenzas cosidas: la hilera y lo que cuelga ----
  filas.forEach((f, i) => {
    let m = -2, de = 0, z: Meta | null = null; for (const r of raices) { const w = por(unir(sum(r.p, O, -1)), f.D[0]); if (w > m) { m = w; de = r.i; } } const P = f.D.map((d) => en(d, f.r * 0.5)), N = f.D.map((d): V3 => d), fin = f.D[f.D.length - 1]; let mm = -9; for (const q of metas) if (q.a.toma === 'todo') { const w = por(q.d, fin); if (w > mm) { mm = w; z = q; } }
    if (z) { const q = z as Meta; for (let j = 1; j <= 14; j++) { const t = j / 14, d = sorteaOreja(arco(fin, q.d, t)); P.push(mezcla(en(d, f.r * (0.5 + t)), q.T, suave(0.6, 1, t) * 0.9)); N.push(d); } }
    else if (H.largo > 0.01 && H.zona !== 'adelante') { const a = P[P.length - 1], t = unir(sum(a, P[P.length - 3], -1)), C = caida(a, unir(sum(t, normalDe(fin), 0.35)), H.largo * (0.93 + 0.07 * azar(i)), () => f.r * 0.9, 1, 0.004); P.push(...C.P.slice(1)); N.push(...C.N.slice(1)); }
    const S = largos(P), L = S[S.length - 1], cola = z || H.largo < 0.03 ? 0 : Math.min(0.05, H.largo * 0.25), roza = S[f.D.length - 1] / L; if (!z && H.largo > 0.01 && H.zona !== 'adelante') k.cola?.({ atado: -1, P, S, base: S[f.D.length - 1], toma: [], nudo: P[f.D.length - 1] });
    if (f.r > 0.0085) tejer(P, N, (u) => f.r * 1.12 * (0.55 + 0.45 * suave(0, 0.12, u)) * (1 - 0.42 * suave(roza * 0.4, roza, u)) * (1 - 0.15 * suave(roza, 1, u)), 'trenza', [de], cola, i * 31, 0.85); else k.traza({ P, N, de, tipo: 2, cordon: 'trenzas', w: f.r / 0.0056 });
  });
}
