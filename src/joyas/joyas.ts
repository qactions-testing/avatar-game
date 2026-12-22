import fichas from '../../contenido/joyas.json' with { type: 'json' };
import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { Ancla } from '../pintura/desplegar.ts';
import { TELAS, TRAMAS, type FichaTela } from '../prendas/vestir.ts';
import { afuera, altura, anclaCerca, apoyo, collar, enBrazo, espejo, lazo, puntoDe, tirar, type Entorno } from './lazo.ts';
import { corazon, correr, cruz, ejes, en, estrella, gota, marco, mas, menos, Obra, redondeada, repartir, circulo, unir, type Estilo, type Marco, type Pintura, type V3 } from './obra.ts';

/** Pieza de un adorno, en milímetros desde el frente de la joya: x a la derecha, y arriba, z hacia afuera. `t`: 1 color principal, 2 detalle, o un color fijo. */
export interface PiezaAdorno { p: 'esfera' | 'gema' | 'placa' | 'aro' | 'cadenita' | 'mono' | 'puntas'; t?: 1 | 2 | string; x?: number; y?: number; z?: number; g?: number; r?: number; ry?: number; rz?: number; a?: number; b?: number; alto?: number; bisel?: number; combado?: number; forma?: 'redonda' | 'cuadrada' | 'corazon' | 'estrella' | 'gota'; R?: number; desde?: number; hasta?: number; plano?: 'xy' | 'yz'; largo?: number }
export interface FichaJoya {
  id: string; nombre: string; tipo: string; etiquetas: string[]; modo: 'punto' | 'lazo' | 'collar'; /** Lugar de siempre, en el cuerpo base. */ lugar: V3; /** Viene de a dos: también se pone del otro lado. */ par?: boolean; /** Va pegada a la piel, por dentro de la ropa. */ debajo?: boolean;
  ocasiones?: string[]; colores: string[]; color2: string; material: string; material2: string; detalle?: string; marca: string; modelo: string; anio: number;
  /** Medidas en milímetros. */ hilo?: { de: Estilo['de']; r?: number; ancho?: number; grosor?: number; t?: 1 | 2 }; rigidez?: number; juego?: number; aire?: number; hacia?: 'arriba' | 'hombro'; /** Fracción de la vuelta que ocupa. */ arco?: number; cae?: number; /** Tela gruesa: se amolda y hace pliegues. */ blando?: boolean; vueltas?: number; /** Aprieta el pelo. */ aprieta?: boolean; conPelo?: boolean; /** El adorno cuelga a plomo. */ derecho?: boolean; /** Lugar que ocupa el adorno contra el cuerpo: medio ancho, abajo, arriba. */ apoya?: [number, number, number];
  adorno?: PiezaAdorno[]; /** Lo que se repite por toda la vuelta, cada tantos milímetros. */ repite?: { cada: number; piezas: PiezaAdorno[] }; /** Hacia dónde mira en la foto del ropero. */ foto?: [number, number];
}
export interface Joya { id: string; ancla: Ancla; /** Grados. */ giro: number; tam: number; color: string; color2: string; material: string; par: boolean; /** Vacío: por encima de todo. «*»: contra la piel. Si no, justo debajo de esa prenda. */ debajo: string }
export const JOYAS = new Map((fichas as unknown as FichaJoya[]).map((f) => [f.id, f]));
export const JOYAS_MAX = 60, TAM_JOYA = [0.5, 2] as const;

const COLOR = /^#[0-9a-f]{6}$/i, num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
export function validarJoyas(l: unknown, triangulos: number): Joya[] {
  if (!Array.isArray(l)) return []; return l.slice(0, JOYAS_MAX).flatMap((x) => { const j = x as Partial<Joya> | null, f = JOYAS.get(j?.id ?? ''), a = j?.ancla; if (!j || !f || !a || !Number.isInteger(a.tri) || a.tri < 0 || a.tri >= triangulos || !Number.isFinite(a.a + a.b)) return []; const A = num(a.a, 0, 1, 0.33);
    return [{ id: f.id, ancla: { tri: a.tri, a: A, b: num(a.b, 0, 1 - A, 0.33) }, giro: num(j.giro, -1e4, 1e4, 0), tam: num(j.tam, ...TAM_JOYA, 1), color: COLOR.test(String(j.color)) ? j.color! : f.colores[0], color2: COLOR.test(String(j.color2)) ? j.color2! : f.color2, material: TELAS.has(j.material ?? '') ? j.material! : f.material, par: typeof j.par === 'boolean' ? j.par : !!f.par, debajo: typeof j.debajo === 'string' ? j.debajo.slice(0, 80) : f.debajo ? '*' : '' }]; });
}
const LUGARES = new WeakMap<Cuerpo, Map<string, Ancla>>();
/** Lugar de siempre de una joya. */
export function lugarDe(c: Cuerpo, f: FichaJoya): Ancla { let m = LUGARES.get(c); if (!m) LUGARES.set(c, (m = new Map())); let a = m.get(f.id); if (!a) m.set(f.id, (a = anclaCerca(c, ...f.lugar))); return a; }
export const nueva = (c: Cuerpo, f: FichaJoya): Joya => ({ id: f.id, ancla: lugarDe(c, f), giro: 0, tam: 1, color: f.colores[0], color2: f.color2, material: f.material, par: !!f.par, debajo: f.debajo ? '*' : '' });
/** De dónde se agarra una joya, sin armarla entera. */
export function centroDe(j: Joya, e: Entorno): V3 {
  const f = JOYAS.get(j.id)!, k = j.tam / 1000, { p, n, b } = puntoDe(e.c, j.ancla), h = f.hilo, g = !h ? 0 : ((h.de === 'cinta' ? h.grosor! / 2 : h.r!) * k);
  if (f.modo === 'punto') return mas(p, n, altura(e, p, n, b, j.debajo !== '*', !!f.conPelo)); if (f.modo === 'collar') { const q = mas(p, n, g + 0.0004); afuera(e, q, g + 0.0004, j.debajo !== '*', b); return q; }
  return lazo(e, { ancla: j.ancla, giro: j.giro, medio: h!.de === 'cinta' ? (h!.ancho! * k) / 2 : 0, aire: g + (f.aire ?? 0.2) / 1000, rigidez: f.rigidez ?? 5, juego: (f.juego ?? 0) * k, sobre: j.debajo !== '*', hacia: f.hacia })?.frente.p ?? p;
}

const rgb = (h: string): V3 => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const pintura = (color: string, t: FichaTela): Pintura => ({ color: rgb(color), satinado: t.satinado, dureza: t.dureza, terciopelo: t.terciopelo, metal: t.metal, trama: TRAMAS.indexOf(t.trama), paso: t.paso, contraste: t.contraste });
export interface Tejida { obra: Obra; /** De dónde se agarra. */ centro: V3; n: V3 }
/** Arma una joya sobre el cuerpo y la ropa de este momento. Nada queda en el aire: lo que da la vuelta se ajusta a lo que rodea. */
export function tejer(j: Joya, e: Entorno, otra = false): Tejida {
  const f = JOYAS.get(j.id)!, o = new Obra(), k = j.tam / 1000, ancla = otra ? espejo(e.c, j.ancla) : j.ancla, giro = otra ? -j.giro : j.giro, sobre = j.debajo !== '*', { p, n, b } = puntoDe(e.c, ancla), uno = pintura(j.color, TELAS.get(j.material)!), dos = pintura(j.color2, TELAS.get(f.material2)!), tinta = (t?: 1 | 2 | string) => { o.pintura = t === 2 ? dos : typeof t === 'string' ? pintura(t, TELAS.get('plastico')!) : uno; };
  const h = f.hilo, estilo: Estilo | null = !h ? null : h.de === 'cinta' ? { de: 'cinta', ancho: h.ancho! * k, grosor: h.grosor! * k } : { de: h.de, r: h.r! * k }, grueso = !estilo ? 0 : estilo.de === 'cinta' ? estilo.grosor / 2 : estilo.r; let m: Marco, centro = p;
  if (f.modo === 'collar' && estilo) {
    let c = collar(e, ancla, grueso + 0.0004, f.cae ?? 0, sobre); centro = c.f; tinta(h!.t); if (f.blando) { envolver(o, e, c.P, c.N, true, estilo, sobre); for (let v = 1; v < (f.vueltas ?? 1); v++) { const q = collar(e, ancla, grueso * 2.4 + 0.004, 0, sobre), sube = estilo.de === 'cinta' ? estilo.ancho * 0.42 : grueso; envolver(o, e, q.P.map((x) => mas(x, [0, 1, 0], sube)), q.N, true, estilo, sobre); } } else o.hilar(c.P, c.N, true, estilo);
    m = marco(c.f, c.n, [0, 1, 0]); if (f.derecho && c.n[1] < 0) m = marco(c.f, unir([c.n[0], c.n[1] * 0.4, c.n[2]]), [0, 1, 0]); /* si la panza o el busto lo reciben desde abajo, se recuesta */ if (giro) m = rotar(m, giro);
  } else if (f.modo === 'lazo' && estilo) {
    const medio = estilo.de === 'cinta' ? estilo.ancho / 2 : 0, l = lazo(e, { ancla, giro, medio, aire: grueso + (f.aire ?? 0.2) / 1000, rigidez: f.rigidez ?? 5, juego: (f.juego ?? 0) * k, sobre, hacia: f.hacia });
    if (!l) { m = marco(mas(p, n, grueso), n, [0, 1, 0]); tinta(h!.t); o.hilar(circulo(24).map(([x, y]) => en(m, x * 0.012, y * 0.012, 0)), circulo(24).map(() => n), true, estilo); }
    else {
      centro = l.frente.p; if (f.hacia === 'hombro') tirar(e, l, centro[1] + 0.045 * j.tam, grueso + 0.0006, medio, sobre); tinta(h!.t); const K = l.N.length; let I = Array.from({ length: K }, (_, i) => i), cerrado = true; if (f.arco) { const s = Math.round((K * f.arco) / 2), c = Math.round(l.frente.i); I = Array.from({ length: s * 2 + 1 }, (_, i) => (c - s + i + K * 2) % K); cerrado = false; }
      if (estilo.de === 'cinta') { const g = estilo.grosor / 2, s = redondeada(1, 1, 0.5, 1); o.anillos(I.map((i) => s.map(([x, y]) => { const u = (x + 1) / 2, q = u < 0.5 ? mezclar(l.P[0][i], l.P[1][i], u * 2) : mezclar(l.P[1][i], l.P[2][i], u * 2 - 1); return mas(q, l.N[i], y * g); })), cerrado, true, 0.7, true); } else o.hilar(I.map((i) => l.P[1][i]), I.map((i) => l.N[i]), cerrado, estilo);
      if (f.repite) { const L = I.map((i) => l.P[1][i]), N = I.map((i) => l.N[i]); let t = 0; for (let i = 1; i < L.length; i++) t += Math.hypot(...menos(L[i], L[i - 1])); for (const q of repartir(L, N, cerrado, Math.max(2, Math.round(t / (f.repite.cada * k))))) { if (f.apoya && Math.hypot(...menos(q.p, l.frente.p)) < f.apoya[0] * k) continue; adornar(o, f.repite.piezas, { o: q.p, z: q.n, y: l.eje, x: cruz(l.eje, q.n) }, k, tinta, e, sobre); } }
      const z = l.frente.n; m = f.derecho ? marco(l.frente.p, unir([z[0], 0, z[2]], z), [0, 1, 0]) : { o: l.frente.p, z: unir(cruz(l.frente.t, l.frente.y)), y: l.frente.y, x: l.frente.t };
    }
  } else { const s = altura(e, p, n, b, sobre, !!f.conPelo); centro = mas(p, n, s); m = marco(centro, f.derecho ? unir([n[0], 0, n[2]], n) : n, [0, 1, 0]); if (giro) m = rotar(m, giro); if (otra) m = { ...m, x: [-m.x[0], -m.x[1], -m.x[2]], z: m.z }; }
  if (f.apoya && f.adorno) { const [a, ab, ar] = f.apoya, s = apoyo(e, m.o, m.x, m.y, m.z, a * k, ab * k, ar * k, sobre, enBrazo(e.c, b)); if (s > (f.modo === 'punto' ? 0.0005 : -0.02)) m = correr(m, 0, 0, s + 0.0008); }
  if (f.adorno) adornar(o, f.adorno, m, k, tinta, e, sobre);
  // La imagen en espejo invierte las caras
  if (otra && f.modo === 'punto') for (let i = 0; i < o.tri.length; i += 3) { const t = o.tri[i]; o.tri[i] = o.tri[i + 1]; o.tri[i + 1] = t; } if (otra && f.modo === 'punto') for (let i = 0; i < o.normal.length; i++) o.normal[i] = -o.normal[i];
  return { obra: o, centro, n };
}
const mezclar = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rotar = (m: Marco, g: number): Marco => { const r = (g * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return { ...m, x: mas([m.x[0] * c, m.x[1] * c, m.x[2] * c], m.y, s), y: mas([m.y[0] * c, m.y[1] * c, m.y[2] * c], m.x, -s) }; };
/** Tela gruesa: cada punto se apoya en lo que tiene debajo y arriba quedan pliegues a lo largo. */
function envolver(o: Obra, e: Entorno, P: V3[], N: V3[], cerrado: boolean, s: Estilo, sobre: boolean, punta = 0): void {
  if (s.de !== 'cinta') { o.hilar(P, N, cerrado, s); return; } const a = s.ancho / 2, g = s.grosor / 2, S: [number, number][] = [], M = 9; for (let i = 0; i < M; i++) { const x = -1 + (2 * i) / (M - 1); S.push([x, -Math.sqrt(1 - Math.min(0.96, x * x))]); } for (let i = 0; i < M; i++) { const x = 1 - (2 * i) / (M - 1); S.push([x, Math.sqrt(1 - Math.min(0.96, x * x)) * (0.86 + 0.26 * Math.cos(x * 9.2))]); }
  o.anillos(P.map((p, i) => { const { n, a: l } = ejes(P, N, i, cerrado), t = i / P.length, w = punta ? 0.55 + 0.45 * Math.min(1, t * 4) : 1 + 0.08 * Math.sin(t * 25); return S.map(([x, y]) => { const q = mas(mas(p, l, x * a * w), n, y * g); afuera(e, q, 0.0012 + Math.max(0, y) * g * 1.3, sobre); return q; }); }), cerrado, true, 0.3, true);
}
function adornar(o: Obra, l: PiezaAdorno[], m0: Marco, k: number, tinta: (t?: 1 | 2 | string) => void, e: Entorno, sobre: boolean): void {
  for (const q of l) {
    tinta(q.t); let m = correr(m0, (q.x ?? 0) * k, (q.y ?? 0) * k, (q.z ?? 0) * k); if (q.g) m = rotar(m, q.g); const r = (q.r ?? 1) * k;
    if (q.p === 'esfera') o.esfera(m, [r, (q.ry ?? q.r ?? 1) * k, (q.rz ?? q.r ?? 1) * k], 12, 8);
    else if (q.p === 'gema') o.gema(m, r, (q.ry ?? q.r ?? 1) * k);
    else if (q.p === 'aro') o.aro(q.plano === 'yz' ? { o: m.o, x: m.z, y: m.y, z: [-m.x[0], -m.x[1], -m.x[2]] } : m, q.R! * k, r, 32, q.desde ?? 0, q.hasta ?? 1);
    else if (q.p === 'placa') { const a = (q.a ?? q.r ?? 1) * k, b = (q.b ?? q.a ?? q.r ?? 1) * k, B = q.forma === 'cuadrada' ? redondeada(a, b, r, 4) : q.forma === 'corazon' ? corazon(a) : q.forma === 'estrella' ? estrella(a) : q.forma === 'gota' ? gota(a) : circulo(24).map(([x, y]) => [x * a, y * b] as [number, number]); o.placa(m, B, (q.alto ?? 1) * k, q.bisel === undefined ? undefined : q.bisel * k, (q.combado ?? 0) * k); }
    else if (q.p === 'cadenita') { const n = Math.max(2, Math.round((q.largo! * k) / (r * 2.6))); o.hilar(Array.from({ length: n + 1 }, (_, i) => en(m, 0, (-q.largo! * k * i) / n, 0)), Array.from({ length: n + 1 }, () => m.z), false, { de: 'cadena', r }); }
    else if (q.p === 'mono') mono(o, m, q.a! * k, q.b! * k, (q.largo ?? 0) * k);
    else puntas(o, m, q.a! * k, q.largo! * k, (q.alto ?? 12) * k, e, sobre);
  }
}
/** Moño: dos orejas infladas que nacen del nudo y, si lleva, dos puntas. */
function mono(o: Obra, m: Marco, a: number, b: number, cola: number): void {
  for (const s of [1, -1]) { const R: V3[][] = []; for (let i = 0; i <= 9; i++) { const u = i / 9, x = a * (0.06 + 0.94 * u), w = b * (0.2 + 0.8 * Math.sin(Math.min(1, u * 1.18) * 1.62) ** 1.3) * (u > 0.93 ? 0.93 : 1), g = a * 0.2 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.06)) + a * 0.02, n = 16; R.push(Array.from({ length: n }, (_, j) => { const t = (j / n) * 2 * Math.PI, y = Math.cos(t), z = Math.sin(t); return en(m, s * x, y * w * (1 - 0.05 * u) + b * 0.06 * u, Math.max(-0.05 * a, z * g * (1 + 0.16 * Math.cos(y * 8) * (1 - u))) + g * 0.35); })); } o.anillos(s > 0 ? R.map((r) => [...r]) : R.map((r) => [...r].reverse()), false, true, 0.45); }
  if (cola) for (const s of [1, -1]) { const L: V3[] = [], N: V3[] = []; for (let i = 0; i <= 8; i++) { const u = i / 8; L.push(en(m, s * a * (0.05 + 0.42 * u + 0.05 * Math.sin(u * 5)), -cola * u, a * (0.05 + 0.03 * Math.sin(u * 6)))); N.push(m.z); } o.barrido(L, N, false, (i) => redondeada(b * (0.22 + 0.028 * i), a * 0.014, a * 0.008, 1), 0.7); }
  o.esfera(correr(m, 0, 0, a * 0.1), [a * 0.15, b * 0.34, a * 0.16], 12, 8);
}
/** Puntas de una bufanda: caen desde el nudo apoyadas en lo que haya debajo. */
function puntas(o: Obra, m: Marco, a: number, l: number, g: number, e: Entorno, sobre: boolean): void {
  for (const s of [1, -1]) { const L: V3[] = [], N: V3[] = [], n = 14, largo = l * (s > 0 ? 1 : 0.82); let p = en(m, s * a * 0.12, a * 0.1, g * (s > 0 ? 1.1 : 0.5)), z: V3 = [m.z[0], 0, m.z[2]], b = -1; for (let i = 0; i <= n; i++) { const q: V3 = [...p]; b = afuera(e, q, g * (s > 0 ? 1.0 : 0.62), sobre, b); L.push(q); N.push(unir(z)); p = mas(mas(q, [0, -1, 0], largo / n), m.x, (s * a * 0.55 * Math.max(0, 1 - i / 7)) / n); }
    for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) for (let d = 0; d < 3; d++) L[i][d] = (L[i - 1][d] + L[i][d] * 2 + L[i + 1][d]) / 4; envolver(o, e, L, N, false, { de: 'cinta', ancho: a, grosor: g }, sobre, 1); }
  o.esfera(correr(m, 0, a * 0.06, g * 0.75), [a * 0.36, a * 0.34, g * 1.05], 14, 9);
}
