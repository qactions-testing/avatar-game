import { Grilla } from '../cuerpo/grilla.ts';
import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Campos, IndicePieza } from '../nucleo/binario.ts';
import type { Crudo } from './modelo.ts';
import { Falla, SIN_RETOQUE, type Retoque, type TipoModelo } from './tipos.ts';

/** Lugar encontrado para el modelo en el cuerpo base. */
export interface Encaje { vuelta: number; parado: number; s: number; ax: number; az: number; y: number; z: number; x: number; giro: number; brazos: number; piernas: number; costo: number }
/** Celda de la textura final. `doble`: el dibujo va repetido 2×2. Sin `imagen`, color liso. */
export interface Lamina { material: number; x: number; y: number; w: number; h: number; doble: boolean }
/** Modelo soldado y aliviado, todavía en sus medidas. */
export interface Limpio { pos: Float32Array; uv: Float32Array; tri: Uint32Array; laminas: Lamina[]; /** Triángulos que traía. */ traia: number; /** Pasó por la reducción o la subdivisión. */ cambio: 'reducido' | 'dividido' | null }
export type Simplificar = (tri: Uint32Array, pos: Float32Array, uv: Float32Array, meta: number) => Uint32Array;

const suave = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, G = Math.PI / 180;
/** Bajada del brazo del cuerpo base, en grados. */ const BRAZO = 47;
const META = { arriba: 8000, abajo: 8000, vestidos: 9000, abrigo: 9000, calzado: 4500 };

// ---------- Limpieza ----------
/** Une vértices repetidos, saca triángulos nulos, arma una sola textura y baja (o sube) la cantidad de triángulos. */
export function limpiar(m: Crudo, partes: number[], tipo: TipoModelo, simplificar: Simplificar): Limpio {
  const T: number[] = [], M: number[] = []; for (const k of partes) { const p = m.partes[k]; if (!p) continue; for (let t = p.desde; t < p.desde + p.cuantos; t++) { T.push(m.tri[t * 3], m.tri[t * 3 + 1], m.tri[t * 3 + 2]); M.push(p.material); } }
  if (!T.length) throw new Falla('vacio'); const traia = M.length, usados = [...new Set(M)];
  // Un solo material con dibujo conserva su despliegue; varios se reparten en una grilla
  const doble = new Set<number>(), uvs = new Float32Array(T.length * 2), solo = usados.length === 1 && !!m.uv && !!m.materiales[usados[0]].imagen;
  for (let t = 0; t < T.length; t += 3) { const u = [0, 1, 2].map((k) => (m.uv ? [m.uv[T[t + k] * 2], m.uv[T[t + k] * 2 + 1]] : [0, 0])); if (!solo) for (const e of [0, 1]) { const b = Math.floor(Math.min(u[0][e], u[1][e], u[2][e]) + 1e-6); for (const q of u) q[e] -= b; if (Math.max(u[0][e], u[1][e], u[2][e]) > 1.0001) doble.add(M[t / 3]); } for (let k = 0; k < 3; k++) { uvs[(t + k) * 2] = u[k][0]; uvs[(t + k) * 2 + 1] = u[k][1]; } }
  const c = Math.ceil(Math.sqrt(usados.length)), f = Math.ceil(usados.length / c), laminas: Lamina[] = usados.map((q, i) => ({ material: q, x: (i % c) / c, y: Math.floor(i / c) / f, w: 1 / c, h: 1 / f, doble: doble.has(q) }));
  if (!solo) for (let i = 0; i < T.length; i++) { const l = laminas[usados.indexOf(M[Math.floor(i / 3)])], k = l.doble ? 0.5 : 1, liso = !m.materiales[l.material].imagen, en = (v: number) => (liso ? 0.5 : 0.01 + 0.98 * Math.max(0, Math.min(1, v * k))); uvs[i * 2] = l.x + l.w * en(uvs[i * 2]); uvs[i * 2 + 1] = l.y + l.h * en(uvs[i * 2 + 1]); }
  const mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30]; for (const v of T) for (let k = 0; k < 3; k++) { const x = m.pos[v * 3 + k]; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; }
  const lado = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]); if (!(lado > 0)) throw new Falla('vacio'); const e = lado * 2e-5, pos: number[] = [], uv: number[] = [], id = new Map<string, number>(); let tri: number[] = [];
  const v = T.map((q, i) => { const p = [0, 1, 2].map((k) => Math.round((m.pos[q * 3 + k] - mn[k]) / e)), k = `${p}|${Math.round(uvs[i * 2] * 8192)},${Math.round(uvs[i * 2 + 1] * 8192)}`; let n = id.get(k); if (n === undefined) { n = pos.length / 3; id.set(k, n); pos.push(p[0] * e + mn[0], p[1] * e + mn[1], p[2] * e + mn[2]); uv.push(uvs[i * 2], uvs[i * 2 + 1]); } return n; });
  const igual = (a: number, b: number) => pos[a * 3] === pos[b * 3] && pos[a * 3 + 1] === pos[b * 3 + 1] && pos[a * 3 + 2] === pos[b * 3 + 2];
  for (let t = 0; t < v.length; t += 3) if (!igual(v[t], v[t + 1]) && !igual(v[t + 1], v[t + 2]) && !igual(v[t], v[t + 2])) tri.push(v[t], v[t + 1], v[t + 2]); if (!tri.length) throw new Falla('vacio');
  let cambio: Limpio['cambio'] = null; const meta = META[tipo]; if (tri.length / 3 > meta * 1.1) { tri = [...simplificar(Uint32Array.from(tri), Float32Array.from(pos), Float32Array.from(uv), meta)]; cambio = 'reducido'; }
  // Muy pocos triángulos: no podría doblarse con el cuerpo
  for (let n = 0; n < 4 && tri.length / 3 < meta / 4; n++) { const d = dividir(pos, uv, tri, lado * (tipo === 'calzado' ? 0.05 : 0.035)); if (!d) break; tri = d; cambio = 'dividido'; }
  return { ...compactar(pos, uv, tri), laminas: solo ? [] : laminas, traia, cambio };
}
function dividir(pos: number[], uv: number[], tri: number[], max: number): number[] | null {
  const L = (a: number, b: number) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]), medio = new Map<string, number>(), s: number[] = []; let hubo = false;
  const m = (a: number, b: number): number => { if (L(a, b) <= max) return -1; hubo = true; const k = a < b ? `${a},${b}` : `${b},${a}`; let n = medio.get(k); if (n === undefined) { n = pos.length / 3; medio.set(k, n); for (let q = 0; q < 3; q++) pos.push((pos[a * 3 + q] + pos[b * 3 + q]) / 2); uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); } return n; };
  for (let t = 0; t < tri.length; t += 3) { let q = [tri[t], tri[t + 1], tri[t + 2]], e = [m(q[0], q[1]), m(q[1], q[2]), m(q[2], q[0])]; const n = e.filter((x) => x >= 0).length;
    if (!n) s.push(...q); else if (n === 3) s.push(q[0], e[0], e[2], e[0], q[1], e[1], e[2], e[1], q[2], e[0], e[1], e[2]); else { while (n === 1 ? e[0] < 0 : e[2] >= 0) { q = [q[1], q[2], q[0]]; e = [e[1], e[2], e[0]]; } if (n === 1) s.push(q[0], e[0], q[2], e[0], q[1], q[2]); else s.push(q[0], e[0], q[2], e[0], e[1], q[2], e[0], q[1], e[1]); } }
  return hubo ? s : null;
}
function compactar(pos: ArrayLike<number>, uv: ArrayLike<number>, tri: ArrayLike<number>): { pos: Float32Array; uv: Float32Array; tri: Uint32Array } {
  const id = new Map<number, number>(), t = Uint32Array.from(tri, (v) => { let n = id.get(v); if (n === undefined) id.set(v, (n = id.size)); return n; }), p = new Float32Array(id.size * 3), u = new Float32Array(id.size * 2); for (const [v, n] of id) { for (let k = 0; k < 3; k++) p[n * 3 + k] = pos[v * 3 + k]; for (let k = 0; k < 2; k++) u[n * 2 + k] = uv[v * 2 + k]; } return { pos: p, uv: u, tri: t };
}

// ---------- El cuerpo, por partes ----------
/** Superficie del cuerpo base partida en miembros: una manga nunca se apoya en la cintura ni una pierna en la otra. */
export class Maniqui {
  readonly art: Float64Array; private g: Record<string, { grilla: Grilla; ids: number[]; pos: Float32Array }> = {}; private n = new Float32Array(NB * 3); private porVertice: number[][] = [];
  constructor(private c: Cuerpo) {
    this.art = c.articulaciones(true); const B = c.base, T = c.triForma, N = this.n; for (let v = 0; v < NB; v++) this.porVertice.push([]);
    for (let t = 0; t < T.length; t += 3) { const [a, b, d] = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3], u = [0, 1, 2].map((k) => B[b + k] - B[a + k]), w = [0, 1, 2].map((k) => B[d + k] - B[a + k]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [a, b, d]) { this.porVertice[v / 3].push(t); for (let k = 0; k < 3; k++) N[v + k] += x[k]; } }
    for (let i = 0; i < NB * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; for (let k = 0; k < 3; k++) N[i + k] /= l; }
    const l: Record<string, number[]> = { brazo0: [], brazo1: [], tronco: [], pierna0: [], pierna1: [], pie0: [], pie1: [] };
    for (let v = 0; v < NB; v++) { const x = B[v * 3], y = B[v * 3 + 1], p = c.pesos, a = p[v * 6] + p[v * 6 + 1] + p[v * 6 + 2] + p[v * 6 + 3], s = x >= 0 ? 0 : 1; if (y > 1.53 || Math.abs(x) > 0.56) continue; if (a > 128) l[`brazo${s}`].push(v); else { if (y > 0.83) l.tronco.push(v); if (y < 0.9) l[`pierna${s}`].push(v); if (y < 0.5) l[`pie${s}`].push(v); } }
    for (const [k, ids] of Object.entries(l)) { const pos = new Float32Array(ids.length * 3); ids.forEach((v, i) => { for (let q = 0; q < 3; q++) pos[i * 3 + q] = B[v * 3 + q]; }); const grilla = new Grilla(0.03); grilla.armar(pos, ids.length); this.g[k] = { grilla, ids, pos }; }
  }
  private zonas(tipo: TipoModelo, x: number, y: number, brazo: number): string[] { const s = x >= 0 ? 0 : 1; if (tipo === 'calzado') return [`pie${s}`]; if (tipo !== 'abajo' && brazo > 0.6) return [`brazo${s}`]; const r = y > 0.88 ? ['tronco'] : y < 0.8 ? [`pierna${s}`] : ['tronco', `pierna${s}`]; if (tipo !== 'abajo' && brazo > 0.15) r.push(`brazo${s}`); return r; }
  /** Punto de piel más cercano y distancia con signo (negativa: adentro). Fuera de alcance, -1. */
  cerca(tipo: TipoModelo, x: number, y: number, z: number, brazo: number, radio = 0.3): [number, number] {
    let m = -1, md = radio; for (const k of this.zonas(tipo, x, y, brazo)) { const { grilla, ids, pos } = this.g[k], i = grilla.cercano(x, y, z, md); if (i >= 0) { md = Math.hypot(x - pos[i * 3], y - pos[i * 3 + 1], z - pos[i * 3 + 2]); m = ids[i]; } }
    if (m < 0) return [-1, radio]; const B = this.c.base, N = this.n, h = (x - B[m * 3]) * N[m * 3] + (y - B[m * 3 + 1]) * N[m * 3 + 1] + (z - B[m * 3 + 2]) * N[m * 3 + 2]; return [m, h < 0 && md < 0.12 ? -Math.abs(h) : md];
  }
  /** Triángulo de piel que le toca a un punto, con sus tres pesos. */
  apoyo(v: number, p: number[]): { ref: number[]; w: number[]; q: number[] } {
    const T = this.c.triForma, B = this.c.base; let r = { ref: [v, v, v], w: [1, 0, 0], q: [B[v * 3], B[v * 3 + 1], B[v * 3 + 2]] }, md = Math.hypot(p[0] - r.q[0], p[1] - r.q[1], p[2] - r.q[2]);
    for (const t of this.porVertice[v]) { const ref = [T[t], T[t + 1], T[t + 2]], w = enTriangulo(p, ref.map((i) => [B[i * 3], B[i * 3 + 1], B[i * 3 + 2]])), q = [0, 1, 2].map((k) => w[0] * B[ref[0] * 3 + k] + w[1] * B[ref[1] * 3 + k] + w[2] * B[ref[2] * 3 + k]), d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < md - 1e-9) { md = d; r = { ref, w, q }; } }
    return r;
  }
  /** Puntos de piel repartidos, para comprobar que la prenda los envuelve. */
  puntos(tipo: TipoModelo): Float32Array { const l = (tipo === 'calzado' ? ['pie0'] : tipo === 'abajo' ? ['tronco', 'pierna0', 'pierna1'] : ['tronco']).flatMap((k) => { const { ids, pos } = this.g[k], n = Math.ceil(ids.length / 70), r: number[] = []; for (let i = 0; i < ids.length; i += n) r.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); return r; }); return Float32Array.from(l); }
  normal(v: number): number[] { return [this.n[v * 3], this.n[v * 3 + 1], this.n[v * 3 + 2]]; }
  get escalas(): Float32Array { return this.c.base; }
}
/** Pesos del punto del triángulo más cercano a `p` (Ericson, Real-Time Collision Detection, 5.1.5). */
function enTriangulo(p: number[], [a, b, c]: number[][]): number[] {
  const r = (x: number[], y: number[]) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], e = (x: number[], y: number[]) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], ab = r(b, a), ac = r(c, a), ap = r(p, a), d1 = e(ab, ap), d2 = e(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const bp = r(p, b), d3 = e(ab, bp), d4 = e(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3 || 1); return [1 - v, v, 0]; }
  const cp = r(p, c), d5 = e(ab, cp), d6 = e(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6 || 1); return [1 - w, 0, w]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1); return [0, 1 - w, w]; } const n = 1 / (va + vb + vc || 1); return [1 - (vb + vc) * n, vb * n, vc * n];
}

// ---------- Encaje automático ----------
/** Alto (o largo, en calzado) que puede tener en la realidad, en metros. */
const MEDIDAS: Record<TipoModelo, [number, number, number]> = { arriba: [0.32, 0.95, 0.62], abajo: [0.2, 1.2, 0.95], vestidos: [0.6, 1.55, 0.95], abrigo: [0.45, 1.4, 0.8], calzado: [0.19, 0.36, 0.27] };
/** Ancho que puede tener, para no confundir pulgadas con centímetros. */
const ANCHOS: Record<TipoModelo, [number, number]> = { arriba: [0.3, 2.1], abajo: [0.27, 1.2], vestidos: [0.28, 2.1], abrigo: [0.36, 2.2], calzado: [0.06, 0.5] };
const cuarto = (n: number, a: number, b: number): [number, number] => (n % 4 === 1 ? [b, -a] : n % 4 === 2 ? [-a, -b] : n % 4 === 3 ? [-b, a] : [a, b]);
/** Endereza por cuartos de vuelta: primero lo para, después lo gira. */
function orientar(p: Float32Array, parado: number, vuelta: number): Float32Array { const r = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const [y, z] = cuarto(parado, p[i + 1], p[i + 2]), [x, w] = cuarto(vuelta, p[i], z); r[i] = x; r[i + 1] = y; r[i + 2] = w; } return r; }
function caja(p: Float32Array): { mn: number[]; mx: number[] } { const mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30]; for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < mn[k]) mn[k] = p[i]; if (p[i] > mx[k]) mx[k] = p[i]; } return { mn, mx }; }
const penal = (h: number) => (h < 0 ? 3 * Math.min(0.1, -h) + 0.002 : Math.min(h, 0.06));

/** Gira las mangas (o piernas) del modelo hasta la posición del cuerpo. Deja en `brazo` cuánto es manga cada punto. */
function posar(p: Float32Array, art: Float64Array, tipo: TipoModelo, brazos: number, piernas: number, brazo: Float32Array, manga: Float32Array | null = null): void {
  brazo.fill(0); if (tipo === 'calzado') return;
  if (tipo === 'abajo') { if (piernas) for (let i = 0; i < p.length; i += 3) { const s = p[i] >= 0 ? 1 : -1, J = art.subarray(s > 0 ? 12 : 15), w = suave(J[1] - 0.02, J[1] - 0.16, p[i + 1]), a = s * w * piernas * G, x = p[i] - J[0], y = p[i + 1] - J[1]; p[i] = J[0] + x * Math.cos(a) - y * Math.sin(a); p[i + 1] = J[1] + x * Math.sin(a) + y * Math.cos(a); } return; }
  const e = [Math.cos(brazos * G), -Math.sin(brazos * G)], giro = (brazos - BRAZO) * G;
  for (let i = 0; i < p.length; i += 3) {
    const s = p[i] >= 0 ? 1 : -1, J = art.subarray(s > 0 ? 0 : 3), x = (p[i] - J[0]) * s, y = p[i + 1] - J[1], t = x * e[0] + y * e[1], q = x * -e[1] + y * e[0]; /* q: por encima (+) o por debajo (−) del eje */
    const w = manga ? manga[i / 3] : suave(-0.03, 0.08, t) * suave(-0.2, -0.13, q); if (!w) continue; brazo[i / 3] = w; const a = giro * w; p[i] = J[0] + s * (x * Math.cos(a) - y * Math.sin(a)); p[i + 1] = J[1] + x * Math.sin(a) + y * Math.cos(a);
  }
}
/** Número de lugar de cada vértice: los que coinciden comparten número. */
function soldar(p: Float32Array): { mapa: Uint32Array; n: number } { const id = new Map<string, number>(), mapa = new Uint32Array(p.length / 3); for (let v = 0; v < mapa.length; v++) { const c = `${Math.round(p[v * 3] * 2e4)},${Math.round(p[v * 3 + 1] * 2e4)},${Math.round(p[v * 3 + 2] * 2e4)}`; let n = id.get(c); if (n === undefined) id.set(c, (n = id.size)); mapa[v] = n; } return { mapa, n: id.size }; }
/** Encuentra las mangas por cómo está unida la tela: sacando los hombros, son las piezas que no llegan al medio del cuerpo. Devuelve cuánto es manga cada punto y su ángulo de bajada; null si no tiene. */
function buscarMangas(p: Float32Array, tri: Uint32Array, art: Float64Array): { manga: Float32Array; angulo: number } | null {
  const { mapa, n } = soldar(p), P = new Float32Array(n * 3); mapa.forEach((v, i) => { for (let k = 0; k < 3; k++) P[v * 3 + k] = p[i * 3 + k]; }); const padre = Uint32Array.from({ length: n }, (_, i) => i), raiz = (a: number) => { while (padre[a] !== a) a = padre[a] = padre[padre[a]]; return a; }, hombro = (v: number) => P[v * 3 + 1] > 1.15 && Math.abs(P[v * 3]) < 0.235;
  for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = mapa[tri[t + k]], b = mapa[tri[t + ((k + 1) % 3)]]; if (!hombro(a) && !hombro(b)) padre[raiz(a)] = raiz(b); }
  const g = new Map<number, { medio: number; cerca: number; lejos: number; n: number }>(), J = art, dist = (v: number) => Math.hypot(Math.abs(P[v * 3]) - J[0], P[v * 3 + 1] - J[1]); for (let v = 0; v < n; v++) { if (hombro(v)) continue; const k = raiz(v), q = g.get(k) ?? { medio: 9, cerca: 9, lejos: 0, n: 0 }; q.medio = Math.min(q.medio, Math.abs(P[v * 3])); q.cerca = Math.min(q.cerca, dist(v)); q.lejos = Math.max(q.lejos, dist(v)); q.n++; g.set(k, q); }
  const es = (v: number) => { const q = !hombro(v) && g.get(raiz(v)); return !!q && q.medio > 0.07 && q.cerca < 0.29 && q.lejos > 0.12 && q.n > Math.max(11, n * 0.03); }; let x = 0, y = 0;
  for (let v = 0; v < n; v++) if (es(v) && dist(v) > g.get(raiz(v))!.lejos * 0.6) { x += Math.abs(P[v * 3]) - J[0]; y += J[1] - P[v * 3 + 1]; } if (!x && !y) return null;
  // Entre la manga y el cuerpo, el hombro se dobla de a poco: el reparto se difunde por la tela
  const w = new Float32Array(n), fijo = new Uint8Array(n), s = new Float32Array(n), c = new Float32Array(n); for (let v = 0; v < n; v++) { if (es(v)) w[v] = fijo[v] = 1; else if (!hombro(v) || Math.abs(P[v * 3]) < 0.1) fijo[v] = 1; else w[v] = 0.5; }
  for (let e = 0; e < 80; e++) { s.fill(0); c.fill(0); for (let t = 0; t < tri.length; t += 3) { const a = mapa[tri[t]], b = mapa[tri[t + 1]], d = mapa[tri[t + 2]]; s[a] += w[b] + w[d]; s[b] += w[a] + w[d]; s[d] += w[a] + w[b]; c[a] += 2; c[b] += 2; c[d] += 2; } for (let v = 0; v < n; v++) if (!fijo[v] && c[v]) w[v] = s[v] / c[v]; }
  return { manga: Float32Array.from(mapa, (v) => suave(0.15, 0.85, w[v])), angulo: Math.max(-30, Math.min(95, Math.atan2(y, x) / G)) };
}
/** Lleva los puntos orientados a su lugar. */
function llevar(q: Float32Array, k: Encaje, c: number[]): Float32Array { const r = new Float32Array(q.length), co = Math.cos(k.giro), se = Math.sin(k.giro); for (let i = 0; i < q.length; i += 3) { const x = (q[i] - c[0]) * k.s * k.ax, z = (q[i + 2] - c[2]) * k.s * k.az; r[i] = x * co + z * se + k.x; r[i + 1] = (q[i + 1] - c[1]) * k.s + k.y; r[i + 2] = -x * se + z * co + k.z; } return r; }
/** Una muestra pareja de la superficie, para medir rápido. */
function muestra(p: Float32Array, tri: Uint32Array, n: number): Float32Array {
  const ac = new Float64Array(tri.length / 3); let s = 0; for (let t = 0; t < ac.length; t++) { const [a, b, c] = [0, 1, 2].map((k) => tri[t * 3 + k] * 3), u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); ac[t] = s; }
  const r = new Float32Array(n * 3); let t = 0; for (let i = 0; i < n; i++) { const m = ((i + 0.5) / n) * s; while (t < ac.length - 1 && ac[t] < m) t++; for (let k = 0; k < 3; k++) r[i * 3 + k] = (p[tri[t * 3] * 3 + k] + p[tri[t * 3 + 1] * 3 + k] + p[tri[t * 3 + 2] * 3 + k]) / 3; } return r;
}
function costo(man: Maniqui, tipo: TipoModelo, p: Float32Array, brazo: Float32Array, centro: boolean): number { let s = 0, n = 0; for (let i = 0; i < p.length; i += 3) { if (centro && Math.abs(p[i]) > 0.18) continue; const [, h] = man.cerca(tipo, p[i], p[i + 1], p[i + 2], brazo[i / 3], 0.1); s += penal(h); n++; } return n < p.length / 12 ? 1 : s / n; }
/** Lo mismo del lado del cuerpo: la piel que la prenda debería cubrir tiene tela cerca. Evita que un modelo sin medidas se achique hasta quedar pegado a un costado. */
function envuelve(piel: Float32Array, p: Float32Array): number { let a = 9, b = -9; for (let i = 1; i < p.length; i += 3) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } let s = 0, n = 0; for (let i = 0; i < piel.length; i += 3) { if (piel[i + 1] < a + 0.02 || piel[i + 1] > b - 0.02) continue; let m = 0.04; for (let j = 0; j < p.length; j += 3) { const d = (piel[i] - p[j]) ** 2 + (piel[i + 1] - p[j + 1]) ** 2 + (piel[i + 2] - p[j + 2]) ** 2; if (d < m) m = d; } s += Math.sqrt(m); n++; } return n ? s / n : 0.2; }
type Movil = 's' | 'ax' | 'az' | 'y' | 'z' | 'x' | 'giro';
/** Busca el lugar donde la prenda queda más pegada sin meterse en el cuerpo. */
function buscarLugar(man: Maniqui, tipo: TipoModelo, m: Float32Array, c: number[], k: Encaje, pasos: Partial<Record<Movil, number>>, s0: number, peso: number, topes: { s: [number, number]; y: [number, number] }, piel: Float32Array | null = null): Encaje {
  const br = new Float32Array(m.length / 3), v = (e: Encaje) => { const p = llevar(m, e, c); return costo(man, tipo, p, br, tipo !== 'calzado' && tipo !== 'abajo') + (piel ? envuelve(piel, p) : 0) + peso * Math.abs(Math.log(e.s / s0)) + 0.03 * (Math.log(e.ax) ** 2 + Math.log(e.az) ** 2) * 10; }; let a = { ...k }; a.costo = v(a);
  for (let q = 1; q > 0.04; q /= 2) for (let n = 0; n < 4; n++) { let hubo = false; for (const [j, d] of Object.entries(pasos) as [Movil, number][]) for (const g of [1, -1]) { const e = { ...a }; if (j === 's' || j === 'ax' || j === 'az') e[j] *= 1 + g * d * q; else e[j] += g * d * q; if (Math.abs(Math.log(e.ax)) > 0.2 || Math.abs(Math.log(e.az)) > 0.3 || e.s < topes.s[0] || e.s > topes.s[1] || e.y < topes.y[0] || e.y > topes.y[1]) continue; e.costo = v(e); if (e.costo < a.costo - 1e-6) { a = e; hubo = true; } } if (!hubo) break; }
  return a;
}
/** Unidad en la que parece estar el archivo: la que da una medida de ropa posible. */
function unidad(alto: number, ancho: number, tipo: TipoModelo): [number, boolean] { const [a, b, t] = MEDIDAS[tipo], [c, d] = ANCHOS[tipo]; for (const u of [1, 0.01, 0.001, 0.0254, 0.1, 0.3048]) if (alto * u >= a && alto * u <= b && ancho * u >= c && ancho * u <= d) return [u, true]; return [t / alto, false]; }
const mitad = (p: Float32Array, tri: Uint32Array, x: number, s: number) => Uint32Array.from([...Array(tri.length / 3).keys()].flatMap((t) => { const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]; return ((p[v[0] * 3] + p[v[1] * 3] + p[v[2] * 3]) / 3 - x) * s >= 0 ? v : []; }));

export function encajar(l: Limpio, man: Maniqui, tipo: TipoModelo, r: Retoque = SIN_RETOQUE): Encaje {
  const t0 = caja(l.pos), alto0 = t0.mx[1] - t0.mn[1], fondo0 = t0.mx[2] - t0.mn[2], parado = (tipo !== 'calzado' && fondo0 > alto0 * 1.15 ? 1 : 0) + r.parado; let q = orientar(l.pos, parado, 0), b = caja(q);
  const base = (e: Partial<Encaje>): Encaje => ({ vuelta: 0, parado, s: 1, ax: 1, az: 1, x: 0, y: 0, z: 0, giro: 0, brazos: BRAZO, piernas: 0, costo: 1, ...e }), lx = b.mx[0] - b.mn[0], lz = b.mx[2] - b.mn[2];
  if (tipo === 'calzado') {
    // Suelto o par: el par ocupa a lo ancho casi tanto como a lo largo
    const mejores: Encaje[] = [], dos = [0, 1].map((v) => { const w = orientar(l.pos, parado, v); return esPar(w, l.tri); }), hayPar = dos[0] || dos[1]; for (const vuelta of [0, 1, 2, 3]) {
      if ((vuelta + 4 - (r.vuelta % 4)) % 4 && r.vuelta) continue; q = orientar(l.pos, parado, vuelta); b = caja(q); const w = b.mx[0] - b.mn[0], z = b.mx[2] - b.mn[2], par = esPar(q, l.tri); if (hayPar ? !par || w > z * 4 || z > w * 2.4 : w > z * 0.95) continue;
      const [s0, sabe] = unidad(z, par ? w / 2 : w, tipo), x = (b.mn[0] + b.mx[0]) / 2, tri = par ? mitad(q, l.tri, x, 1) : l.tri, m = muestra(q, tri, 260), mb = caja(m), c = [(mb.mn[0] + mb.mx[0]) / 2, b.mn[1], (mb.mn[2] + mb.mx[2]) / 2];
      for (const giro of [0.02, 0.28]) mejores.push(buscarLugar(man, tipo, m, c, base({ vuelta, s: s0, x: 0.17, y: -0.02, z: 0.09, giro }), { s: 0.08, y: 0.015, x: 0.03, z: 0.03, giro: 0.12, ax: 0.05 }, s0, sabe ? 0.04 : 0.001, { s: [MEDIDAS[tipo][0] / z, MEDIDAS[tipo][1] / z], y: [-0.06, 0.02] }, sabe ? null : man.puntos(tipo)));
    }
    if (!mejores.length) return base({ s: unidad(Math.max(lx, lz), Math.min(lx, lz), tipo)[0], x: 0.17, z: 0.09, vuelta: r.vuelta }); return mejores.reduce((a, e) => (e.costo < a.costo - (e.vuelta ? 0.0008 : 0) ? e : a));
  }
  // Lo ancho va de lado a lado; entre frente y espalda decide el ajuste, con ventaja para como vino
  const ly = b.mx[1] - b.mn[1], [s0, sabe] = unidad(ly, Math.max(lx, lz), tipo), giros = r.vuelta ? [r.vuelta % 4] : lz > lx * 1.1 ? [1, 3] : [0, 2]; let mejor = base({ costo: 9 });
  for (const vuelta of giros) {
    q = orientar(l.pos, parado, vuelta); b = caja(q); const m = muestra(q, l.tri, 420), c = [(b.mn[0] + b.mx[0]) / 2, b.mx[1], (b.mn[2] + b.mx[2]) / 2], techos = tipo === 'abajo' ? [1.0, 1.1] : [1.44, 1.54, 1.66];
    for (const y of techos) for (const f of sabe ? [1] : [0.45, 0.62, 0.85, 1.15, 1.5]) { const e = buscarLugar(man, tipo, m, c, base({ vuelta, s: s0 * f, y, z: 0.03 }), { s: 0.08, y: 0.05, z: 0.03, ax: 0.05, az: 0.08 }, s0 * f, sabe ? 0.06 : 0.001, { s: [MEDIDAS[tipo][0] / ly, MEDIDAS[tipo][1] / ly], y: tipo === 'abajo' ? [0.82, 1.2] : [1.3, 1.74] }, sabe ? null : man.puntos(tipo)); if (e.costo < mejor.costo - (vuelta === giros[0] ? 0 : 0.0012)) mejor = e; }
  }
  // Brazos (o piernas) del modelo: el ángulo que mejor los envuelve
  q = orientar(l.pos, parado, mejor.vuelta); b = caja(q); const m = muestra(q, l.tri, 700), c = [(b.mn[0] + b.mx[0]) / 2, b.mx[1], (b.mn[2] + b.mx[2]) / 2], br = new Float32Array(m.length / 3); let mc = 9;
  const medir = (e: Encaje) => { const p = llevar(m, e, c); posar(p, man.art, tipo, e.brazos, e.piernas, br); return costo(man, tipo, p, br, false); };
  if (tipo === 'abajo') { const p = llevar(m, mejor, c); let entre = 0, bajo = 0; for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 0.7) { bajo++; if (Math.abs(p[i]) < 0.015) entre++; } if (!bajo || entre) return { ...mejor, costo: medir(mejor) }; /* pollera o short: no hay piernas que girar */ for (let a = -10; a <= 14; a += 2) { const v = medir({ ...mejor, piernas: a }) + Math.abs(a) * 5e-5; if (v < mc) { mc = v; mejor = { ...mejor, piernas: a }; } } } else { mejor = { ...mejor, brazos: buscarMangas(llevar(q, mejor, c), l.tri, man.art)?.angulo ?? BRAZO }; mc = medir(mejor); }
  return { ...mejor, costo: mc };
}
/** Dos zapatos: hay un hueco en el medio. */
function esPar(q: Float32Array, tri: Uint32Array): boolean { const b = caja(q), x = (b.mn[0] + b.mx[0]) / 2, w = b.mx[0] - b.mn[0]; let n = 0; for (let t = 0; t < tri.length; t += 3) { const a = [q[tri[t] * 3], q[tri[t + 1] * 3], q[tri[t + 2] * 3]]; if (Math.min(...a) < x + w * 0.01 && Math.max(...a) > x - w * 0.01) n++; } return n === 0; }

// ---------- Prenda lista ----------
export interface Adaptado { bin: ArrayBuffer; entrada: IndicePieza; mangas: boolean; piernas: boolean; triangulos: number }
/** Medidas del cuerpo que estiran la holgura al cambiar de talle: las mismas que usan las prendas del catálogo. */
const REGLAS: Record<'torso' | 'pie', Record<'x' | 'y' | 'z', [number, number]>> = { torso: { x: [5399, 11998], z: [962, 5320], y: [791, 881] }, pie: { x: [0, 0], y: [0, 0], z: [0, 0] } };

export function adaptar(l: Limpio, e: Encaje, man: Maniqui, tipo: TipoModelo, r: Retoque = SIN_RETOQUE): Adaptado {
  let q = orientar(l.pos, e.parado, e.vuelta), tri = l.tri, uv = l.uv; const b = caja(q), calzado = tipo === 'calzado', par = calzado && esPar(q, tri), medio = (b.mn[0] + b.mx[0]) / 2;
  const k: Encaje = { ...e, s: e.s * r.escala, ax: e.ax * r.ancho, az: e.az * r.fondo, y: e.y + r.subir, z: e.z + r.adelante, brazos: r.brazos ?? e.brazos }; let p: Float32Array;
  if (calzado) {
    const una = (s: number, t: Uint32Array, espejo: boolean) => { const d = compactar(q, uv, t); if (espejo) for (let i = 0; i < d.pos.length; i += 3) d.pos[i] = -d.pos[i]; const m = muestra(espejo ? q : d.pos, espejo ? l.tri : d.tri, 260), mb = caja(m), cx = ((mb.mn[0] + mb.mx[0]) / 2) * (espejo ? -1 : 1), pos = llevar(d.pos, { ...k, x: k.x * s, giro: k.giro * s }, [cx, b.mn[1], (mb.mn[2] + mb.mx[2]) / 2]), T = d.tri.slice(); if (espejo) for (let i = 0; i < T.length; i += 3) [T[i], T[i + 1]] = [T[i + 1], T[i]]; return { pos, uv: d.uv, tri: T }; };
    const a = una(1, par ? mitad(q, tri, medio, 1) : tri, false), z = una(-1, par ? mitad(q, tri, medio, -1) : tri, !par), o = a.pos.length / 3; p = Float32Array.from([...a.pos, ...z.pos]); uv = Float32Array.from([...a.uv, ...z.uv]); tri = Uint32Array.from([...a.tri, ...z.tri.map((v) => v + o)]);
  } else { const ty = k.y - (r.escala - 1) * 0; p = llevar(q, { ...k, y: ty }, [medio, b.mx[1], (b.mn[2] + b.mx[2]) / 2]); }
  const nv = p.length / 3, br = new Float32Array(nv); const hay = tipo === 'calzado' || tipo === 'abajo' ? null : buscarMangas(p, tri, man.art), mg = hay?.manga ?? (r.brazos === null ? new Float32Array(nv) : null); /* sin mangas a la vista solo se dobla si se pide a mano */ posar(p, man.art, tipo, k.brazos, k.piernas, br, mg); q = p;
  // Vértices de forma: los que comparten lugar, aunque tengan distinto dibujo
  const sol = soldar(p), mapa0 = sol.mapa, F = new Float32Array(sol.n * 3), FB = new Array<number>(sol.n).fill(0); for (let v = 0; v < nv; v++) { const g = mapa0[v]; for (let j = 0; j < 3; j++) F[g * 3 + j] = p[v * 3 + j]; FB[g] = br[v]; }
  const n = FB.length, forma = F, ady: Set<number>[] = Array.from({ length: n }, () => new Set()); const T: number[] = []; for (let t = 0; t < tri.length; t += 3) { const v = [mapa0[tri[t]], mapa0[tri[t + 1]], mapa0[tri[t + 2]]]; if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; T.push(tri[t], tri[t + 1], tri[t + 2]); for (let j = 0; j < 3; j++) { ady[v[j]].add(v[(j + 1) % 3]); ady[v[(j + 1) % 3]].add(v[j]); } }
  cenirse(forma, FB, ady, man, tipo, r.cenir);
  // Vínculo con la piel del cuerpo base
  const ref = new Uint16Array(n * 3), w = new Float32Array(n * 3), d = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = [forma[i * 3], forma[i * 3 + 1], forma[i * 3 + 2]], [c] = man.cerca(tipo, v[0], v[1], v[2], FB[i], 1.5), a = man.apoyo(c < 0 ? 0 : c, v); for (let j = 0; j < 3; j++) { ref[i * 3 + j] = a.ref[j]; w[i * 3 + j] = a.w[j]; d[i * 3 + j] = (v[j] - a.q[j]) * 10; } }
  // Paños: frente y espalda por separado, para que los estampados caigan derechos
  const lado = calzado ? new Int8Array(T.length / 3) : caras(forma, T, mapa0), vid = new Map<number, number>(), mapa: number[] = [], U: number[] = [], P: number[] = [], S = new Uint16Array(T.length); for (let i = 0; i < T.length; i++) { const v = T[i], s = lado[Math.floor(i / 3)], c = v * 2 + s; let g = vid.get(c); if (g === undefined) { g = mapa.length; vid.set(c, g); mapa.push(mapa0[v]); U.push(uv[v * 2], uv[v * 2 + 1]); const f = mapa0[v] * 3; P.push(s ? -forma[f] : forma[f], 1 - forma[f + 1]); } S[i] = g; }
  if (mapa.length > 65000) throw new Falla('pesado');
  const campos: Campos = {}, trozos: [number, ArrayBufferView][] = []; let largo = 0; for (const [c, tipoDe, x] of [['ref', 'uint16', ref], ['w', 'float32', w], ['d', 'float32', d], ['uv', 'float32', Float32Array.from(U)], ['pano', 'float32', Float32Array.from(P)], ['mapa', 'uint16', Uint16Array.from(mapa)], ['tri', 'uint16', S]] as const) { campos[c] = { tipo: tipoDe, desde: largo, largo: x.length }; trozos.push([largo, x]); largo = Math.ceil((largo + x.byteLength) / 4) * 4; }
  const bin = new ArrayBuffer(largo), B = new Uint8Array(bin); for (const [o, x] of trozos) B.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), o);
  const base = man.escalas, escalas: IndicePieza['escalas'] = {}; if (!calzado) (['x', 'y', 'z'] as const).forEach((j, h) => { const [a, c] = REGLAS.torso[j]; escalas[j] = [a, c, Math.abs(base[a * 3 + h] - base[c * 3 + h]) * 10]; });
  let entre = 0; for (let i = 0; i < n; i++) { if (forma[i * 3 + 1] < 0.72 && Math.abs(forma[i * 3]) < 0.012) entre++; }
  return { bin, entrada: { archivo: '', campos, escalas }, mangas: !!hay || (r.brazos !== null && tipo !== 'abajo' && !calzado), piernas: tipo === 'abajo' && entre < 3 && caja(forma).mn[1] < 0.75, triangulos: T.length / 3 };
}
/** Saca lo que quedó dentro del cuerpo sin borrar los detalles, y si se pide acerca lo que sobra. */
function cenirse(p: Float32Array, br: number[], ady: Set<number>[], man: Maniqui, tipo: TipoModelo, c: number): void {
  const n = br.length, sep = tipo === 'calzado' ? 0.001 : tipo === 'abrigo' ? 0.006 : 0.0035, mov = new Float32Array(n * 3), tmp = new Float32Array(n * 3);
  for (let v = 0; v < 3; v++) {
    mov.fill(0); let hubo = false; for (let i = 0; i < n; i++) { const [b, h] = man.cerca(tipo, p[i * 3], p[i * 3 + 1], p[i * 3 + 2], br[i], 0.25); if (b < 0) continue; const m = man.normal(b); let q = 0; if (h < sep) q = sep - h; else if (c && !v && h > 0.012) q = -(h - 0.012) * c * 0.9; if (!q) continue; if (tipo === 'calzado' && h < -0.02) continue; hubo = true; for (let k = 0; k < 3; k++) mov[i * 3 + k] = m[k] * q; }
    if (!hubo) break; if (v < 2) for (let s = 0; s < (v ? 3 : 8); s++) { for (let i = 0; i < n; i++) { const g = ady[i].size; for (let k = 0; k < 3; k++) { let x = 0; for (const j of ady[i]) x += mov[j * 3 + k]; tmp[i * 3 + k] = g ? mov[i * 3 + k] * 0.5 + (x / g) * 0.5 : mov[i * 3 + k]; } } mov.set(tmp); }
    for (let i = 0; i < p.length; i++) p[i] += mov[i];
  }
}
/** Cada triángulo, adelante (0) o atrás (1), con el límite emparejado para que no quede en dientes. */
function caras(p: Float32Array, T: number[], mapa: Uint32Array): Int8Array {
  const n = p.length / 3, z = new Float32Array(n), m = T.length / 3; for (let t = 0; t < m; t++) { const [a, b, c] = [0, 1, 2].map((k) => mapa[T[t * 3 + k]] * 3), nz = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]); for (const v of [a, b, c]) z[v / 3] += nz; }
  for (let s = 0; s < 10; s++) { const x = new Float32Array(n), g = new Float32Array(n); for (let t = 0; t < m; t++) { const v = [0, 1, 2].map((k) => mapa[T[t * 3 + k]]), q = (z[v[0]] + z[v[1]] + z[v[2]]) / 3; for (const i of v) { x[i] += q; g[i]++; } } for (let i = 0; i < n; i++) if (g[i]) z[i] = x[i] / g[i]; }
  return Int8Array.from({ length: m }, (_, t) => (z[mapa[T[t * 3]]] + z[mapa[T[t * 3 + 1]]] + z[mapa[T[t * 3 + 2]]] >= 0 ? 0 : 1));
}
