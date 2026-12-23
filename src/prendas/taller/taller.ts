import type { Campos, IndicePieza } from '../../nucleo/binario.ts';
import { Horma, CUELLO, TIRO, CADERA } from './horma.ts';
import { Apoyo, mas, Pano, punto, resta, suave, uni, type P3 } from './pano.ts';
import { alisar, boton, caja, cinta, hebilla, lineaCuello, mono, parche, porPerfil, repartir, tendido, tirante, volado } from './piezas.ts';
import type { Bolsillo, Escote, Receta, Tramos } from './receta.ts';

/** Señal de que un punto cuelga: no sigue a una sola pierna. */ const FALDA = -9, VOLANTE = -8, CAPA = -7;
/** Del medio a cada pierna ancha: más cerca, las dos telas se tocan. */ const AIRE = 0.013;
export const MARCAS = { escote: 1, sisa: 2, manga: 3, ruedo: 4, frente: 5, cintura: 6, pierna: 7 } as const;
const en = (t: Tramos, x: number): number => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const f = (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * f * f * (3 - 2 * f); } return t[t.length - 1][1]; }, orden = (t: Tramos): Tramos => [...t].sort((a, b) => a[0] - b[0]);
/** 1 adelante, 0 atrás, con el paso en la línea del hombro. */
const adelante = (z: number, z0: number) => suave(z0 - 0.022, z0 + 0.022, z);
/** Línea lateral del torso. */ const lateral = (h: Horma, y: number) => (y > 1.36 ? 0.012 : h.centro(y) * 0.9);

/** Sin breteles, la tela no trepa por el costado hacia el brazo. */ const axila = (ax: number, y: number) => 0.137 + 0.08 * suave(1.335, 1.265, y) - ax;
/** Curva del escote: positiva donde queda tela. */
function curvaEscote(e: Escote, q: P3, b: number, frente: boolean): number {
  const x = q[0], ax = Math.abs(x), y = q[1], w = e.ancho ?? 0.07, H = frente ? e.hondo ?? 0.05 : e.atras ?? 0.015, yt = CUELLO, ov = (hh: number, ww = w, y0 = yt) => (y >= y0 ? ax - ww : (Math.hypot(ax / ww, (y0 - y) / Math.max(hh, 0.004)) - 1) * Math.min(ww, Math.max(hh, 0.02)));
  switch (e.forma) {
    case 'redondo': return ov(H);
    case 'gota': return Math.min(ov(H), frente && y < yt - H + 0.004 ? (Math.hypot(ax / 0.02, (y - (yt - H - 0.05)) / 0.036) - 1) * 0.02 : 9);
    case 'v': return y >= yt ? ax - w : frente || H > 0.06 ? (ax / w + (yt - y) / H - 1) * w * 0.8 : ov(H);
    case 'cuadrado': return frente || H > 0.05 ? Math.max(ax - w * (0.86 + 0.14 * Math.min(1, Math.max(0, (y - yt + H) / H))), yt - H - y) : ov(H);
    case 'bote': return ov(H, w);
    case 'alto': return (e.hondo ?? 1.515) - y + (q[2] - 0.02) * -0.25;
    case 'corazon': { const y0 = yt - H; return Math.min(axila(ax, y), (frente ? y0 + 0.026 * Math.sin(Math.min(1, ax / 0.125) * Math.PI) - 0.012 - 0.02 * suave(0.11, 0.16, ax) : yt - (e.atras ?? H + 0.07)) - y, (0.4 - b) * 0.1); }
    case 'recto': return Math.min(axila(ax, y), (frente ? yt - H : yt - (e.atras ?? H + 0.05)) - y, (0.4 - b) * 0.1);
    case 'caido': return (frente ? yt - H - 0.02 * (1 - Math.min(1, ax / 0.15)) : yt - (e.atras ?? H)) - y - ax * 0.1;
    case 'hombro': { const m = yt - H; /* sube desde la axila hasta el hombro contrario */ return m + ((x + 0.15) / 0.25) * (yt - m) - y; }
    case 'americano': return frente ? Math.min(1.505 - y, 9) : yt - (e.atras ?? 0.2) - y;
  }
}
/** Sisa sin manga: el hombro termina en `x0`. */
const curvaSisa = (x0: number, q: P3, b: number): number => { const ax = Math.abs(q[0]), y = q[1], k = suave(1.43, 1.315, y), borde = x0 + (0.2 - x0) * k * k; return Math.min(borde - ax, y > 1.3 ? (0.62 - b) * 0.09 : (0.5 - b) * 0.09); };
function curvaIngle(r: NonNullable<Receta['ingle']>, h: Horma, q: P3): number {
  const ax = Math.abs(q[0]), f = suave(-0.045, 0.045, q[2] - h.centro(q[1])); if (r.cola === 'corto') return q[1] - r.alto;
  const cur = (xi: number, yi: number, p: number) => yi + (r.alto - yi) * Math.pow(Math.max(0, Math.min(1, (ax - xi) / (0.175 - xi))), p), A = cur(0.034, 0.795, 0.8), B = r.cola === 'entera' ? cur(0.05, 0.79, 2.4) : r.cola === 'media' ? cur(0.03, 0.795, 0.95) : ax < 0.014 && q[1] < 0.95 ? 0.7 : cur(0.012, Math.min(0.955, r.alto - 0.01), 1.1); return q[1] - (A * f + B * (1 - f));
}
/** Línea de cintura: atrás un poco más alta. */
const curvaTiro = (y: number, h: Horma, q: P3) => y + 0.012 * suave(0.05, -0.05, q[2] - h.centro(q[1])) - 0.008 * suave(-0.02, 0.08, q[2]) - q[1];

/** Arma la prenda sobre el cuerpo base. */
export function armar(r: Receta, h: Horma, molde?: Pano): Pano {
  const M = MARCAS, sep = r.separa ?? 0.004, arriba = r.base === 'torso' || r.base === 'enterito' || r.base === 'interior', torso = r.torso && orden(r.torso), largoM = r.manga?.largo ?? 0;
  let yBajo = r.pierna?.y ?? r.ruedo?.y ?? 0.95; if (r.ingle) yBajo = 0.74; const falda = r.falda; if (falda) yBajo = falda.desde; const largo = !falda && arriba && !r.pierna && !r.ingle && yBajo < 0.885; if (largo) yBajo = 0.9;
  let t = molde ? molde.copia() : h.piel(yBajo, r.tiro ?? 1.56, r.manga ? largoM : arriba ? 0.02 : -1);
  if (!molde) { if (!arriba) t.cortar((i) => (0.4 - t.b[i]) * 0.1); t.dividir((q) => (r.base === 'interior' || r.ingle ? 0.016 : q[1] < 0.75 ? 0.03 : 0.023), 2); }
  // --- Cortes
  const e = r.escote, cerca = (f: (q: P3, b: number) => number, d: number, l: number) => { /* más puntos donde pasa la tijera */ if (molde) return; const T: number[] = [], R: number[] = []; for (let k = 0; k < t.tri.length; k += 3) { const v = t.tri.slice(k, k + 3), near = v.some((i) => Math.abs(f(t.en(i), t.b[i])) < d); (near ? T : R).push(...v); } if (!T.length) return; const c = Array.from({ length: t.n }, (_, i) => Math.abs(f(t.en(i), t.b[i])) < d * 1.6); void c; t.tri = [...R, ...T]; t.dividir((q) => (Math.abs(f(q, 0)) < d ? l : 9), 2); };
  if (e && arriba) { const f = (q: P3, b: number) => { const k = adelante(q[2], 0.012), A = curvaEscote(e, q, b, true), B = curvaEscote(e, q, b, false); return A * k + B * (1 - k); }; cerca(f, 0.02, 0.013); t.cortar((i) => f(t.en(i), t.b[i]), M.escote); }
  if (arriba && !r.manga && r.sisa !== undefined) { const f = (q: P3, b: number) => (q[1] < 1 && b < 0.4 ? 1 : curvaSisa(r.sisa!, q, b)); /* más abajo ya son las piernas */ cerca(f, 0.016, 0.014); t.cortar((i) => f(t.en(i), t.b[i]), M.sisa); }
  if (r.unaManga) t.cortar((i) => { const q = t.en(i); return q[0] > 0 ? 1 : Math.min(9, (0.5 - t.b[i]) * 0.09); }, M.sisa);
  if (r.manga) { t.cortar((i) => (t.b[i] > 0.35 ? largoM - t.s[i] : 0.05 + (0.35 - t.b[i]) * 0.1), M.manga); if (r.manga.sinHombro) t.cortar((i) => { const q = t.en(i); return (Math.hypot(q[0] - Math.sign(q[0]) * 0.172, (q[1] - 1.42) * 1.15, (q[2] - 0.02) * 0.6) - 0.052); }, M.sisa); }
  if (r.tiro) t.cortar((i) => curvaTiro(r.tiro!, h, t.en(i)), M.cintura);
  if (r.ingle) { const f = (q: P3) => curvaIngle(r.ingle!, h, q); cerca(f, 0.018, 0.012); t.cortar((i) => (t.b[i] > 0.4 ? 1 : f(t.en(i))), M.pierna); }
  else if (r.pierna) t.cortar((i) => (t.b[i] > 0.4 ? 1 : t.en(i)[1] - r.pierna!.y), M.pierna);
  else if (falda || largo) t.cortar((i) => (t.b[i] > 0.4 ? 1 : t.en(i)[1] - yBajo), 9);
  else if (r.ruedo) t.cortar((i) => (t.b[i] > 0.4 ? 1 : t.en(i)[1] - altoRuedo(r.ruedo!, h, t.en(i))), M.ruedo);
  for (const c of r.recortes ?? []) t.cortar((i) => { const q = t.en(i); if (t.b[i] > 0.4 || (q[2] > lateral(h, q[1])) !== (c.lado !== 'atras')) return 0.05; const lados = c.x ? [c.x, -c.x] : [0]; return Math.min(...lados.map((x) => (c.forma === 'rombo' ? (Math.abs(q[0] - x) / c.ancho + Math.abs(q[1] - c.y) / c.alto - 1) : Math.hypot((q[0] - x) / c.ancho, (q[1] - c.y) / c.alto) - 1) * Math.min(c.ancho, c.alto))); }, M.escote);
  if (r.base === 'pantalon' && r.tiro! < 0.8) t.mayor(0.3); else t.mayor();
  // --- Forma
  if (!molde) {
    const N = t.normales(); for (let i = 0; i < t.n; i++) t.poner(i, mas(t.en(i), N[i], sep)); t.suavizar(r.base === 'interior' ? 2 : 4, 0.5);
    if (arriba) { /* la tela cruza el busto sin copiarlo */ const w = (i: number) => { const q = t.en(i); return suave(1.17, 1.21, q[1]) * suave(1.37, 1.32, q[1]) * suave(0.05, 0.085, q[2]) * (1 - suave(0.2, 0.4, t.b[i])); }; const N2 = t.normales(); for (let i = 0; i < t.n; i++) t.poner(i, mas(t.en(i), N2[i], 0.003 * w(i))); t.suavizar(14, 0.55, w); }
    if (r.pierna && r.pierna.y < 0) t.suavizar(26, 0.6, (i) => { const q = t.en(i); return suave(0.055, 0.035, q[1]) * suave(0.1, 0.14, q[2]); });
    if (r.pierna && !r.ingle) { t.suavizar(10, 0.6, (i) => { const q = t.en(i); return suave(0.075, 0.02, Math.abs(q[0])) * suave(0.74, 0.8, q[1]) * suave(0.96, 0.88, q[1]); }); }
    if (r.pierna?.ancho || r.pierna?.tiroCaido) { const P = r.pierna.ancho && orden(r.pierna.ancho), c = r.pierna.tiroCaido ?? 0; /* el costado baja derecho de la cadera al ruedo */ const yr = Math.min(0.8, r.pierna.y), cad = h.radio(0.92, Math.PI / 2) + sep + 0.002, Rr = P ? en(P, yr) : 0, rue = Math.max(cad - 0.02, Math.max(Math.abs(h.ejePierna(0, yr)[0]), Rr + AIRE) + Rr), recto = (y: number) => cad + (rue - cad) * Math.max(0, Math.min(1, (0.92 - y) / (0.92 - yr))); for (let i = 0; i < t.n; i++) { if (t.b[i] > 0.4) continue; const q = t.en(i), y = q[1], g = q[0] >= 0 ? 1 : -1; if (P) { const w = suave(TIRO + 0.07, TIRO - 0.09, y), [a0, az] = h.ejePierna(g > 0 ? 0 : 1, y), R = en(P, y), fuera = Math.max(Math.abs(a0), R + AIRE) + R, recta = recto(y), x1 = fuera > recta ? recta + (fuera - recta) * 0.3 : fuera, Rx = Math.min(R, Math.max(0.03, (x1 - AIRE) / 2)), ax = g * (x1 - Rx), dx = q[0] - ax, dz = q[2] - az, d = Math.hypot(dx, dz) || 1e-6, Re = d / Math.hypot(dx / Rx, dz / R); if (w > 0) { const k = Math.max(1, (d + (Re - d) * w) / d); q[0] = ax + dx * k; q[2] = az + dz * k; if (q[0] * g < 0.007) q[0] = 0.007 * g; } } if (c) q[1] -= c * suave(0.13, 0.0, Math.abs(q[0])) * suave(0.66, 0.8, y) * suave(1.0, 0.86, y); t.poner(i, q); } }
    if (torso && arriba) for (let i = 0; i < t.n; i++) { const q = t.en(i), y = q[1], w = (1 - suave(0.12, 0.5, t.b[i])) * suave(1.4, 1.3, y) * (r.pierna || r.ingle ? suave(TIRO + 0.01, TIRO + 0.1, y) : 1); if (w <= 0) continue; const z0 = h.centro(y), a = Math.atan2(q[0], q[2] - z0), d = Math.hypot(q[0], q[2] - z0), R = h.radio(y, a) + en(torso, y); if (R > d) { const k = 1 + (R / d - 1) * w; q[0] *= k; q[2] = z0 + (q[2] - z0) * k; t.poner(i, q); } }
    if (r.manga?.ancho) { const caido = e?.forma === 'caido', P = orden(r.manga.ancho), g = r.manga.globo ?? 0; for (let i = 0; i < t.n; i++) { const w = suave(0.3, 0.75, t.b[i]) * (g ? 1 : 0.25 + 0.75 * suave(0, 0.09, t.s[i])) * (caido ? suave(0.0, 0.05, Math.abs(curvaEscote(e, t.en(i), t.b[i], true))) : 1); if (w <= 0) continue; const q = t.en(i), { o, d } = h.ejeBrazo(q[0] >= 0 ? 0 : 1, Math.max(0, t.s[i])), v = resta(q, o), a = punto(v, d), rad = resta(v, [d[0] * a, d[1] * a, d[2] * a]), l = Math.hypot(...rad) || 1e-6, R0 = en(P, t.s[i]), arr = g ? 0 : suave(-0.35, 0.6, rad[1] / l), /* lo que sobra cuelga: arriba la manga apoya en el brazo */ R = R0 > l ? R0 * (1 + 0.05 * (1 - arr)) * (1 - arr) + (l + (R0 - l) * 0.3) * arr : R0; let z = R > l ? mas(q, rad, (R / l - 1) * w) : q; if (g) z = mas(z, [0, 1, 0], g * suave(0.1, 0.02, Math.abs(t.s[i] - 0.03)) * suave(-0.2, 0.7, rad[1] / l) * w); t.poner(i, z); } }
    if (r.hombreras) for (let i = 0; i < t.n; i++) { const q = t.en(i), k = Math.exp(-(((Math.abs(q[0]) - 0.165) / 0.05) ** 2)) * suave(1.38, 1.44, q[1]); if (k > 0.01) t.poner(i, mas(q, [Math.sign(q[0]) * 0.5, 1, 0], r.hombreras * k)); }
    t.suavizar(r.base === 'interior' ? 1 : 3, 0.45).separar(h.man, sep, 2, arriba ? 'arriba' : 'abajo');
  }
  if (falda) coserFalda(t, r, h); else if (largo) coserFalda(t, { ...r, falda: { desde: yBajo, vuelo: 0.004 } }, h);
  // --- Frente abierto
  const ci = r.cierre; if (ci && (ci.tipo === 'abierto' || ci.abre)) { const a = ci.abre ?? 0.02, y1 = ci.desde ?? 1.45, y0 = ci.hasta ?? 0; t.cortar((i) => { const q = t.en(i); return t.b[i] > 0.4 || q[2] < lateral(h, q[1]) ? 0.05 : Math.abs(q[0]) - (0.006 + a * suave(y1, y1 - 0.45, q[1])) + (q[1] < y0 ? 1 : 0); }, M.frente); t.mayor(0.05); }
  if (arriba && r.breteles) coserBreteles(t, r, h);
  partes(t, r, h); t.hasta = t.tri.length; piezas(t, r, h); return t;
}
/** Altura del ruedo en cada dirección. */
function altoRuedo(r: NonNullable<Receta['ruedo']>, h: Horma, q: P3): number { const a = Math.atan2(q[0], q[2] - h.centro(q[1])); return ruedoEn(r, a); }
function ruedoEn(r: NonNullable<Receta['ruedo']>, a: number): number { const d = r.caida ?? 0.05; switch (r.forma) { case 'camisa': return r.y + d * Math.pow(Math.sin(a), 4); case 'cola': return r.y + d * (1 + Math.cos(a)) / 2; case 'diagonal': return r.y + d * (1 + Math.sin(a)) / 2; case 'picos': return r.y + d * (1 - Math.abs(Math.cos(2 * a))); case 'nudo': return r.y + d * suave(0.25, 1.1, Math.abs(a)); default: return r.y; } }

function coserFalda(t: Pano, r: Receta, h: Horma): void {
  const f = r.falda!, ru = r.ruedo ?? { y: 0.5 }, l = t.orillas().filter((o) => o.filter((v) => t.m[v] === 9).length > o.length * 0.6).sort((a, b) => b.length - a.length)[0]; if (!l) return;
  const y0 = f.desde, ang = (q: P3) => Math.atan2(q[0], q[2] - h.centro(y0)), L = l.map((v) => ({ v, a: ang(t.en(v)), r: Math.hypot(t.en(v)[0], t.en(v)[2] - h.centro(y0)) })).sort((a, b) => a.a - b.a);
  const R0 = (a: number) => { let k = L.findIndex((x) => x.a >= a); const B = k < 0 ? L[0] : L[k], A = k <= 0 ? L[L.length - 1] : L[k - 1]; let da = B.a - A.a, x = a - A.a; if (da < 0) da += 2 * Math.PI; if (x < 0) x += 2 * Math.PI; k = da > 1e-6 ? x / da : 0; return A.r * (1 - k) + B.r * k; };
  const vuelta = (y1: number, forma: (a: number, k: number, y: number) => number, m: number, cual: typeof ru | null, desdeY: number, unir: boolean, zona = 0) => {
    const ini = desdeY, bajo = cual ? cual.y : y1, n = Math.max(3, Math.ceil((ini - bajo) / (ini - bajo > 0.55 ? 0.034 : 0.027))), F: number[][] = []; const cuelga = new Float64Array(m), t0 = t.tri.length, tj = f.tajo;
    for (let j = 0; j < m; j++) cuelga[j] = R0(-Math.PI + ((j + 0.5) / m) * 2 * Math.PI);
    for (let k = unir ? 1 : 0; k <= n; k++) { const fila: number[] = []; for (let j = 0; j < m; j++) { const a0 = -Math.PI + ((j + 0.5) / m) * 2 * Math.PI, yh = cual ? ruedoEn(cual, a0) : y1, y = Math.max(0.006, ini + (yh - ini) * (k / n)), T = k / n; let a = a0; const cuerpo = h.radio(y, a0) + (r.separa ?? 0.004) + 0.002; cuelga[j] = Math.max(cuelga[j], cuerpo); const tu = f.tubo ?? 0, R = Math.max(cuerpo, cuelga[j] * (1 - tu) + cuerpo * tu) + forma(a0, T, y); if (tj) { const d = Math.atan2(Math.sin(a0 - tj.ang), Math.cos(a0 - tj.ang)), ab = suave(tj.alto, tj.alto - 0.35, y); a += Math.sign(d) * 0.16 * ab * Math.exp(-((d / 0.4) ** 2)); } fila.push(t.nuevo([Math.sin(a) * R, y, h.centro(y) + Math.cos(a) * R], 0, FALDA, zona, -1, -1, k === n ? MARCAS.ruedo : 0)); } F.push(fila); }
    const jt = tj ? Math.round(((tj.ang + Math.PI) / (2 * Math.PI)) * m - 0.5) : -1; t.tejer(F, true, tj ? (k, j) => j === (jt + m) % m && t.en(F[k + 1][j])[1] < tj.alto : undefined);
    t.orientar(t0, (p) => [p[0], 0, p[2] - h.centro(p[1])]); const t1 = t.tri.length;
    if (unir) { // Cose el ruedo del torso con la primera fila, avanzando por ángulo
      const B = F[0].map((v, j) => ({ v, a: -Math.PI + ((j + 0.5) / m) * 2 * Math.PI })); let i = 0, j = 0; const na = L.length, nb = m, pa = (k: number) => L[k % na].a + (k >= na ? 2 * Math.PI : 0), pb = (k: number) => B[k % nb].a + (k >= nb ? 2 * Math.PI : 0); let j0 = 0; while (j0 < nb - 1 && pb(j0 + 1) <= pa(0)) j0++; j = j0; const jf = j0 + nb; while (i < na || j < jf) { if (j >= jf || (i < na && pa(i + 1) <= pb(j + 1))) { t.tri.push(L[i % na].v, L[(i + 1) % na].v, B[j % nb].v); i++; } else { t.tri.push(L[i % na].v, B[(j + 1) % nb].v, B[j % nb].v); j++; } } }
    t.orientar(t1, (p) => [p[0], 0, p[2] - h.centro(p[1])]); return F;
  };
  const vu = f.vuelo ?? 0.03, cu = f.curva ?? 1.15, on = f.ondas ?? 0, ho = f.hondo ?? 0.012, ta = f.tablas ?? 0, gl = f.globo ?? 0, cola = f.cola ?? 0, alto = Math.max(0.05, y0 - ru.y);
  const forma = (a: number, k: number) => { let R = vu * Math.pow(k, cu); if (on) R += ho * Math.pow(k, 0.7) * (0.75 + 0.25 * Math.sin(a * 3 + 1)) * Math.cos(on * a + 0.7 * Math.sin(a * 2 + 0.4)); if (ta) { const u = (((a / (2 * Math.PI)) * ta) % 1 + 1) % 1; R += ho * suave(0, 0.12, k) * (u < 0.75 ? u / 0.75 : (1 - u) / 0.25) * (0.6 + 0.4 * k); } if (gl) R += gl * Math.sin(Math.PI * Math.min(1, k * 0.97 + 0.03)) ** 0.8; if (cola) R += cola * Math.pow(k, 4) * Math.max(0, -Math.cos(a)) ** 1.5; return R; };
  const m = ta ? Math.min(144, Math.max(72, ta * 4)) : Math.max(64, Math.min(120, on * 8, 120)), pisos = f.pisos ?? [];
  if (!pisos.length) { vuelta(ru.y, forma, m, ru, y0, true); return; }
  // Pisos: una base angosta y un volado por encima en cada altura
  const bajos = [...pisos.slice(1), ru.y]; vuelta(pisos[pisos.length - 1] - 0.03, (_a, k) => 0.35 * vu * Math.pow(k, cu), 64, null, y0, true);
  pisos.forEach((y, i) => { const T0 = (y0 - y) / alto, fin = i === pisos.length - 1; vuelta(bajos[i] - (fin ? 0 : 0.035), (a, k) => 0.35 * vu * Math.pow(T0 + 0.0001, cu) + 0.004 + (vu * 0.65 + 0.02) * Math.pow(k, 0.9) + ho * Math.pow(k, 0.6) * Math.cos((on || 12) * a + i * 1.7 + 0.8 * Math.sin(a * 2 + i)), m, fin ? ru : null, y, false); });
}

/** Una capa apoya en los hombros y los brazos y desde ahí cae derecha: en cada altura es el contorno tirante de todo lo que quedó más arriba. */
function capa(base: Pano, r: Receta, h: Horma): Pano | null {
  const c = r.capa!, li = lineaCuello(base); if (!li) return null; const M = 120, Y0 = 1.5, PA = 0.01, z0 = h.centro(1.4), n = Math.ceil((Y0 - 0.6) / PA), B = h.c.base.slice(), /* se corta con los brazos bajos */ filas: [number, number][][] = Array.from({ length: n + 1 }, () => []);
  h.c.posarBase(B, h.c.pesos, B.length / 3); for (let i = 0; i < h.brazo.length; i++) { const y = B[i * 3 + 1]; if (y < 0.6 || y > 1.53 || h.pierna[i] > 0.4 || Math.hypot(B[i * 3], B[i * 3 + 2] - z0) < 0.05) continue; filas[Math.max(0, Math.min(n, Math.ceil((Y0 - y) / PA)))].push([B[i * 3], B[i * 3 + 2]]);
    // También los puntos intermedios de cada arista: el hombro es casi plano y con los vértices solos la tela lo atraviesa
    const { ini, lista } = h.c.vec; for (let j = ini[i]; j < ini[i + 1]; j++) { const o = lista[j]; if (o < i || B[o * 3 + 1] > 1.53 || h.pierna[o] > 0.4) continue; for (let f = 0.17; f < 1; f += 0.17) filas[Math.max(0, Math.min(n, Math.ceil((Y0 - y - (B[o * 3 + 1] - y) * f) / PA)))].push([B[i * 3] + (B[o * 3] - B[i * 3]) * f, B[i * 3 + 2] + (B[o * 3 + 2] - B[i * 3 + 2]) * f]); } }
  const angulo = (j: number) => -Math.PI + ((j + 0.5) / M) * 2 * Math.PI, D = Array.from({ length: M }, (_, j) => [Math.sin(angulo(j)), Math.cos(angulo(j))]), apoyo = new Float64Array(M).fill(0.03), tabla: Float64Array[] = [];
  for (const f of filas) { for (const [x, zz] of f) { const z = zz - z0; for (let j = 0; j < M; j++) apoyo[j] = Math.max(apoyo[j], x * D[j][0] + z * D[j][1]); } const R = new Float64Array(M); for (let j = 0; j < M; j++) { let m = 9; for (let k = -28; k <= 28; k++) { const g = Math.cos((k / M) * 2 * Math.PI); m = Math.min(m, apoyo[(j + k + M) % M] / g); } R[j] = m; } for (let v = 0; v < 3; v++) { const q = R.slice(); for (let j = 0; j < M; j++) R[j] = Math.max(q[j], (q[(j + M - 1) % M] + 2 * q[j] + q[(j + 1) % M]) / 4); } tabla.push(R); }
  // De los hombros a lo que más sobresale abajo (las manos, la panza) la tela baja tirante, sin escalón
  const fondo = Math.min(n, Math.ceil((Y0 - c.y) / PA)); for (let j = 0; j < M; j++) { const p: number[] = []; for (let f = 0; f <= fondo; f++) { while (p.length > 1) { const a = p[p.length - 2], b = p[p.length - 1]; if ((tabla[b][j] - tabla[a][j]) * (f - a) <= (tabla[f][j] - tabla[a][j]) * (b - a)) p.pop(); else break; } p.push(f); } for (let i = 1; i < p.length; i++) for (let f = p[i - 1] + 1; f < p[i]; f++) tabla[f][j] = tabla[p[i - 1]][j] + ((tabla[p[i]][j] - tabla[p[i - 1]][j]) * (f - p[i - 1])) / (p[i] - p[i - 1]); }
  const radio = (a: number, y: number) => { const f = Math.max(0, Math.min(n - 0.001, (Y0 - y) / PA)), i = Math.floor(f), g = ((((a + Math.PI) / (2 * Math.PI)) * M - 0.5) % M + M) % M, j = Math.floor(g), u = f - i, w = g - j, v = (q: number) => tabla[q][j % M] * (1 - w) + tabla[q][(j + 1) % M] * w; return v(i) * (1 - u) + v(i + 1) * u; };
  const C = li.q.map((q) => ({ q, a: Math.atan2(q[0], q[2] - z0) })).sort((a, b) => a.a - b.a), cuello = (a: number): P3 => { let k = C.findIndex((x) => x.a >= a); if (k < 0) k = 0; const X = C[k], W = C[(k + C.length - 1) % C.length], da = (X.a - W.a + 2 * Math.PI) % (2 * Math.PI), u = da > 1e-6 ? ((a - W.a + 2 * Math.PI) % (2 * Math.PI)) / da : 1; return [0, 1, 2].map((i) => W.q[i] * (1 - u) + X.q[i] * u) as P3; };
  const t = new Pano(), sep = (r.separa ?? 0.004) + 0.006, F: number[][] = [], N = Math.ceil((1.45 - c.y) / 0.024) + 5, m = 108, ab = c.abre;
  for (let k = 0; k <= N; k++) { const fila: number[] = [], T = (k / N) ** 1.35; for (let j = 0; j < m; j++) {
    let a = -Math.PI + ((j + 0.5) / m) * 2 * Math.PI; if (ab !== undefined) { const w = 0.02 + ab / Math.max(0.09, radio(0, 1.2)) * suave(0, 0.5, T); a = w + ((2 * Math.PI - 2 * w) * j) / (m - 1); if (a > Math.PI) a -= 2 * Math.PI; }
    const q = cuello(a), yb = c.forma === 'picos' ? c.y + (c.caida ?? 0.1) * Math.abs(Math.sin(a)) : c.forma === 'cola' ? c.y + ((c.caida ?? 0.06) * (1 + Math.cos(a))) / 2 : c.y, y = q[1] + 0.003 + (yb - q[1]) * T, R0 = Math.hypot(q[0], q[2] - z0) + 0.003; const R = Math.max(R0, radio(a, y) + sep * suave(0, 0.12, T)) + (c.vuelo ?? 0.02) * T ** 1.3 + (c.hondo ?? 0.012) * suave(0.1, 0.8, T) * Math.cos((c.ondas ?? 9) * a + 0.6 * Math.sin(2 * a)); const x = Math.sin(a) * R; fila.push(t.nuevo([x, y, z0 + Math.cos(a) * R], 0.45 * suave(0.15, 0.27, Math.abs(x)) * suave(0, 0.35, Math.abs(Math.sin(a))), CAPA, 0, -1, -1, k === N ? MARCAS.ruedo : 0)); } F.push(fila); }
  t.tejer(F, ab === undefined); t.orientar(0, (p) => [p[0], 0.4, p[2] - z0]); return t;
}

function coserBreteles(t: Pano, r: Receta, h: Horma): void {
  const b = r.breteles!, w = b.ancho ?? (b.tipo === 'fino' ? 0.007 : 0.022), xa = b.x ?? 0.085, xd = b.atrasX ?? xa * 0.85, sep = (r.separa ?? 0.004) + 0.0005, ap = new Apoyo(t), orilla = (x: number, frente: boolean): P3 => { let m: P3 = [x, 1.3, frente ? 0.1 : -0.05], d = 9; for (const l of t.orillas()) for (const v of l) { const q = t.en(v); if (t.b[v] > 0.4 || (q[2] > 0.03) !== frente || q[1] < 1.1) continue; const k = Math.abs(q[0] - x) - q[1] * 0.02; if (k < d) { d = k; m = q; } } return m; }; void ap;
  const cruza = b.tipo === 'cruzado', puntas = [1, -1].map((s) => ({ s, A: orilla(xa * s, true), B: orilla((cruza ? -xd : b.tipo === 'atleta' ? 0.02 : xd) * s, false) })); /* antes de coser ninguno */
  for (const { s, A, B } of puntas) { const g: P3[] = b.tipo === 'halter' ? [mas(A, [0, -0.008, 0]), [0.075 * s, 1.44, 0.06], [0.055 * s, 1.49, 0.01], [0.012 * s, 1.5, -0.045], [0, 1.5, -0.05]] : [mas(A, [0, -0.008, 0]), [xa * 1.02 * s, 1.43, 0.05], [xa * s, 1.475, 0.0], cruza ? [xa * 0.5 * s, 1.38, -0.07] : b.tipo === 'atleta' ? [0.045 * s, 1.38, -0.07] : [xd * s, 1.4, -0.06], mas(B, [0, -0.008, 0])]; const { q, n } = tirante(h, g, sep); t.sumar(cinta(q, n, w, 0.0016, r.filo ? 1 : 0)); }
}

const medida = (b: Bolsillo) => ({ x: b.x ?? { pecho: 0.078, pecho1: 0.078, cadera: 0.095, cola: 0.078, muslo: 0 }[b.donde], y: b.y ?? { pecho: 1.3, pecho1: 1.3, cadera: 0.99, cola: 0.93, muslo: 0.64 }[b.donde], w: b.ancho ?? { pecho: 0.095, pecho1: 0.095, cadera: 0.13, cola: 0.125, muslo: 0.14 }[b.donde], a: b.alto ?? { pecho: 0.105, pecho1: 0.105, cadera: 0.14, cola: 0.135, muslo: 0.17 }[b.donde] });
/** Bolsillo chato: se dibuja cortando la misma tela, así acompaña cualquier talle sin hundirse. */
function bolsillo(t: Pano, b: Bolsillo, h: Horma): void {
  const { x, y, w, a } = medida(b), atras = b.donde === 'cola', dib = (g: (q: P3) => number, z: number) => { const f = (q: P3, br = 0) => (br > 0.4 || q[2] > lateral(h, q[1]) === atras ? -0.02 : g(q)); t.dividir((q) => (Math.abs(f(q)) < 0.014 ? 0.011 : 9), 2); t.partir((q, br) => f(q, br) - 0.0034, z, [f, (q, br) => f(q, br) - 0.0034]); t.partes.push({ f: (q, br) => { const v = f(q, br); return Math.min(v, 0.0034 - v); }, z: 0.4 }); };
  if (b.tipo === 'canguro') { dib((q) => caja(q[0], q[1] - y, 0.25 - Math.max(0, q[1] - y + a * 0.1) * 0.95, a, 0.012), b.detalle ? 1 : 0); return; }
  for (const s of b.donde === 'pecho1' ? [1] : [1, -1]) {
    const lado = (W: number, H: number, dy: number, pico: number) => (q: P3) => (q[0] * s < 0 ? -0.02 : caja(q[0] - s * x, q[1] - y - dy, W, H, 0.012, pico));
    if (b.tipo === 'vivo') { dib((q) => (q[0] * s < 0 ? -0.02 : caja(q[0] - s * x, q[1] - y - (q[0] * s - x) * 0.25, w * 0.85, 0.013, 0.004)), 1); continue; }
    dib(lado(w, a, 0, atras || b.donde === 'pecho' ? 0.018 : 0), b.detalle ? 1 : 0); if (b.tipo === 'tapa') dib(lado(w + 0.008, 0.045, a / 2 - 0.012, 0.012), b.detalle ? 1 : 0.3);
  }
}
/** Puños, franjas, canesú, mangas raglán: otra tela en el mismo paño. */
function partes(t: Pano, r: Receta, h: Horma): void {
  const l = [...(r.bandas ?? [])], fl = r.filo ?? []; if (r.manga?.puno) l.push({ donde: 'manga', y0: r.manga.largo - r.manga.puno, y1: 2, detalle: fl.includes('manga') }); if (r.pierna?.puno) l.push({ y0: 0, y1: r.pierna.y + r.pierna.puno, detalle: fl.includes('pierna') }); if (r.base === 'torso' && r.ruedo && !r.falda && !r.ruedo.forma && fl.includes('ruedo')) l.push({ y0: 0, y1: r.ruedo.y + 0.045, detalle: true });
  for (const b of r.bolsillos ?? []) if (b.tipo !== 'cargo') bolsillo(t, r.tiro && !b.y ? { ...b, y: Math.min(medida(b).y, r.tiro - (r.cintura?.alto ?? 0.038) - 0.012 - medida(b).a / 2) } : b, h);
  if (r.cintura && !r.cintura.cinto) { const k = r.cintura, H = k.alto ?? 0.038; if (r.tiro && k.y === undefined) t.partir((q, b) => (b > 0.4 ? -0.02 : H - curvaTiro(r.tiro!, h, q)), k.detalle ? 1 : 0.3); else l.push({ y0: (k.y ?? 1.12) - H / 2, y1: (k.y ?? 1.12) + H / 2, detalle: k.detalle }); }
  const c = r.cierre; if (c && !c.abre && c.tipo !== 'abierto') { const y1 = c.desde ?? 1.4, y0 = c.hasta ?? 1.0, raya = (x: number, w: number, z: number) => t.partir((q, b) => (b > 0.4 || q[2] < lateral(h, q[1]) ? -0.02 : Math.min(w / 2 - Math.abs(q[0] - x), y1 + 0.03 - q[1], q[1] - y0)), z, [(q) => (q[2] < 0 ? 1 : q[0] - x + w / 2), (q) => (q[2] < 0 ? 1 : x + w / 2 - q[0])]); if (c.tipo === 'cierre') raya(0, 0.011, 1); else if (c.tipo === 'cruzado' || c.tapeta === false) raya(c.tipo === 'cruzado' ? -0.075 : -0.014, 0.0028, 0.4); else raya(0, 0.03, 0.3); }
  for (const b of l) {
    const y0 = b.y0 ?? 0, y1 = b.y1 ?? 2, w = b.ancho ?? 0.03, ang = (q: P3) => Math.atan2(q[0], q[2] - h.centro(q[1]));
    const f = ((): ((q: P3, br: number, s: number) => number) => { switch (b.donde) {
      case 'manga': return (_q, br, s) => (br < 0.5 ? -0.02 : Math.min(s - y0, y1 - s));
      case 'mangas': return (_q, br, s) => Math.min((br - 0.45) * 0.09, s + 0.02);
      case 'raglan': return (q, br) => Math.max((br - 0.45) * 0.09, Math.min(q[1] - 1.3, Math.abs(q[0]) - 0.075 - (1.475 - q[1]) * 0.5));
      case 'canesu': return (q, br) => (br > 0.45 ? -0.02 : q[1] - y0);
      case 'mitad': return (q) => q[0];
      case 'frente': return (q, br) => (br > 0.4 || q[2] < lateral(h, q[1]) ? -0.02 : Math.min(w / 2 - Math.abs(q[0]), q[1] - y0, y1 - q[1]));
      case 'costadoManga': return (q, br, s) => { if (br < 0.55 || s < 0) return -0.02; const { o, d } = h.ejeBrazo(q[0] >= 0 ? 0 : 1, s), v = resta(q, o), k = punto(v, d), n = uni(mas(v, d, -k)); return w / 2 - Math.acos(Math.max(-1, Math.min(1, punto(n, uni([Math.sign(q[0]) * 0.75, 0.65, 0]))))) * 0.06; };
      case 'costado': return (q, br) => { if (br > 0.4) return -0.02; const lado = q[1] < TIRO ? Math.atan2(q[0] - h.ejePierna(q[0] >= 0 ? 0 : 1, q[1])[0], q[2] - h.ejePierna(q[0] >= 0 ? 0 : 1, q[1])[1]) : ang(q), g = Math.abs(Math.abs(lado) - Math.PI / 2) * (q[1] < TIRO ? 0.09 : 0.16); return q[0] * Math.sin(lado) < 0 ? -0.02 : Math.min(w / 2 - g, q[1] - y0, y1 - q[1]); };
      default: return (q, br) => (br > 0.4 ? -0.02 : Math.min(q[1] - y0, y1 - q[1]));
    } })();
    const lejosDe = (g: (q: P3) => number) => (q: P3, br: number) => (br > 0.4 ? -1 : g(q)), guias = b.donde === 'manga' ? [(_q: P3, br: number, s: number) => (br < 0.5 ? -1 : s - y0), ...(y1 < 1 ? [(_q: P3, br: number, s: number) => (br < 0.5 ? -1 : y1 - s)] : [])] : !b.donde || b.donde === 'cuerpo' ? [lejosDe((q) => q[1] - y0), lejosDe((q) => y1 - q[1])] : b.donde === 'frente' ? [(q: P3) => (q[2] < 0 ? 1 : q[0] + w / 2), (q: P3) => (q[2] < 0 ? 1 : w / 2 - q[0])] : undefined;
    t.partir(f, b.detalle === false ? 0 : b.detalle ? 1 : 0.3, guias);
  }
}
function piezas(t: Pano, r: Receta, h: Horma): void {
  const M = MARCAS, base = t.copia(), piezasN: Pano[] = [], c = r.cuello, ci = r.cierre, ap = new Apoyo(base), z = c?.detalle ? 1 : 0;
  const enFrente = (x: number, y: number): { q: P3; n: P3 } | null => { const z0 = h.radio(y, 0) + h.centro(y) + 0.05, e = ap.en([x, y, z0], 0.35); if (!e) return null; let q: P3 = [x, y, e.q[2]]; for (let k = 0; k < 4; k++) { const a = ap.en(q, 0.1); if (!a) break; q = [x, y, a.q[2] + (a.n[2] > 0.2 ? (punto(resta(a.q, [x, y, a.q[2]]), a.n)) / a.n[2] : 0)]; } const a = ap.en(q, 0.1); return a ? { q: a.q, n: a.n } : null; };
  // --- El cierre termina donde termina la tela
  let bajo = 9; for (let i = 0; i < base.n; i++) { const q = base.en(i); if (base.b[i] < 0.4 && q[2] > 0.03 && Math.abs(q[0]) < 0.05) bajo = Math.min(bajo, q[1]); }
  const laCapa = r.capa && capa(base, r, h); if (laCapa) piezasN.push(laCapa);
  // --- Cuellos
  const li = c && lineaCuello(base); if (c && li) {
    const { cerrado } = li, dobla0 = ['solapa', 'chal', 'cubano', 'bebe', 'marinero', 'volado'].includes(c.tipo), q = dobla0 ? alisar(repartir(li.q, 0.012, cerrado), 1, cerrado) : li.q, ids = li.ids, A = c.alto ?? 0.03, W = c.ancho ?? 0.05, dobla = c.tipo === 'camisa' || c.tipo === 'polo', qa = cerrado && dobla ? [...q, mas(q[0], [-0.0005, 0, 0])] as P3[] : q, ce = cerrado && !dobla, ia = cerrado && dobla ? [...ids, ids[0]] : ids;
    if (c.tipo === 'banda' || c.tipo === 'mao') piezasN.push(porPerfil(q, ce, (_u, d) => { const s = c.tipo === 'mao' ? suave(-0.004, 0.02, d) : 1; return [[0.0015, -0.002], [0.002, A * 0.5 * s], [0.0005, A * s], [-0.002, A * s - 0.001]]; }, z, null, ids));
    else if (c.tipo === 'alto') piezasN.push(porPerfil(q, true, (u) => { const k = 0.004 * Math.sin(u * 9), e = (c.ancho ?? 0.012); return [[0.001, -0.004], [e * 0.4 + k * 0.5, A * 0.35], [e * 0.9 + k, A * 0.72], [e + k, A], [e + 0.006 + k, A + 0.004], [e + 0.012 + k, A * 0.72], [e + 0.014, A * 0.25], [e + 0.014, -0.014]]; }, z, ap, ia));
    else if (c.tipo === 'volcado') piezasN.push(porPerfil(q, true, (u) => { const f = 1 - u, k = 0.012 * Math.sin(f * 11 + 1); return [[0, -0.003], [0.012, A * 0.45], [0.03 + W * 0.3, A * 0.8], [0.045 + W * 0.7 + k, A * 0.72], [0.05 + W + k, A * 0.1 - 0.02 * f], [0.042 + W * 1.1, -A * 0.5 - 0.05 * f], [0.03 + W * 0.9, -A * 0.9 - 0.07 * f]]; }, z, ap, ia));
    else if (dobla) { const H = c.tipo === 'polo' ? 0.022 : 0.028, P = c.tipo === 'polo' ? 0.01 : 0.02; piezasN.push(porPerfil(qa, false, (_u, d) => { const k = Math.exp(-((d / 0.05) ** 2)), L = W + P * k, s = 0.55 + 0.45 * suave(0, 0.03, d), l = 0.017 * k; return [[0.001, -0.002], [0.001, H * 0.55 * s], [0.002, H * s], [0.006, (H + 0.003) * s], [0.011, H * 0.8 * s, l * 0.2], [0.018, H * 0.8 * s - L * 0.38, l * 0.6], [0.025, H * 0.8 * s - L * 0.85, l]]; }, z, ap, ia)); }
    else if (c.tipo === 'halter') { /* la tira que cierra atrás */ const g = Array.from({ length: 40 }, (_, i): P3 => { const a = (i / 40) * 2 * Math.PI; return [Math.sin(a) * 0.075, 1.487 - 0.022 * Math.cos(a), 0.012 + Math.cos(a) * 0.07]; }), Z = g.map((p) => { const [m, d] = h.man.cerca('arriba', p[0], p[1], p[2], 0, 0.2); return m < 0 ? p : mas(p, h.man.normal(m) as P3, (r.separa ?? 0.004) + 0.001 - d); }); const s = alisar(Z, 3, true); piezasN.push(porPerfil(s, true, () => [[0, -A / 2], [0.0025, -A / 2 + 0.002], [0.0025, A / 2 - 0.002], [0, A / 2]], z, null, [])); }
    else if (c.tipo === 'capucha') piezasN.push(porPerfil(q, cerrado, (u) => { const k = suave(0.12, 0.75, u), g = 0.35 + 0.65 * k; return [[0, -0.003], [0.012, 0.03 * g], [0.03 * g, 0.052 * g], [0.055 * g, 0.05 * g], [0.08 * g, 0.02 * g], [0.092 * g, -0.035 * k], [0.088 * g, -0.085 * k], [0.072 * g, -0.12 * k], [0.05 * g, -0.125 * k - 0.004 * (1 - k)]]; }, z, ap, ia, undefined, 0.006));
    else if (c.tipo === 'volado') { const g = q; piezasN.push(volado(g, cerrado, W, 0.03, Math.round(g.length / 5), (p) => uni(mas(ap.en(p)?.n ?? [0, 0, 1], [0, 0.5, 0])), z, () => [0, 0], (p) => { const n = ap.en(p)?.n ?? [0, 0, 1], d = uni([p[0], (p[1] - 1.475) * 0.6 - 0.02, p[2] - 0.02]); return uni(mas(d, n, -punto(d, n))); })); }
    else if (c.tipo === 'lazo') { piezasN.push(porPerfil(q, cerrado, () => [[0.001, -0.002], [0.003, 0.012], [0.002, 0.026], [0, 0.028]], z, null, ids)); const f = q[0], n: P3 = uni([0, 0.25, 1]); piezasN.push(mono(mas([0, f[1] - 0.004, f[2]], n, 0.006), n, W, z)); }
    else { const punta = (a: number, b: number, d: number) => Math.exp(-(((d - a) / b) ** 2)); piezasN.push(tendido(qa, cerrado, (d, _f, T) => { switch (c.tipo) { case 'bebe': return W * Math.sqrt(Math.min(1, Math.max(0.02, d / (W * 0.8)))) ; case 'marinero': return W * (0.35 + 0.65 * suave(0, 0.1, d)) * (1 + 1.1 * suave(T * 0.36, T * 0.42, d)); case 'cubano': return W * (0.25 + 0.75 * suave(0.0, 0.05, d)) * (1 + 0.5 * punta(0.07, 0.03, d)) * (d > 0.1 && d < 0.115 ? 0.72 : 1); case 'chal': return W * suave(0, T * 0.34, d) * (1 - 0.25 * suave(T * 0.36, T * 0.5, d)); default: { const nd = T / 2 - 0.13; return d < nd ? 0.01 + W * 1.35 * Math.pow(Math.max(0, d / nd), 0.6) : d < nd + 0.014 ? W * 0.62 : W * (0.95 - 0.2 * suave(nd, T / 2, d)); } } }, ap, z, 0.0045)); }
  }
  // --- Cierre del frente
  if (ci && ci.tipo !== 'abierto') {
    const y1 = ci.desde ?? 1.4, y0 = Math.max(ci.hasta ?? 1.0, r.pierna ? 0 : bajo + 0.02), n = ci.cuantos ?? Math.max(2, Math.round((y1 - y0) / 0.075) + 1), dx = ci.abre ? 0.012 + ci.abre * 0.4 : 0, linea = (x: number, paso: number) => { const q: P3[] = [], m: P3[] = []; for (let y = y1; y > y0; y -= paso) { const e = enFrente(x, y); if (e) { q.push(e.q); m.push(e.n); } } return { q: alisar(q, 2), n: alisar(m, 3).map(uni) }; };
    if (ci.tipo === 'cierre') for (const s of ci.abre ? [1, -1] : [0]) { const { q, n: m } = linea(s * dx, 0.02); if (q.length > 2) { if (ci.abre) piezasN.push(cinta(q, m, 0.007, 0.0022, 1)); if (s >= 0) piezasN.push(boton(mas(q[0], m[0], 0.002), m[0], 0.0055, 0, 0, 0.004)); } }
    else for (const x of ci.tipo === 'cruzado' ? [0.05, -0.05] : [dx]) for (let k = 0; k < n; k++) { const e = enFrente(x, y1 - 0.012 - ((y1 - y0 - 0.02) * k) / Math.max(1, n - 1)); if (!e) continue; if (ci.tipo === 'lazos') piezasN.push(mono(mas(e.q, e.n, 0.001), e.n, 0.05, 1)); else piezasN.push(boton(mas(e.q, e.n, ci.tapeta === false || ci.tipo === 'cruzado' ? 0.0004 : 0.0018), e.n, ci.tipo === 'cruzado' ? 0.011 : ci.tipo === 'broches' ? 0.0065 : 0.0062)); }
  }
  // --- Bolsillos con fuelle
  for (const b of r.bolsillos ?? []) if (b.tipo === 'cargo') for (const s of [1, -1]) {
    const m = medida(b), lado = (q: P3, n: P3, W: number, H: number, dy: number): number => { if (q[0] * s < 0.05 || n[0] * s < 0.15) return -0.02; const az = b.donde === 'muslo' ? h.ejePierna(s > 0 ? 0 : 1, q[1])[1] : h.centro(q[1]); return caja(q[2] - az, q[1] - m.y - dy, W, H, 0.01); }, z = b.detalle ? 1 : 0;
    const g = parche(base, (q, n) => lado(q, n, m.w, m.a, 0), 0.004, z, 0.016, (_q, d) => 0.009 * suave(0, 0.025, d)), f = parche(base, (q, n) => lado(q, n, m.w + 0.008, 0.05, m.a / 2 - 0.012), 0.0145, z, 0.016); if (g) piezasN.push(g); if (f) piezasN.push(f);
  }
  // --- Cintura, puños y bandas
  const k = r.cintura; if (k) {
    const y = k.y ?? r.tiro ?? 1.1, H = k.alto ?? 0.038, f = (q: P3) => { const d = r.tiro && k.y === undefined ? curvaTiro(r.tiro, h, q) : y + H / 2 - q[1]; return Math.min(d + 0.001, H - d); }; const g = k.cinto && parche(base, (q, _n, b) => (b > 0.4 ? -0.01 : f(q)), 0.004, 1, 0.02); if (g) piezasN.push(g);
    const ym = r.tiro && k.y === undefined ? r.tiro - H / 2 - 0.008 : y, e = enFrente(0, ym); if (e) { if (k.cinto) piezasN.push(hebilla(mas(e.q, e.n, 0.0045), e.n, H * 1.25, H * 1.2)); else if (k.lazo) piezasN.push(mono(mas(e.q, e.n, 0.004), e.n, 0.11, 1)); else if (k.cordon) for (const s of [1, -1]) { const q: P3[] = [], n: P3[] = []; for (let j = 0; j < 7; j++) { const v = enFrente(s * (0.012 + j * 0.002), ym - j * 0.012); if (v) { q.push(mas(v.q, v.n, j ? 0.002 : 0.004)); n.push(v.n); } } if (q.length > 3) piezasN.push(cinta(q, n, 0.006, 0.003, 1)); } else if (r.base === 'pantalon' && k.tipo !== 'elastico') piezasN.push(boton(mas(e.q, e.n, 0.0022), e.n, 0.008)); }
    if (k.presillas) for (const a of [0.45, -0.45, 1.5, -1.5, Math.PI]) { const yp = (k.y === undefined && r.tiro ? r.tiro + 0.012 * suave(0.2, -0.6, Math.cos(a)) - 0.008 * suave(0, 0.8, Math.cos(a)) : ym + H / 2) - H / 2 - 0.004, R = h.radio(yp, a) + 0.05, v = ap.en([Math.sin(a) * R, yp, h.centro(yp) + Math.cos(a) * R], 0.2); if (v) { const T: P3[] = [0.98, 0.33, -0.33, -1].map((o) => { const y = yp + (o * H) / 2, w = ap.en([v.q[0] * 1.02, y, v.q[2]], 0.06); return w ? [w.q[0], y, w.q[2]] : mas(v.q, [0, 1, 0], y - v.q[1]); }); piezasN.push(cinta(T, T.map(() => v.n), 0.009, k.cinto ? 0.0062 : 0.0042, 0)); } }
  }
  // --- Volados y moños
  const orilla = (m: number) => base.orillas().flatMap((l) => (l.filter((v) => base.m[v] === m).length > l.length * 0.6 ? [l] : []));
  if (r.manga?.volado) for (const l of orilla(M.manga)) { const s = base.en(l[0])[0] >= 0 ? 0 : 1, { o, d } = h.ejeBrazo(s, r.manga.largo), q = repartir(l.map((v) => base.en(v)), 0.009, true); piezasN.push(volado(q, true, r.manga.volado, r.manga.volado * 0.5, 9, (p) => { const v = resta(p, o), a = punto(v, d); return uni(mas(v, d, -a)); }, 0, () => [1, r.manga!.largo], () => d)); }
  if (r.ruedo?.volado) { const l = base.orillas().filter((v) => v.filter((i) => base.m[i] === M.ruedo).length > v.length * 0.6).sort((a, b) => b.length - a.length)[0]; if (l) { const q = repartir(l.map((v) => base.en(v)), 0.013, true); piezasN.push(volado(q, true, r.ruedo.volado, r.ruedo.volado * 0.55, 16, (p) => uni([p[0], 0, p[2] - h.centro(p[1])]), 0)); } }
  if (r.pierna?.volado) for (const l of orilla(M.pierna)) { const q = repartir(l.map((v) => base.en(v)), 0.013, true), s = q[0][0] >= 0 ? 0 : 1, [x, zz] = h.ejePierna(s, r.pierna.y); piezasN.push(volado(q, true, r.pierna.y - r.pierna.volado.y, r.pierna.volado.vuelo, 11, (p) => uni([p[0] - x, 0, p[2] - zz]), 0)); }
  if (r.ruedo?.flecos) for (const l of base.orillas().map((v) => v.filter((i) => base.m[i] === M.ruedo)).filter((v) => v.length > 20).map((v) => [...v].sort((a, b) => { const g = (i: number) => Math.atan2(base.en(i)[0], base.en(i)[2] - h.centro(1)); return g(a) - g(b); }))) { // Flecos: tiras finas de la misma tela
    const q = repartir(l.map((v) => base.en(v)), 0.0135, true), o = new Pano(), L = r.ruedo.flecos; q.forEach((p, i) => { if (r.cierre?.abre !== undefined && p[2] > 0.06 && Math.abs(p[0]) < 0.03) return; const a = q[(i + q.length - 1) % q.length], e = q[(i + 1) % q.length], x = uni([e[0] - a[0], 0, e[2] - a[2]]), n = uni([p[0], 0, p[2] - h.centro(p[1])]), k = Math.sin(i * 12.9898) * 0.5, F: number[][] = []; for (let f = 0; f <= 3; f++) { const u = f / 3, w = 0.0048 * (1 - 0.25 * u), y = p[1] + 0.004 - L * u * (1 + 0.1 * k), c: P3 = [p[0] + x[0] * k * 0.012 * u + n[0] * (0.001 + 0.006 * u), y, p[2] + x[2] * k * 0.012 * u + n[2] * (0.001 + 0.006 * u)]; F.push([-1, 1].map((g) => o.nuevo(mas(c, x, g * w), 0, y < 0.88 ? FALDA : 0))); } const t0 = o.tri.length; o.tejer(F, false); o.orientar(t0, () => n); }); piezasN.push(o); }
  for (const v of r.volados ?? []) {
    if (v.donde === 'escote') { const l = lineaCuello(base); if (l) { const q = alisar(repartir(l.q, 0.012, l.cerrado), 14, l.cerrado), m = q.length; let br = q.map((p) => { const e = ap.en(p); return e ? base.b[e.i] : 0; }); for (let k = 0; k < 6; k++) br = br.map((x, i) => (x * 2 + br[(i + 1) % m] + br[(i + m - 1) % m]) / 4); piezasN.push(volado(q, l.cerrado, v.largo, v.largo * 0.3, v.ondas ?? 16, (p) => { const n = ap.en(p)?.n ?? [0, 0, 1]; return uni([n[0], Math.max(0, n[1]) * 0.3, n[2]]); }, 0, (i) => [br[i], VOLANTE], undefined, ap)); } continue; }
    const m = 96, q: P3[] = []; for (let j = 0; j < m; j++) { const a = (j / m) * 2 * Math.PI, R = h.radio(v.y, a) + 0.06, e = ap.en([Math.sin(a) * R, v.y, h.centro(v.y) + Math.cos(a) * R], 0.16); q.push(e ? [e.q[0], v.y, e.q[2]] : [Math.sin(a) * (R - 0.055), v.y, h.centro(v.y) + Math.cos(a) * (R - 0.055)]); } piezasN.push(volado(alisar(q, 3, true), true, v.largo, v.largo * 0.45, v.ondas ?? 15, (p) => uni([p[0], 0, p[2] - h.centro(p[1])]), 0));
  }
  for (const l of r.lazos ?? []) { const y = l.y, a = l.atras ? Math.PI : 0, R = h.radio(y, a) + 0.08, e = l.atras ? ap.en([l.x, y, h.centro(y) - R], 0.35) : enFrente(l.x, y); if (e) piezasN.push(mono(mas(e.q, e.n, 0.002), e.n, l.tam, 1)); }
  if (r.peto) { const w = r.peto.ancho, y1 = (r.tiro ?? 1.1) + r.peto.alto, p = h.piel(r.tiro! - 0.03, 1.5, -1); p.cortar((i) => (0.35 - p.b[i]) * 0.1); p.dividir(0.02, 2); const N = p.normales(); for (let i = 0; i < p.n; i++) p.poner(i, mas(p.en(i), N[i], (r.separa ?? 0.004) + 0.003)); p.cortar((i) => { const q = p.en(i); return q[2] < 0.03 ? -0.02 : caja(q[0], q[1] - (r.tiro! - 0.03 + y1) / 2, w + (y1 - q[1]) * 0.25, y1 - r.tiro! + 0.03, 0.01); }); p.suavizar(14, 0.6).separar(h.man, (r.separa ?? 0.004) + 0.003); piezasN.push(p); const a2 = new Apoyo(p); for (const s of [1, -1]) { const A: P3 = [s * (w / 2 - 0.018), y1 - 0.015, 0.14], { q, n } = tirante(h, [a2.en(A)?.q ?? A, [s * 0.085, 1.43, 0.05], [s * 0.08, 1.475, 0], [s * 0.05, 1.3, -0.05], [s * 0.045, r.tiro! - 0.01, -0.03]], (r.separa ?? 0.004) + 0.004); piezasN.push(cinta(q, n, 0.032, 0.002, 0)); const e = a2.en(A); if (e) piezasN.push(boton(mas(e.q, e.n, 0.003), e.n, 0.009)); } }
  for (const p of piezasN) t.sumar(p);
}
void CADERA;

/** Vincula la tela al cuerpo y la guarda en el mismo formato que las piezas exportadas. */
export function vincular(t: Pano, r: Receta, h: Horma, escalas?: IndicePieza['escalas']): { bin: ArrayBuffer; entrada: IndicePieza } {
  const n = t.n, man = h.man, tipo = r.base === 'pantalon' || r.base === 'pollera' ? 'abajo' : 'arriba', ref = new Uint16Array(n * 3), w = new Float32Array(n * 3), d = new Float32Array(n * 3);
  // La falda va entre las dos piernas y la cadera, y pasa de una a otra sin saltos
  const colgar = (i: number, q: P3) => { const x = Math.max(0.03, Math.abs(q[0])), izq = suave(-0.13, 0.13, q[0]), k = suave(0.74, 0.88, q[1]), v = [man.cerca('abajo', x, Math.min(q[1], 0.79), q[2], 0, 2)[0], man.cerca('abajo', -x, Math.min(q[1], 0.79), q[2], 0, 2)[0], man.cerca('abajo', q[0], 0.89, q[2], 0, 2)[0]], pw = [izq * (1 - k), (1 - izq) * (1 - k), k]; for (let j = 0; j < 3; j++) { ref[i * 3 + j] = v[j]; w[i * 3 + j] = pw[j]; } for (let j = 0; j < 3; j++) d[i * 3 + j] = (q[j] - pw.reduce((a, f, m) => a + f * h.c.base[v[m] * 3 + j], 0)) * 10; };
  // Un volado que cruza de la espalda al brazo reparte su apoyo entre los dos
  const mecer = (i: number, q: P3) => { const b = suave(0.1, 0.9, t.b[i]), v = [man.cerca('arriba', q[0], q[1], q[2], 0, 2)[0], man.cerca('arriba', q[0], q[1], q[2], 1, 2)[0]], pw = [1 - b, b]; for (let j = 0; j < 3; j++) { ref[i * 3 + j] = v[Math.min(j, 1)]; w[i * 3 + j] = pw[j] ?? 0; } for (let j = 0; j < 3; j++) d[i * 3 + j] = (q[j] - pw.reduce((a, f, m) => a + f * h.c.base[v[m] * 3 + j], 0)) * 10; };
  // La capa se cortó sobre los brazos bajos: se guarda el punto que, al bajarlos, cae en ese lugar
  const abrigar = (i: number, q: P3) => {
    const b = t.b[i], v = [man.cerca('arriba', q[0] * 0.7, q[1], q[2], 0, 2)[0], man.cerca('arriba', Math.sign(q[0]) * 0.3, 1.27, q[2], 1, 2)[0]], pw = [1 - b, b, 0], P = new Float32Array(6), P0 = h.c.pesos; for (let j = 0; j < 3; j++) { ref[i * 3 + j] = v[Math.min(j, 1)]; w[i * 3 + j] = pw[j]; for (let k = 0; k < 6; k++) P[k] += pw[j] * P0[v[Math.min(j, 1)] * 6 + k]; }
    const x = q.slice(), y = new Float32Array(3); for (let g = 0; g < 14; g++) { y.set(x); h.c.posarBase(y, P, 1); for (let k = 0; k < 3; k++) x[k] += q[k] - y[k]; } for (let j = 0; j < 3; j++) d[i * 3 + j] = (x[j] - pw[0] * h.c.base[v[0] * 3 + j] - pw[1] * h.c.base[v[1] * 3 + j]) * 10;
  };
  for (let i = 0; i < n; i++) { const q = t.en(i); if (t.s[i] === VOLANTE) { mecer(i, q); continue; } if (t.s[i] === CAPA) { abrigar(i, q); continue; } if (t.s[i] === FALDA && q[1] < 0.88) { colgar(i, q); continue; } let [c] = man.cerca(tipo, q[0], q[1], q[2], t.b[i], 1.5); if (c < 0) c = 0; const a = man.apoyo(c, q); for (let j = 0; j < 3; j++) { ref[i * 3 + j] = a.ref[j]; w[i * 3 + j] = a.w[j]; d[i * 3 + j] = (q[j] - a.q[j]) * 10; } }
  // Paños: adelante y atrás por separado, para que los estampados caigan derechos
  const N = t.normales(), V = t.vecinos(); let f = N.map((v) => v[2]); for (let s = 0; s < 8; s++) f = f.map((x, i) => (V[i].length ? V[i].reduce((a, j) => a + f[j], 0) / V[i].length : x));
  const id = new Map<number, number>(), mapa: number[] = [], U: number[] = [], P: number[] = [], S = new Uint16Array(t.tri.length), Z: number[] = []; for (let k = 0; k < t.tri.length; k += 3) { const l = f[t.tri[k]] + f[t.tri[k + 1]] + f[t.tri[k + 2]] >= 0 ? 0 : 1, zt = t.tono(k); for (let j = 0; j < 3; j++) { const v = t.tri[k + j], c = (v * 2 + l) * 4 + (zt === 1 ? 2 : zt > 0 ? 1 : 0); let g = id.get(c); if (g === undefined) { g = mapa.length; id.set(c, g); mapa.push(v); U.push(Math.max(0, t.u[v * 2]), Math.max(0, t.u[v * 2 + 1])); const q = t.en(v); P.push(l ? -q[0] : q[0], 1 - q[1]); Z.push(Math.round(zt * 10)); } S[k + j] = g; } }
  const filos = new Set<number>((r.filo ?? []).map((k) => MARCAS[k])), filo = Uint8Array.from(t.m, (m) => (filos.has(m) ? 1 : 0)), campos: Campos = {}, trozos: [number, ArrayBufferView][] = []; let largo = 0; const TIPO = (x: ArrayBufferView) => (x instanceof Uint16Array ? 'uint16' : x instanceof Float32Array ? 'float32' : 'uint8');
  for (const [c, x] of [['ref', ref], ['w', w], ['d', d], ['uv', Float32Array.from(U)], ['pano', Float32Array.from(P)], ['mapa', Uint16Array.from(mapa)], ['tri', S], ['zona', Uint8Array.from(Z)], ['filo', filo]] as const) { campos[c] = { tipo: TIPO(x), desde: largo, largo: x.length }; trozos.push([largo, x]); largo = Math.ceil((largo + x.byteLength) / 4) * 4; }
  const bin = new ArrayBuffer(largo), B = new Uint8Array(bin); for (const [o, x] of trozos) B.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), o);
  const base = h.c.base, E: IndicePieza['escalas'] = {}; (['x', 'y', 'z'] as const).forEach((j, k) => { const [a, c] = ({ x: [5399, 11998], z: [962, 5320], y: [791, 881] } as const)[j]; E[j] = [a, c, Math.abs(base[a * 3 + k] - base[c * 3 + k]) * 10]; }); void escalas; return { bin, entrada: { archivo: '', campos, escalas: E } };
}
