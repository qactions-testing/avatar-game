import { Apoyo, cruz, mas, Pano, punto, resta, suave, uni, type P3 } from './pano.ts';
import type { Horma } from './horma.ts';

const largos = (q: P3[], cerrado = false): number[] => { const r = [0]; for (let i = 1; i < q.length + (cerrado ? 1 : 0); i++) r.push(r[i - 1] + Math.hypot(...resta(q[i % q.length], q[i - 1]))); return r; };
/** Reparte puntos parejos a lo largo de una línea. */
export function repartir(q: P3[], paso: number, cerrado = false): P3[] { const c = cerrado ? [...q, q[0]] : q, L = largos(c), t = L[L.length - 1], n = Math.max(2, Math.round(t / paso)), r: P3[] = []; let k = 0; for (let i = 0; i < (cerrado ? n : n + 1); i++) { const x = (i / n) * t; while (k < c.length - 2 && L[k + 1] < x) k++; const f = (x - L[k]) / (L[k + 1] - L[k] || 1); r.push(mas(c[k], resta(c[k + 1], c[k]), f)); } return r; }
export function alisar(q: P3[], pasos: number, cerrado = false): P3[] { let r = q; for (let s = 0; s < pasos; s++) { const a = r, n = a.length; r = a.map((v, i) => (!cerrado && (i === 0 || i === n - 1) ? v : ([0, 1, 2].map((k) => v[k] * 0.5 + (a[(i + n - 1) % n][k] + a[(i + 1) % n][k]) * 0.25) as P3))); } return r; }

/** Tira cosida sobre una superficie. `lomo`: cuánto abulta. */
export function cinta(q: P3[], n: P3[], ancho: number | ((f: number) => number), lomo: number, zona: number, b: (i: number) => [number, number] = () => [0, 0]): Pano {
  const o = new Pano(), W = (i: number) => (typeof ancho === 'number' ? ancho : ancho(i / (q.length - 1))) / 2, filas = q.map((p, i) => { const t = uni(resta(q[Math.min(q.length - 1, i + 1)], q[Math.max(0, i - 1)])), d = uni(cruz(n[i], t)), w = W(i), [bb, ss] = b(i); return [[-1, 0.0004], [-0.72, lomo], [0.72, lomo], [1, 0.0004]].map(([x, h]) => o.nuevo(mas(mas(p, d, x * w), n[i], h), bb, ss, zona)); });
  o.tejer(filas, false); o.orientar(0, (p) => { let m = 9, k = 0; q.forEach((v, i) => { const d = Math.hypot(...resta(v, p)); if (d < m) { m = d; k = i; } }); return n[k]; }); return o;
}
/** Botón: disco apenas abombado. */
export function boton(q: P3, n: P3, r: number, b = 0, s = 0, alto = 0.0022): Pano {
  const o = new Pano(), x = uni(cruz([0, 1, 0], n)), y = cruz(n, x), aro = (e: number, h: number) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return o.nuevo(mas(mas(mas(q, x, Math.cos(a) * r * e), y, Math.sin(a) * r * e), n, h), b, s, 1); }), f = [aro(1, 0.0004), aro(1, alto), aro(0.72, alto * 1.15), aro(0.6, alto * 0.75)], c = o.nuevo(mas(q, n, alto * 0.75), b, s, 1); o.tejer(f, true); for (let i = 0; i < 12; i++) o.tri.push(f[3][i], f[3][(i + 1) % 12], c); o.orientar(0, () => n); return o;
}
/** Hebilla rectangular hueca. */
export function hebilla(q: P3, n: P3, w: number, h: number, g = 0.004): Pano {
  const o = new Pano(), x = uni(cruz([0, 1, 0], n)), y = cruz(n, x), marco = (e: number, z: number) => [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([a, b]) => o.nuevo(mas(mas(mas(q, x, a * (w / 2 - e)), y, b * (h / 2 - e)), n, z), 0, 0, 1)); o.tejer([marco(0, 0.0005), marco(0, 0.004), marco(g, 0.0045), marco(g, 0.0005)], true); o.orientar(0, (p) => mas(n, uni(resta(p, q)), 0.4)); return o;
}
/** Parche: copia el pedazo de tela donde `f` es positiva y lo cose encima, con canto. */
export function parche(t: Pano, f: (q: P3, n: P3, b: number, s: number) => number, alto: number, zona: number, fino = 0.014, bulto?: (q: P3, d: number) => number): Pano | null {
  const N = t.normales(), F = Array.from({ length: t.n }, (_, i) => f(t.en(i), N[i], t.b[i], t.s[i])), o = t.copia(); o.m = o.m.map(() => 0); const T: number[] = []; const cerca = (i: number) => F[i] > -0.05; for (let k = 0; k < o.tri.length; k += 3) if (cerca(o.tri[k]) && cerca(o.tri[k + 1]) && cerca(o.tri[k + 2])) T.push(o.tri[k], o.tri[k + 1], o.tri[k + 2]); if (!T.length) return null; o.tri = T; o.limpiar().dividir(fino, 2);
  const M = o.normales(), G = Array.from({ length: o.n }, (_, i) => f(o.en(i), M[i], o.b[i], o.s[i])); o.cortar((i) => G[i]); if (!o.tri.length) return null; const K = o.normales(), orillas = o.orillas(), pos = Array.from({ length: o.n }, (_, i) => o.en(i)), D = pos.map((q, i) => f(q, K[i], o.b[i], o.s[i]));
  for (let i = 0; i < pos.length; i++) { o.poner(i, mas(pos[i], K[i], alto + (bulto?.(pos[i], D[i]) ?? 0))); o.z[i] = zona; o.u[i * 2] = o.u[i * 2 + 1] = -1; }
  for (const l of orillas) { const t0 = o.tri.length, abajo = l.map((v) => o.nuevo(mas(pos[v], K[v], 0.0003), o.b[v], o.s[v], zona)); o.tejer([l, abajo], true); /* canto con la misma vuelta que la orilla */ const a = o.tri.slice(t0), usa = new Set<number>(); for (let k = 0; k < t0; k += 3) for (let j = 0; j < 3; j++) usa.add(o.tri[k + j] * 1e6 + o.tri[k + ((j + 1) % 3)]); if (usa.has(a[0] * 1e6 + a[1]) || usa.has(a[1] * 1e6 + a[2]) || usa.has(a[2] * 1e6 + a[0])) for (let k = t0; k < o.tri.length; k += 3) [o.tri[k + 1], o.tri[k + 2]] = [o.tri[k + 2], o.tri[k + 1]]; }
  return o;
}
/** Rectángulo de puntas redondeadas: positivo adentro. `pico`: baja en el medio, como un bolsillo de jean. */
export const caja = (x: number, y: number, w: number, h: number, r = 0.012, pico = 0): number => { const y2 = y < 0 ? y + pico * (1 - Math.min(1, Math.abs(x) / (w / 2))) * Math.min(1, -y / (h / 2)) : y, a = Math.abs(x) - w / 2 + r, b = Math.abs(y2) - h / 2 + r; return -(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r); };

/** Línea de escote, de una punta a la otra pasando por atrás, con los puntos de la tela por donde pasa. Arranca adelante. */
export function lineaCuello(t: Pano, marca = 1): { q: P3[]; ids: number[]; cerrado: boolean } | null {
  const c = t.camino(marca); if (!c) return null; let l = c.l; if (c.cerrado) { let k = 0, m = 9; l.forEach((v, i) => { const q = t.en(v), d = Math.abs(q[0]) + (q[2] < 0.03 ? 1 : 0); if (d < m) { m = d; k = i; } }); l = [...l.slice(k), ...l.slice(0, k)]; if (t.en(l[1])[0] < t.en(l[l.length - 1])[0]) l = [l[0], ...l.slice(1).reverse()]; } else if (t.en(l[0])[0] < t.en(l[l.length - 1])[0]) l = [...l].reverse();
  return { q: alisar(l.map((v) => t.en(v)), 2, c.cerrado), ids: l, cerrado: c.cerrado };
}
/** Cuello por perfil: en cada punto de la línea, una serie de corrimientos hacia afuera, arriba y a lo largo. */
export function porPerfil(q: P3[], cerrado: boolean, perfil: (f: number, d: number) => [number, number, number?][], zona: number, choca: Apoyo | null, ids: number[], medio: P3 = [0, 1.475, 0.018], aire0 = 0.0025): Pano {
  const o = new Pano(), n = q.length, L = largos(q, cerrado), total = L[L.length - 1], filas: number[][] = [];
  q.forEach((p, i) => {
    const f = L[i] / total, u = 1 - Math.abs(2 * f - 1), d = Math.min(L[i], total - L[i]), R = perfil(u, d), rad = uni([p[0] - medio[0], 0, p[2] - medio[2]]), tg = uni(resta(q[cerrado ? (i + 1) % n : Math.min(n - 1, i + 1)], q[cerrado ? (i + n - 1) % n : Math.max(0, i - 1)])), s = f < 0.5 ? 1 : -1;
    R.forEach(([fuera, sube, largo = 0], k) => { let v = mas(mas(mas(p, rad, fuera), [0, 1, 0], sube), tg, largo * s); if (choca && k) { const a = choca.en(v, 0.06); if (a) { const h = punto(resta(v, a.q), a.n), aire = k === R.length - 1 ? 0.001 : aire0; if (h < aire && punto(a.n, [rad[0] * 0.5, 0.86, rad[2] * 0.5]) > -0.2) v = mas(v, a.n, aire - h); } } (filas[k] ??= []).push(o.nuevo(v, 0, 0, zona)); });
  });
  o.tejer(filas, cerrado); if (choca) { const F = new Set([...filas[0], ...filas[filas.length - 1]]); o.suavizar(1, 0.4, (i) => (F.has(i) ? 0 : 1)); } o.orientar(0, (p) => uni([p[0] - medio[0], 0.3, p[2] - medio[2]])); ids.forEach((v, i) => o.cosido.push([filas[0][i], v])); return o;
}
/** Solapa, cuello bebé, volado chato: tela apoyada que sale desde la línea hacia afuera, copiando lo que tiene debajo. */
export function tendido(q: P3[], cerrado: boolean, ancho: (d: number, f: number, total: number) => number, a: Apoyo, zona: number, alto = 0.004, filas = 5, dir?: (p: P3, i: number, d: P3) => P3): Pano {
  const o = new Pano(), n = q.length, L = largos(q, cerrado), total = L[L.length - 1], c: P3 = [0, 0, 0]; for (const p of q) for (let k = 0; k < 3; k++) c[k] += p[k] / n; const F: number[][] = Array.from({ length: filas + 1 }, () => []);
  let voto = 0, D = q.map((p, i): P3 => { const t = uni(resta(q[cerrado ? (i + 1) % n : Math.min(n - 1, i + 1)], q[cerrado ? (i + n - 1) % n : Math.max(0, i - 1)])), m = a.en(p)?.n ?? [0, 0, 1]; const d = cruz(t, m); voto += punto(d, resta(p, c)); return uni(d); }); /* El lado de afuera es el mismo en toda la vuelta */ if (voto < 0) D = D.map((d): P3 => [-d[0], -d[1], -d[2]]); if (dir) D = D.map((d, i) => dir(q[i], i, d)); D = alisar(D, 3, cerrado).map(uni);
  q.forEach((p, i) => { const w = ancho(Math.min(L[i], total - L[i]), L[i] / total, total); let v = p, d = D[i]; for (let k = 0; k <= filas; k++) { const e = a.en(v), h = k ? alto * (k === 1 ? 1.5 : 1) : 0.0012, x = e ? mas(e.q, e.n, h) : v; F[k].push(o.nuevo(x, 0, 0, zona)); if (e) d = uni(mas(d, e.n, -punto(d, e.n))); v = mas(e ? e.q : v, d, w / filas); } });
  // La punta de afuera vuelve a apoyarse: da espesor
  const u = F[filas].map((i) => { const e = a.en(o.en(i)); return o.nuevo(e ? mas(e.q, e.n, 0.0004) : o.en(i), 0, 0, zona); }); F.push(u); o.tejer(F, cerrado); o.orientar(0, (p) => a.en(p)?.n ?? [0, 0, 1]); return o;
}
/** Volado: cae desde una línea haciendo ondas. */
export function volado(q: P3[], cerrado: boolean, largo: number, vuelo: number, ondas: number, afuera: (p: P3) => P3, zona: number, datos: (i: number) => [number, number] = () => [0, 0], baja: (p: P3) => P3 = () => [0, -1, 0], choca?: Apoyo): Pano {
  const o = new Pano(), n = q.length, F: number[][] = []; for (let k = 0; k <= 4; k++) { const t = k / 4; F.push(q.map((p, i) => { const f = i / n, w = Math.sin(f * ondas * 2 * Math.PI + 0.6 * Math.sin(f * 17)), s = afuera(p), d = baja(p), [b, a] = datos(i); const sale = 0.003 + vuelo * (0.45 * Math.pow(t, 0.8) + 0.4 * t * (w + 0.6)); let v = mas(mas(p, d, largo * t * (1 + 0.04 * w)), s, sale); if (choca) for (let e = 0; e < 3; e++) { const x = choca.en(v, 0.14); if (!x) break; const h = punto(resta(v, x.q), x.n), falta = 0.003 + 0.006 * t + vuelo * 0.25 * t * (w + 1.2) - h; if (falta <= 0) break; v = mas(v, x.n, falta); } return o.nuevo(v, b, a, zona); })); } o.tejer(F, cerrado); o.orientar(0, afuera); if (choca) o.suavizar(3, 0.5); return o;
}
/** Moño de tela: dos lazos, nudo y puntas. */
export function mono(q: P3, n: P3, tam: number, zona = 1, puntas = true): Pano {
  const o = new Pano(), x = uni(cruz([0, 1, 0], n)), y = cruz(n, x), en = (a: number, b: number, c: number): P3 => mas(mas(mas(q, x, a * tam), y, b * tam), n, c * tam + 0.002);
  for (const s of [1, -1]) { const F: number[][] = []; for (let k = 0; k <= 10; k++) { const a = (k / 10) * 2 * Math.PI, r = Math.sin(a / 2), X = s * (0.05 + 0.5 * r * r), Z = 0.13 + 0.15 * Math.sin(a), h = 0.09 + 0.2 * r; F.push([1, 0.5, 0, -0.5, -1].map((e) => o.nuevo(en(X, e * h + 0.04 * r, Z + 0.05 * (1 - e * e) * r), 0, 0, zona))); } o.tejer(F, false);
    if (puntas) { const G: number[][] = []; for (let k = 0; k <= 5; k++) { const t = k / 5; G.push([1, 0, -1].map((e) => o.nuevo(en(s * (0.05 + 0.24 * t) + e * (0.05 + 0.07 * t), -0.05 - 0.75 * t - (e * s < 0 ? 0 : 0.08) * t, 0.06 + 0.05 * Math.sin(t * 5)), 0, 0, zona))); } o.tejer(G, false); } }
  const N: number[][] = []; for (let k = 0; k <= 4; k++) { const e = (k / 2 - 1) * 0.11; N.push(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI; return o.nuevo(en(Math.cos(a) * 0.075, e, 0.15 + Math.sin(a) * 0.1), 0, 0, zona); })); } o.tejer(N, true); return o;
}
/** Línea sobre el cuerpo que pasa por unos puntos guía y queda tirante, como un bretel. */
export function tirante(h: Horma, guia: P3[], sep: number, paso = 0.012): { q: P3[]; n: P3[] } {
  let q = repartir(guia, paso); const nor: P3[] = []; for (let v = 0; v < 24; v++) { q = alisar(q, 2); q = q.map((p, i) => { const [m, d] = h.man.cerca('arriba', p[0], p[1], p[2], 0.3, 0.3); if (m < 0) return p; const n = h.man.normal(m) as P3; nor[i] = n; const falta = sep - d; if (i === 0 || i === q.length - 1) return falta > 0 ? mas(p, n, falta) : p; return falta > 0 ? mas(p, n, falta) : mas(p, n, falta * 0.6); }); }
  q = alisar(q, 4); let N = q.map((_, i) => nor[i] ?? [0, 0, 1]); N = alisar(N, 6).map(uni); return { q, n: N };
}
export { suave };
