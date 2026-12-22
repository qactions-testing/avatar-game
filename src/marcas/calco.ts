import { desplegar } from '../pintura/desplegar.ts';
import type { Logo, Prenda } from '../prendas/prenda.ts';
import { normales } from '../nucleo/malla.ts';

/** Coordenadas del logo sobre la prenda, en metros desde su centro, por vértice de forma. `sirve` en 0: ahí no llega. */
export function calcar(p: Prenda, l: Logo, radio: number): { d: Float32Array; sirve: Uint8Array } {
  const n = p.cantidad, normal = new Float32Array(n * 3), pos = p.ajustada, T = p.triForma, sirve = new Uint8Array(n); normales(pos, T, normal);
  const tri = Math.min(l.tri, T.length / 3 - 1), d = desplegar({ pos, normal, vec: p.vec, triForma: T }, { tri, a: l.a, b: l.b }, radio, n);
  for (let i = 0; i < n; i++) if (Number.isFinite(d[i * 2])) sirve[i] = 1;
  // Tapetas, bolsillos y piezas sueltas: no están unidas a la tela pero el dibujo las cruza igual
  const v = [T[tri * 3], T[tri * 3 + 1], T[tri * 3 + 2]], w = [1 - l.a - l.b, l.a, l.b], o = [0, 1, 2].map((k) => v.reduce((s, q, j) => s + w[j] * pos[q * 3 + k], 0)), hechos: number[] = []; for (let i = 0; i < n; i++) if (sirve[i]) hechos.push(i);
  const ejes = marco(d, pos, normal, p, hechos);
  for (let i = 0; i < n; i++) {
    if (sirve[i] || Math.hypot(pos[i * 3] - o[0], pos[i * 3 + 1] - o[1], pos[i * 3 + 2] - o[2]) > radio) continue; let m = -1, md = 0.03; for (const j of hechos) { const h = Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]); if (h < md && normal[i * 3] * normal[j * 3] + normal[i * 3 + 1] * normal[j * 3 + 1] + normal[i * 3 + 2] * normal[j * 3 + 2] > 0.4) { md = h; m = j; } }
    const e = m < 0 ? undefined : ejes(m); if (!e) continue; sirve[i] = 1; for (let k = 0; k < 2; k++) d[i * 2 + k] = d[m * 2 + k] + [0, 1, 2].reduce((s, q) => s + e[k * 3 + q] * (pos[i * 3 + q] - pos[m * 3 + q]), 0);
  }
  // Del otro lado del brazo o del cuerpo el despliegue se corta: esos triángulos no llevan dibujo
  const roto: number[] = []; for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + ((k + 1) % 3)]; if (!sirve[a] || !sirve[b]) continue; if (Math.hypot(d[a * 2] - d[b * 2], d[a * 2 + 1] - d[b * 2 + 1]) > 2.5 * Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) + 1e-3) { roto.push(T[t], T[t + 1], T[t + 2]); break; } }
  for (const i of roto) sirve[i] = 0; for (let i = 0; i < n * 2; i++) if (!Number.isFinite(d[i])) d[i] = 9; return { d, sirve };
}
/** Hacia dónde crecen las dos coordenadas del dibujo en un punto ya resuelto. */
function marco(d: Float32Array, pos: Float32Array, N: Float32Array, p: Prenda, hechos: number[]): (i: number) => number[] | undefined {
  const s = new Set(hechos), cache = new Map<number, number[] | undefined>(); return (i) => {
    if (cache.has(i)) return cache.get(i); const l: number[] = []; for (let j = p.vec.ini[i]; j < p.vec.ini[i + 1]; j++) if (s.has(p.vec.lista[j])) l.push(p.vec.lista[j]); const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], g = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], pn = g[0] * n[0] + g[1] * n[1] + g[2] * n[2], y = g.map((x, k) => x - pn * n[k]), ly = Math.hypot(...y); for (let k = 0; k < 3; k++) y[k] /= ly; const x = [y[1] * n[2] - y[2] * n[1], y[2] * n[0] - y[0] * n[2], y[0] * n[1] - y[1] * n[0]];
    let A = 0, B = 0, C = 0; const R = [0, 0, 0, 0]; for (const j of l) { const e = [0, 1, 2].map((k) => pos[j * 3 + k] - pos[i * 3 + k]), a = e[0] * x[0] + e[1] * x[1] + e[2] * x[2], b = e[0] * y[0] + e[1] * y[1] + e[2] * y[2]; A += a * a; B += a * b; C += b * b; for (let k = 0; k < 2; k++) { const q = d[j * 2 + k] - d[i * 2 + k]; R[k * 2] += a * q; R[k * 2 + 1] += b * q; } }
    const D = A * C - B * B; let r: number[] | undefined; if (l.length > 1 && D > 1e-14) { const G = [0, 1].flatMap((k) => [(R[k * 2] * C - R[k * 2 + 1] * B) / D, (R[k * 2 + 1] * A - R[k * 2] * B) / D]), m = G[0] * G[3] - G[1] * G[2] < 0 ? -1 : 1, an = Math.atan2(G[2] - m * G[1], G[0] + m * G[3]), co = Math.cos(an), se = Math.sin(an); /* solo el giro: si la medida local viene torcida, no estira el dibujo */ r = [...x.map((q, k) => co * q - m * se * y[k]), ...x.map((q, k) => se * q + m * co * y[k])]; } cache.set(i, r); return r;
  };
}
/** Lugares de siempre, buscados en la prenda: punto del cuerpo base y hacia dónde mira. */
export const LUGARES = { pecho: [0, 1.27, 0.2, 0, 0, 1], pechoIzq: [0.085, 1.3, 0.2, 0, 0, 1], espalda: [0, 1.32, -0.2, 0, 0, -1], manga: [0.235, 1.375, 0.04, 0.8, 0.6, 0], cintura: [0.09, 0.98, 0.2, 0, 0, 1], muslo: [0.14, 0.72, 0.15, 0.3, 0, 1], bolsillo: [0.12, 0.93, -0.2, 0, 0, -1], costado: [0.2, 0.035, 0.05, 1, 0, 0],
  frente: [0, 1.735, 0.25, 0, 0, 1], lado: [0.25, 1.735, 0.05, 1, 0, 0], nuca: [0, 1.7, -0.2, 0, 0, -1], cristal: [0.05, 1.645, 0.25, 0, 0, 1], patilla: [0.2, 1.66, 0.06, 1, 0, 0], oreja: [0.2, 1.655, 0.035, 1, 0, 0], dorso: [0.56, 1.06, 0.27, 0.85, 0.35, 0.35] } as const;
export type Lugar = keyof typeof LUGARES;
/** Lado mayor de un logo recién puesto, en metros. */
export const TAMANO: Record<Lugar, number> = { pecho: 0.2, pechoIzq: 0.075, espalda: 0.26, manga: 0.075, cintura: 0.06, muslo: 0.11, bolsillo: 0.08, costado: 0.055, frente: 0.055, lado: 0.045, nuca: 0.05, cristal: 0.01, patilla: 0.012, oreja: 0.03, dorso: 0.035 };
const PROPIOS: Partial<Record<string, Lugar[]>> = { cabeza: ['frente', 'lado', 'nuca'], lentes: ['cristal', 'patilla'], orejas: ['oreja'], manos: ['dorso'], espalda: ['espalda'] };
export const lugaresDe = ({ tipo, corte, lugar }: { tipo: string; corte?: { cuelga: string; dobla?: string }; lugar?: string }): Lugar[] => (PROPIOS[lugar ?? ''] ?? (tipo === 'calzado' ? ['costado'] : tipo === 'abajo' || corte?.cuelga === 'cintura' ? ['muslo', 'bolsillo', 'cintura'] : corte?.dobla === 'mangas' ? ['pecho', 'pechoIzq', 'espalda', 'manga'] : ['pecho', 'pechoIzq', 'espalda']));
/** Triángulo de la prenda que corresponde a un lugar. */
export function buscarLugar(p: Prenda, l: Lugar): Pick<Logo, 'tri' | 'a' | 'b'> {
  const [x, y, z, nx, ny, nz] = LUGARES[l], T = p.triForma, P = p.neutra, ln = Math.hypot(nx, ny, nz); let m = 0, md = 1e9;
  for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3], q = [0, 1, 2].map((k) => (P[a + k] + P[b + k] + P[c + k]) / 3), u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], g = Math.hypot(...n) || 1, mira = (n[0] * nx + n[1] * ny + n[2] * nz) / g / ln; if (mira < 0.2) continue;
    // Lo que importa es el lugar visto de frente; de varias capas, la de más afuera
    const e = [q[0] - x, q[1] - y, q[2] - z], h = (e[0] * nx + e[1] * ny + e[2] * nz) / ln, lado = h < -0.25 ? 9 /* es del otro lado del cuerpo */ : Math.sqrt(Math.max(0, e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - h * h)), s = lado * lado - h * 0.004 + (1 - mira) * 0.0006; if (s < md) { md = s; m = t / 3; } }
  return { tri: m, a: 1 / 3, b: 1 / 3 };
}
