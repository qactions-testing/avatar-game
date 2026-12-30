import { NB, type Cuerpo } from '../cuerpo/cuerpo.ts';
import { Grilla } from '../cuerpo/grilla.ts';
import type { Capas, Prenda } from '../prendas/prenda.ts';
import { ATADO, HILERAS, leerGrado, leerMapa, RAICES, SECTOR_DE, SECTORES, type Atado, type Corte, type FormaPelo, type Mecha, type Peinado, type Tinte } from './peinado.ts';
import { enHileras, recoger, toma, type Cola, type RaizViva, type Traza, type V3 } from './recogido.ts';

export interface Raiz { v: [number, number, number]; w: [number, number, number]; /** Lugar en la cabeza de referencia. */ x: number; y: number; z: number; nivel: number; azar: number; azar2: number }
/** Un mechón ya peinado: recorrido desde la raíz hasta la punta. */
export interface Hebra { /** Lugar de su raíz en `raices`. */ cel: number; /** Largo con el peinado y sin cortes a mano. */ nat: number; /** Hasta dónde llega con el corte y la navaja, antes de entresacar. */ fino: number; /** Lugar en la malla, filas de puntos, puntos por fila y largo, tal como se dibujó por última vez. */ v0: number; filas: number; ancho: number; tejido: number; /** Rapado: no se dibuja. */ no?: boolean; /** Va de su raíz al nudo. */ propia?: boolean; /** Por dónde se va a cortar, mientras se dibuja el trazo. */ marca: number; r: Raiz; s: number; n: number; ini: number; paso: number; largo: number; ext: boolean; alto: number; patron: number; capa: number; bola: boolean; /** Armado por `recoger`: no se peina ni se curva. */ fija?: boolean; tipo?: 0 | 1 | 2; w?: number; cordon?: Traza['cordon'] }
/** Pedazo de un mechón dibujado, desde una fila hasta la punta. */
export interface Trozo { v0: number; filas: number; ancho: number; desde: number }
/** Prendas puestas, como superficie contra la que choca el pelo. */
export interface Obstaculo { grilla: Grilla; pos: Float32Array; normal: Float32Array; n: number }

/** Junta las prendas en una sola superficie. El forro mira hacia la piel y no cuenta: empujaría el pelo hacia adentro. */
export function obstaculoDe(l: Prenda[], c: Cuerpo, grilla: Grilla): Obstaculo | null {
  const pos = new Float32Array(l.reduce((s, q) => s + q.cantidad, 0) * 3), normal = new Float32Array(pos.length), N = c.normal; let n = 0;
  for (const q of l) for (let i = 0; i < q.cantidad; i++) { const a = i * 3, b = q.cerca[i] * 3; if (b >= 0 && q.normal[a] * N[b] + q.normal[a + 1] * N[b + 1] + q.normal[a + 2] * N[b + 2] < 0) continue; for (let k = 0; k < 3; k++) { pos[n * 3 + k] = q.pos[a + k]; normal[n * 3 + k] = q.normal[a + k]; } n++; }
  if (!n || n > 65000) return null; grilla.armar(pos, n); return { grilla, pos, normal, n };
}

// Por patrón, de 1A a 4C: ancho de la onda o radio del rulo, distancia entre vueltas, y cuánto pesa (cae) el pelo
const AMP = [0, 0.0012, 0.003, 0.006, 0.009, 0.012, 0.0125, 0.0095, 0.0072, 0.0056, 0.0048, 0.0043], VUELTA = [0.3, 0.2, 0.16, 0.115, 0.088, 0.068, 0.042, 0.03, 0.0215, 0.016, 0.0135, 0.0115], PESO = [1, 1, 0.95, 0.85, 0.8, 0.7, 0.55, 0.42, 0.32, 0.13, 0.08, 0.05];
/** Color de lo que la tijera está por cortar. */ const CAE = [255, 92, 150];
/** Rodete chico que sostiene lo apartado. */ const SUJETA: Partial<Atado> = { toma: 'todo', flequillo: true, forma: 'rodete', par: false, tam: 0.12, volumen: 0, despeinado: 0 };
const RULO = 6, NODOS = 200, HEBRAS = 2600, TOPE_V = 150000, TOPE_I = 660000, NIVELES = [0.0145, 0.0115, 0.0086, 0.0066, 0.0053];
/** Línea de nacimiento: ángulo alrededor de la cabeza (0 al frente) y altura sobre los ojos. La misma tabla va al shader. */
export const LINEA_A = [0, 14, 28, 46, 62, 82, 98, 112, 140, 180], LINEA_H = [0.082, 0.081, 0.077, 0.055, 0.03, 0.01, 0.012, -0.018, -0.063, -0.073];
export function lineaDe(p: Peinado['nacimiento']): number[] { return LINEA_H.map((h, i) => h - (i < 5 ? p.alto * 0.014 : 0) - (i === 0 ? p.pico * 0.018 : 0) + (i === 2 || i === 3 ? p.entradas * 0.03 : 0)); }
const interp = (L: number[], a: number) => { for (let i = 1; i < L.length; i++) if (a <= LINEA_A[i]) return L[i - 1] + ((a - LINEA_A[i - 1]) / (LINEA_A[i] - LINEA_A[i - 1])) * (L[i] - L[i - 1]); return L[L.length - 1]; };
const lim = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), suave = (a: number, b: number, x: number) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function azar(n: number): number { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** Colores del arcoíris, uno al lado del otro. */
function arcoiris(t: number): [number, number, number] { const f = (n: number) => { const k = (n + (t - Math.floor(t)) * 12) % 12; return 255 * (0.56 - 0.38 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }

/** Zonas que aparta la pinza: sectores y lugar del rodete que las sostiene. */
export const PINZAS = { flequillo: { de: [0, 1, 2], giro: 0, alto: 62 }, arriba: { de: [5], giro: 180, alto: 78 }, ladoI: { de: [3], giro: 82, alto: 46 }, ladoD: { de: [4], giro: -82, alto: 46 }, atras: { de: [6], giro: 180, alto: 18 }, abajo: { de: [7], giro: 180, alto: -12 } } as const;
export type Pinza = keyof typeof PINZAS;
/** Desde acá se puede atar; más corto queda suelto. */ const ATABLE = 0.05;
/** Más corto que esto no se entresaca ni se afina. */ export const AFINABLE = 0.03;

export class Pelo {
  readonly raices: Raiz[] = []; hebras: Hebra[] = []; colas: Cola[] = [];
  /** Hasta dónde llega cada raíz, en vivo: propio y extensiones. */ readonly topes = new Float32Array(RAICES); readonly topesExt = new Float32Array(RAICES);
  /** Entresacado y navaja de cada raíz, en vivo. */ readonly ralos = new Float32Array(RAICES); readonly filos = new Float32Array(RAICES);
  /** Largo de cada raíz según el peinado, sin cortes, y altura sobre el nacimiento. */ readonly naturales = new Float32Array(RAICES); readonly sobres = new Float32Array(RAICES);
  /** Zonas apartadas con la pinza: no son parte del personaje. */ apartadas: readonly (keyof typeof PINZAS)[] = [];
  /** Peina todo como si no hubiera cortes, para poder hacerlo crecer. */ entero = false;
  /** Raíces que caen sueltas: ni atadas ni apartadas. */ readonly sueltas = new Uint8Array(RAICES);
  readonly sectorDe = SECTOR_DE;
  /** Marca con color lo que está por cortarse. */ marcando = false;
  readonly pos = new Float32Array(TOPE_V * 3); readonly normal = new Float32Array(TOPE_V * 3); readonly uv = new Float32Array(TOPE_V * 2); readonly color = new Uint8Array(TOPE_V * 4); readonly tri = new Uint32Array(TOPE_I);
  /** Mechón al que pertenece cada vértice. */ private de = new Uint16Array(TOPE_V);
  vertices = 0; indices = 0; readonly caminos = new Float32Array(HEBRAS * NODOS * 3); private afuera = new Float32Array(HEBRAS * NODOS * 3); private luz = new Float32Array(HEBRAS * NODOS); /** Vértice de la piel más cercano a cada punto del pelo atado. */ private piel = new Int32Array(HEBRAS * NODOS); private cuerpo: Cuerpo | null = null; private hitos: Record<'tope' | 'ojo' | 'oreja' | 'nuca' | 'frente', number>;
  /** Marco de la cabeza actual: ojos, centro y escala. */ marco = { oy: 0, cz: 0, ky: 1, tope: 0, topeZ: 0 };

  constructor(c: Cuerpo) {
    const B = c.base, [, oy, oz] = c.ojos, cz = oz - 0.1, T = c.triForma, cand: Raiz[] = [];
    const mejor = (f: (x: number, y: number, z: number) => number) => { let m = 0, md = 1e9; for (let i = 0; i < NB; i++) if (c.cabeza[i]) { const d = f(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); if (d < md) { md = d; m = i; } } return m; };
    this.hitos = { tope: mejor((_x, y) => -y), ojo: mejor((x, y, z) => Math.hypot(x, y - oy, z - oz - 0.01)), oreja: mejor((x, y) => (Math.abs(y - oy) < 0.05 ? -x : 9)), nuca: mejor((x, y, z) => (Math.abs(y - oy - 0.03) < 0.02 ? z + Math.abs(x) : 9)), frente: mejor((x, y, z) => Math.hypot(x, y - oy - 0.05, (z - 0.2) * 0.2)) };
    // Siembra: muchos puntos al azar (siempre los mismos) sobre los triángulos del cráneo, y después un reparto parejo de ralo a tupido
    for (let t = 0, k = 1; t < T.length; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, d = T[t + 2] * 3; if (!c.cabeza[T[t]] || B[a + 1] < oy - 0.13) continue;
      const ux = B[b] - B[a], uy = B[b + 1] - B[a + 1], uz = B[b + 2] - B[a + 2], vx = B[d] - B[a], vy = B[d + 1] - B[a + 1], vz = B[d + 2] - B[a + 2], area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      const cuantos = area * 9e4; for (let q = 0; q < cuantos; q++) {
        k++; if (q + 1 > cuantos && azar(k * 1.7) > cuantos - q) continue; let e = azar(k), f = azar(k + 0.37); if (e + f > 1) { e = 1 - e; f = 1 - f; } const g = 1 - e - f, x = g * B[a] + e * B[b] + f * B[d], y = g * B[a + 1] + e * B[b + 1] + f * B[d + 1], z = g * B[a + 2] + e * B[b + 2] + f * B[d + 2];
        const an = Math.abs(Math.atan2(x, z - cz)) * 57.2958; if (y - oy - interp(LINEA_H, an) < -0.022 || (Math.abs(x) > 0.078 && y < oy + 0.014 && z > cz - 0.035 && z < cz + 0.03)) continue; // la oreja no lleva pelo
        cand.push({ v: [T[t], T[t + 1], T[t + 2]], w: [g, e, f], x, y, z, nivel: 0, azar: azar(k + 0.71), azar2: azar(k + 0.13) });
      }
    }
    cand.sort((a, b) => a.azar2 - b.azar2); const puestas = new Set<Raiz>(), celdas = new Map<string, Raiz[]>(), K = 0.0165, cl = (r: Raiz, i = 0, j = 0, l = 0) => `${Math.floor(r.x / K) + i},${Math.floor(r.y / K) + j},${Math.floor(r.z / K) + l}`;
    NIVELES.forEach((d, nivel) => { for (const r of cand) { if (puestas.has(r)) continue; let ok = true; for (let i = -1; ok && i < 2; i++) for (let j = -1; ok && j < 2; j++) for (let l = -1; ok && l < 2; l++) for (const q of celdas.get(cl(r, i, j, l)) ?? []) if (Math.hypot(q.x - r.x, q.y - r.y, q.z - r.z) < d) { ok = false; break; } if (!ok) continue; r.nivel = nivel; puestas.add(r); const k = cl(r), a = celdas.get(k); if (a) a.push(r); else celdas.set(k, [r]); this.raices.push(r); } });
    this.raices.sort((a, b) => a.y - b.y); this.raices.forEach((r, i) => { r.azar2 = azar(i + 0.5); const ang = Math.abs(Math.atan2(r.x, r.z - cz)) * 57.2958; SECTOR_DE[i] = Pelo.sector(r.x, r.y, r.z, oy, oz, r.y - oy - interp(LINEA_H, ang), ang); });
  }

  tope(c: Cuerpo): [number, number] { const t = this.hitos.tope * 3; return [c.pos[t + 1], c.pos[t + 2]]; }
  private static sector(x: number, y: number, z: number, oy: number, oz: number, sobre: number, ang: number): number {
    if (z > oz - 0.058 && y > oy + 0.06 && Math.abs(x) < 0.052) return x > 0.017 ? 0 : x < -0.017 ? 2 : 1;
    if (ang > 72 && sobre < 0.032) return 7;
    if (y > oy + 0.095) return 5; return ang > 118 ? 6 : x >= 0 ? 3 : 4;
  }

  /** Peina todos los mechones: de la raíz hacia la punta, chocando contra piel, ropa y piso. */
  peinar(c: Cuerpo, capas: Capas, p: Peinado, ropa: Obstaculo | null = null): void {
    const P = c.pos, N = c.normal, B = c.base, H = this.hitos, [, oyb, ozb] = c.ojos, czb = ozb - 0.1, y0 = (i: number) => P[i * 3 + 1];
    const ky = Math.max(0.7, Math.min(1.5, (y0(H.tope) - y0(H.ojo)) / (B[H.tope * 3 + 1] - B[H.ojo * 3 + 1]))), oy = y0(H.ojo) + (oyb - B[H.ojo * 3 + 1]) * ky, kz = (P[H.frente * 3 + 2] - P[H.nuca * 3 + 2]) / (B[H.frente * 3 + 2] - B[H.nuca * 3 + 2]), cz = P[H.nuca * 3 + 2] + (czb - B[H.nuca * 3 + 2]) * kz, kx = P[H.oreja * 3] / B[H.oreja * 3];
    this.cuerpo = c; this.marco = { oy, cz, ky, tope: y0(H.tope), topeZ: P[H.tope * 3 + 2] };
    const linea = lineaDe(p.nacimiento), tejido = p.tejido !== 'suelto', rx = p.raya * 0.05, mx = p.remolino.x * 0.045, mz = czb - 0.045 + p.remolino.z * 0.04, G = this.caminos, M = this.afuera; this.hebras.length = 0;
    const caraZ = cz + 0.052 * kz, menton = oy - 0.135 * ky, hombro = oy - 0.15 * ky, ex = p.extensiones;
    leerMapa(p.mapa, this.topes); leerMapa(p.mapaExt, this.topesExt); leerGrado(p.ralo, this.ralos); leerGrado(p.filo, this.filos); this.naturales.fill(0); this.sobres.fill(-1); this.sueltas.fill(0); this.colas.length = 0; const T = this.topes; let cel = 0;
    const una = (r: Raiz, m: Mecha, s: number, ext: boolean, sobre: number) => {
      const h = this.hebras.length; if (h >= HEBRAS) return; if (this.ralos[cel]) m = { ...m, volumen: m.volumen * (1 - 0.95 * this.ralos[cel]) }; const ini = h * NODOS * 3, pt = m.patron ?? p.fibra.patron, fle = s < 3, corto = m.largo < 0.09 && !(fle && (m.forma === 'abajo' || m.forma === 'cortina')), peso = tejido ? 0.75 : m.forma === 'afuera' && pt < RULO ? Math.min(0.5, PESO[pt]) : PESO[pt];
      let largo = m.largo; if (p.degrade > 0 && !fle && s !== 5) largo *= 1 - p.degrade * (1 - suave(0.005, 0.075, sobre)); if (m.forma === 'afuera' && !fle && largo > 0.03 && r.y < oyb + 0.045 && r.z > czb - 0.004) largo *= 0.4; /* patilla: no tapa la cara */ if (largo < 0.006) return;
      let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { const v = r.v[k] * 3, w = r.w[k]; x += P[v] * w; y += P[v + 1] * w; z += P[v + 2] * w; nx += N[v] * w; ny += N[v + 1] * w; nz += N[v + 2] * w; } const l0 = Math.hypot(nx, ny, nz) || 1; nx /= l0; ny /= l0; nz /= l0;
      // ---- Hacia dónde se peina ----
      const lado = r.x > rx ? 1 : -1, atras = lim((czb + 0.02 - r.z) / 0.08); let dx: number, dy: number, dz: number; const F: FormaPelo = m.forma;
      if (F === 'afuera') { dx = nx; dy = ny + 0.12; dz = nz; } else if (F === 'atras') { dx = r.x * 3; dy = 0.05; dz = -1; } else if (F === 'adelante') { dx = lado * 0.15; dy = -0.3; dz = 1; } else if (F === 'izquierda' || F === 'derecha') { dx = F === 'izquierda' ? 1 : -1; dy = -0.3; dz = fle ? 0.45 : -0.1; }
      else if (F === 'cortina' && fle) { const l = suave(0.12, 0.22, largo); dx = lado; dy = -0.15 + l * 0.3; dz = 0.35 - l * 0.6; } else if (fle) { dx = r.x * 5; dy = -0.8; dz = 0.7; } else { dx = lado * (1 - atras * 0.93); dy = -0.35 - atras * 0.7; dz = -0.42 + atras * 0.2; }
      if (s >= 5 && F !== 'afuera') { const qx = r.x - mx, qz = r.z - mz, q = Math.hypot(qx, qz) || 1, f = (1 - suave(0.02, 0.075, q)) * (F === 'abajo' || F === 'cortina' ? 1 - suave(-0.015, 0.025, qz) : 0.35) * (corto ? suave(0.004, 0.03, q) : 1), g = p.remolino.giro * 1.4; dx += ((qx - qz * g) / q - dx) * f; dz += ((qz + qx * g) / q - dz) * f; }
      { const v = dx * nx + dy * ny + dz * nz, cerca = Math.hypot(r.x - mx, r.z - mz), alza = F === 'afuera' ? 1 : corto ? (0.06 + m.volumen * 0.4) * (s >= 5 ? pt >= RULO ? 1 + 2.2 * (1 - suave(0.005, 0.05, cerca)) : F === 'abajo' || F === 'cortina' ? 1 + 0.9 * (1 - suave(0.005, 0.04, cerca)) : 0.45 + 0.55 * suave(0.01, 0.04, cerca) : 1) : pt >= RULO && !tejido ? 0.1 + 0.15 * (1 - suave(0.02, 0.07, cerca)) : 0.1; dx += nx * (alza - v); dy += ny * (alza - v); dz += nz * (alza - v); if (pt >= RULO || F === 'afuera') { const j = pt >= RULO ? 0.5 : 0.25; dx += (azar(r.azar * 91) - 0.5) * j; dy += (azar(r.azar * 57) - 0.5) * j; dz += (azar(r.azar * 33) - 0.5) * j; } }
      // ---- Largo ----
      const recto = suave(0.045, 0.1, largo) * (fle && F !== 'abajo' && F !== 'cortina' ? 0.4 : 1) * suave(0.1, 0.45, peso) * (F === 'afuera' ? 0.3 : 1), desf = 1 - (r.azar - 0.35) * (0.05 + p.puntas.desfilado * 0.16), hasta = fle ? oy + 0.075 * ky - largo * desf : oy + 0.02 - (largo - 0.02) * desf - (r.azar2 - 0.5) * p.puntas.desfilado * 0.03;
      const maxL = Math.min(NODOS * 0.02, largo * desf * 1.05 + (recto > 0 ? 0.3 : 0)), paso = maxL > 1.2 ? 0.0165 : maxL > 0.5 ? 0.0125 : Math.max(0.0035, Math.min(0.0095, maxL / 9)), tope = Math.min(NODOS - 1, Math.ceil(maxL / paso));
      const amp = tejido ? 0.005 : AMP[pt] * (pt < RULO ? 0.75 : 1.05), alto = lim((r.y - (oyb - 0.08)) / 0.2), orden = ext ? 0 : alto; const capa = 0.0035 + orden * (0.005 + m.volumen * (pt >= RULO ? 0.014 : 0.019)) + r.azar * 0.0035 + (tejido ? 0.004 : 0), minimo = capa + amp;
      const alFrente = Math.abs(r.x) > 0.02 && r.z > czb - (ext ? 0.03 : 0.022) + (r.azar - 0.5) * 0.05, latX = lado;
      // Lugar en la cortina: 1 en el borde de adelante (o en el medio de la espalda), 0 junto a la división sobre el hombro
      const fila = alFrente ? lim((r.z - czb + 0.03) / 0.1 + (r.azar2 - 0.5) * 0.35) : lim(1 - Math.abs(r.x) / 0.085 + (r.azar2 - 0.5) * 0.3), abierto = alFrente ? (0.132 - fila * 0.074) * kx - amp * 0.8 : Math.max(0.005, (0.138 - fila * 0.133) * kx - amp * 0.8), division = menton + 0.045 - (1 - fila) * 0.075;
      const brote = s >= 5 && F !== 'afuera' ? 1 + (pt >= RULO ? 1.2 : 2.2) * (1 - suave(0.008, 0.05, Math.hypot(r.x - mx, r.z - mz))) : 1; /* en el remolino se despega enseguida: sin hueco entre los dos lados */ const techo = this.marco.tope + 0.012 + m.volumen * 0.03 + amp * 1.2; let pista = r.v[0], pr = -1, sBlunt = maxL, n = 0;
      for (let i = 0; i <= tope; i++) {
        const j = ini + i * 3, rec = i * paso; G[j] = x; G[j + 1] = y; G[j + 2] = z; M[j] = nx; M[j + 1] = ny; M[j + 2] = nz; n = i; if (i === tope) break;
        if (y < hasta && rec > 0.03 && recto > 0) { sBlunt = rec; break; }
        const g = (paso / 0.0125) * (fle && F === 'abajo' ? 2 : 1) * (Math.min(1, rec / 0.12 + 0.12) * 0.26 * peso + (peso < 0.6 ? rec * 0.12 * peso : 0)); dy -= g; if (rec > (pt >= RULO && !corto ? 0.035 : 0.07) && F !== 'afuera') { const f = Math.pow(pt >= RULO && !corto ? 0.8 : 0.9, paso / 0.0125); dx *= f; dz *= f; }
        if (pt >= RULO && !tejido) { const k = (pt > 8 ? 0.2 : 0.1) * Math.sqrt(paso / 0.0125); dx += Math.sin(rec * 55 + r.azar * 60) * k; dy += Math.sin(rec * 47 + r.azar2 * 60) * k; dz += Math.cos(rec * 51 + r.azar * 90) * k; }
        let l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; x += dx * paso; y += dy * paso; z += dz * paso;
        if (F !== 'afuera' && !(corto && fle) && y > techo) { y -= (y - techo) * 0.5; if (dy > -0.1) dy = -0.1; } // ningún mechón se escapa por arriba
        // Cara despejada: lo que no es flequillo pasa por delante de la oreja, no por la mejilla
        if (!fle && y < oy + 0.062 * ky && y > menton - 0.03 && F !== 'afuera') { const zl = caraZ - r.azar2 * 0.02; if (z > zl && Math.abs(x) < 0.13) { const f = Math.min(1, paso / 0.012) * 0.75; z += Math.max(-paso * 0.8, (zl - z) * f); if (dz > -0.15) dz = -0.15; const mn = 0.07 * kx; if (x * latX < mn) x += latX * Math.min(paso * 1.3, (mn - x * latX) * f); } }
        if (fle && F !== 'adelante' && F !== 'abajo' && y < oy + 0.045 * ky && y > menton) { const mn = (0.066 + r.azar2 * 0.012) * kx, sg = F === 'izquierda' ? 1 : F === 'derecha' ? -1 : latX; if (x * sg < mn) { x += sg * Math.min(paso * 0.9, mn - x * sg); dx += sg * 0.12; } else if (z > caraZ) { z += (caraZ - r.azar2 * 0.015 - z) * Math.min(1, paso / 0.012) * 0.22; if (dz > 0) dz *= 0.6; } }
        const alza = Math.min(minimo, 0.0015 + rec * (amp > 0.004 ? 0.6 : 0.4) * brote + (corto ? m.volumen * rec * 0.5 : 0));
        if (F !== 'afuera' && !corto && !fle && y < oy + 0.11 && y > oy - 0.07 && z > cz - 0.06 && z < cz + 0.06) { const mn = (0.066 + 0.028 * suave(oy + 0.11, oy + 0.03, y)) * kx + capa * 0.6; if (x * latX < mn && x * latX > 0.03) x += (latX * mn - x) * Math.min(1, paso / 0.012) * 0.45; }
        // Debajo del mentón se reparte por delante o por detrás del hombro, abierto como una cortina: cada mechón conserva su lugar
        if (F !== 'afuera' && y < division && y > hombro - 0.05) { const zt = alFrente ? cz + 0.035 + fila * 0.03 : cz - 0.075 - fila * 0.03, f = Math.min(1, paso / 0.012) * 0.17; if (alFrente ? z < zt : z > zt) z += (zt - z) * f; }
        if (F !== 'afuera' && !corto && y < oy + 0.01 && y > hombro - 0.16) {
          const baja = suave(oy - 0.02, hombro - 0.01, y), f = Math.min(1, paso / 0.012), mx = (0.095 + 0.045 * baja) * kx + (capa * 1.2 + amp) * (1 - 0.6 * baja); if (Math.abs(x) > mx) { x += (Math.sign(x) * mx - x) * f * 0.3; if (dx * x > 0) dx *= 0.6; }
          if (y < oy - 0.06) { const xt = (alFrente || Math.abs(r.x) > 0.02 ? Math.sign(r.x) : latX) * abierto; x += Math.max(-paso * 0.32, Math.min(paso * 0.32, (xt - x) * f * 0.09)); }
        }
        if (F !== 'afuera' && !corto && y < oy + 0.06 && y >= oy + 0.01) { const mx = 0.104 * kx + capa * 1.2 + amp; if (Math.abs(x) > mx) { x += (Math.sign(x) * mx - x) * Math.min(1, paso / 0.012) * 0.35; if (dx * x > 0) dx *= 0.5; } }
        let ax = 0, ay = 0, az = 0; // superficie en la que apoya
        if (ropa && y < hombro + 0.08) { const b = ropa.grilla.cercano(x, y, z, 0.045, pr); pr = b; if (b >= 0) { const a = b * 3, R = ropa.pos, Q = ropa.normal, hh = (x - R[a]) * Q[a] + (y - R[a + 1]) * Q[a + 1] + (z - R[a + 2]) * Q[a + 2], mn = (ext ? 0.009 : 0.005) + amp + orden * 0.006; if (hh < mn && hh > -0.03 && (x - R[a]) ** 2 + (y - R[a + 1]) ** 2 + (z - R[a + 2]) ** 2 - hh * hh < 3e-4) { const f = mn - hh; ax = Q[a]; ay = Q[a + 1]; az = Q[a + 2]; x += Q[a] * f; y += Q[a + 1] * f; z += Q[a + 2] * f; const v = dx * Q[a] + dy * Q[a + 1] + dz * Q[a + 2]; if (v < 0) { dx -= v * Q[a]; dy -= v * Q[a + 1]; dz -= v * Q[a + 2]; } if (F !== 'afuera' && Q[a + 1] > 0.25) { dx *= 0.5; dz += alFrente ? 0.4 : -0.4; } } } }
        for (let vez = 0; vez < 2; vez++) {
          const b = c.grilla.cercano(x, y, z, 0.07, pista); if (b < 0) break; pista = b; const a = b * 3, hh = (x - P[a]) * N[a] + (y - P[a + 1]) * N[a + 1] + (z - P[a + 2]) * N[a + 2], apoya = y < menton ? 1 - 0.55 * suave(hombro - 0.09, hombro - 0.02, y) * lim(N[a + 1] * 1.6) : 1, mn = Math.max(alza * apoya, Math.min(alza, amp + 0.004)) + capas.alto[b]; if (hh >= mn) { if (F !== 'afuera' && !corto && hh > mn && y > oy + 0.015) { const f = (hh - mn) * Math.min(1, paso / 0.012) * 0.55; x -= N[a] * f; y -= N[a + 1] * f; z -= N[a + 2] * f; } break; }
          if (!ax && !ay) { ax = N[a]; ay = N[a + 1]; az = N[a + 2]; }
          const f = mn - hh; x += N[a] * f; y += N[a + 1] * f; z += N[a + 2] * f; const v = dx * N[a] + dy * N[a + 1] + dz * N[a + 2]; if (v < 0) { dx -= v * N[a]; dy -= v * N[a + 1]; dz -= v * N[a + 2]; }
          // Sobre el hombro cae adelante o atrás, no hacia afuera
          if (y < hombro && N[a + 1] > 0.25) { dx *= 0.5; dz += alFrente ? 0.4 : -0.4; }
        }
        // En el piso se acuesta hacia afuera
        const suelo = 0.006 + amp + orden * 0.01 + r.azar * 0.006; if (y < suelo) { y = suelo; dy = 0; const q = Math.hypot(x, z) || 1; dx = (x / q) * 0.6 + (r.azar - 0.5); dz = z / q + (r.azar2 - 0.5) * 0.7; }
        const zc = y > oy - 0.13 ? cz : cz + 0.02, qx = x, qz = z - zc, q = Math.hypot(qx, qz) || 1, up = lim((y - oy - 0.02) / 0.09); nx = (qx / q) * (1 - up * 0.6); nz = (qz / q) * (1 - up * 0.6); ny = up; if (y < menton && F !== 'afuera' && (ax || ay || az)) { nx = nx * 0.25 + ax; ny = ny * 0.25 + ay; nz = nz * 0.25 + az; } // apoyada, la cinta queda plana y no de canto
        l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      }
      // Recto: todo termina a la misma altura. En capas: cada mechón mide lo mismo desde su raíz
      const enCapas = Math.min(sBlunt, (largo + 0.05) * desf), fin = Math.min(n * paso, largo * desf + (sBlunt + (enCapas - sBlunt) * p.capas - largo * desf) * recto);
      this.luz.fill(1, h * NODOS, h * NODOS + n + 1); this.hebras.push({ cel, nat: 0, fino: 0, v0: 0, filas: 0, ancho: 0, tejido: 0, marca: Infinity, r, s, n, ini, paso, largo: Math.max(0.004, fin), ext, alto: orden, patron: pt, capa, bola: F === 'afuera' && pt >= RULO });
    };
    const nivel = tejido ? 0 : p.fibra.densidad < 0.12 ? 0 : p.fibra.densidad < 0.4 ? 1 : 2;
    const atadas: RaizViva[] = [], pinzadas = new Map<Pinza, RaizViva[]>(), pinza = new Map<number, Pinza>(this.apartadas.flatMap((k) => PINZAS[k].de.map((s) => [s, k] as [number, Pinza]))), atada = p.atados.length > 0 || p.hileras.dibujo !== 'no', delSector: number[] = [];
    for (let ir = 0; ir < this.raices.length; ir++) {
      const r = this.raices[ir];      const ang = Math.abs(Math.atan2(r.x, r.z - czb)) * 57.2958, sobre = r.y - oyb - interp(linea, ang); if (sobre < 0) continue; const s = Pelo.sector(r.x, r.y, r.z, oyb, ozb, sobre, ang), m0 = p.sectores[SECTORES[s]], pt = m0.patron ?? p.fibra.patron, corta = T[ir] < 0.09 && T[ir] < m0.largo, m = corta && !this.entero ? { ...m0, largo: T[ir] } : m0; delSector[ir] = s; cel = ir; this.naturales[ir] = m0.largo; this.sobres[ir] = sobre;
      if (p.cresta > 0 && Math.abs(r.x) > p.cresta) continue;
      const viva = (): RaizViva => { const v: V3 = [0, 0, 0]; for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) v[e] += P[r.v[k] * 3 + e] * r.w[k]; return { i: ir, x: r.x, y: r.y, z: r.z, ang, fle: s < 3, sobre, p: v, azar: r.azar, azar2: r.azar2 }; }, pz = pinza.get(s);
      if (pz && m0.largo > ATABLE && T[ir] > ATABLE) { if (r.nivel <= (tejido ? 1 : 3)) { const l = pinzadas.get(pz); if (l) l.push(viva()); else pinzadas.set(pz, [viva()]); } continue; }
      if (atada && m.largo > 0.006 && T[ir] > ATABLE) { const q = { x: r.x, y: r.y, z: r.z, ang, fle: s < 3 }, hilera = enHileras(p.hileras, r, oyb, czb);
        if (hilera || p.atados.some((a) => toma(a, q, oyb, czb))) { if (r.nivel <= (tejido ? 1 : hilera ? 4 : 3)) atadas.push(viva()); continue; } }
      this.sueltas[ir] = 1; const tupido = tejido ? nivel : nivel + (pt >= 9 ? 2 : m.largo < 0.09 || pt > 6 ? 1 : 0) + (p.cresta > 0 ? 2 : 0); if (r.nivel <= tupido) una(r, m, s, false, sobre);
      // Extensiones: hileras debajo del pelo propio
      if (ex.lado !== 'no' && ang > 70 && sobre > 0.006 && sobre < 0.055 && r.nivel <= (ex.cantidad > 0.75 ? 3 : ex.cantidad > 0.5 ? 2 : 1) && (ex.cantidad > 0.33 || r.azar < 0.55) && (ex.lado === 'ambos' || (ex.lado === 'i') === r.x >= 0)) una(r, { largo: ex.largo, volumen: 0, forma: 'abajo', patron: ex.patron ?? pt, tinte: ex.tinte }, 7, true, sobre);
    }
    const armar = (q: Peinado, l: RaizViva[], cola?: (c: Cola) => void) => recoger({ c, p: q, cola, oy, cz, ky, kx, oyb, czb, patron: p.fibra.patron, linea: (a) => interp(linea, a), fuera: (q, rad, e, sobre) => this.fuera(c, capas, ropa, q, rad, e, sobre), traza: (t) => { const e = { pista: -1, ropa: -1 }, piel = [-1]; let l = 0; for (let i = 1; i < t.P.length; i++) { l += Math.hypot(t.P[i][0] - t.P[i - 1][0], t.P[i][1] - t.P[i - 1][1], t.P[i][2] - t.P[i - 1][2]); if (l > 0.007) { t.P[i] = [...t.P[i]]; this.fuera(c, capas, ropa, t.P[i], t.tipo === 2 ? 0.0045 : 0.0028, e, 0); } piel.push(l > 0.007 ? e.pista : -1); } this.sumar(t, delSector, piel); } }, l);
    if (atadas.length) armar(p, atadas, (q) => this.colas.push(q)); for (const [k, l] of pinzadas) armar({ ...p, atados: [{ ...ATADO, ...SUJETA, giro: PINZAS[k].giro, alto: PINZAS[k].alto }], hileras: HILERAS, sueltos: 0 }, l);
    this.cortar(p); for (const h of this.hebras) h.nat = h.largo; this.topar(); this.curvar(c, capas, p);
  }
  /** Lleva cada mechón hasta donde lo dejan el corte, la navaja y la entresacadora. */
  topar(): void { for (const h of this.hebras) { const t = (h.ext ? this.topesExt : this.topes)[h.cel]; if (h.fija) { h.no = !!h.propia && t <= ATABLE; continue; } h.no = t < 0.006; let l = Math.max(0.004, Math.min(h.nat, t)); const { azar: a, azar2: b } = h.r, f = this.filos[h.cel], v = this.ralos[h.cel];
    if (f && l > AFINABLE) l -= Math.min(l * 0.4, 0.09) * f * azar(a * 33.1 + b * 11); h.fino = l; // navaja: puntas desparejas
    if (v && l > AFINABLE && azar(a * 91.7 + 0.3) < v * 0.78) l *= 0.2 + 0.32 * azar(b * 57.3); if (v && h.bola) l *= 1 - 0.22 * v; h.largo = l; } /* entresacado: algunos mechones quedan cortos por dentro */ }
  /** Saca un punto de la piel, la ropa y el piso. Devuelve hacia dónde lo empujó. */
  private fuera(c: Cuerpo, capas: Capas, ropa: Obstaculo | null, q: V3, rad: number, e: { pista: number; ropa: number }, sobre: number): V3 | null {
    let n: V3 | null = null; const P = c.pos, N = c.normal, empuja = (x: number, y: number, z: number, f: number) => { q[0] += x * f; q[1] += y * f; q[2] += z * f; n = [x, y, z]; };
    if (ropa && q[1] < this.marco.oy - 0.06) { const b = ropa.grilla.cercano(q[0], q[1], q[2], 0.06, e.ropa); e.ropa = b; if (b >= 0) { const a = b * 3, R = ropa.pos, Q = ropa.normal, h = (q[0] - R[a]) * Q[a] + (q[1] - R[a + 1]) * Q[a + 1] + (q[2] - R[a + 2]) * Q[a + 2]; if (h < rad + 0.004 + sobre && h > -0.045) empuja(Q[a], Q[a + 1], Q[a + 2], rad + 0.004 + sobre - h); } }
    for (let v = 0; v < 2; v++) { const b = c.grilla.cercano(q[0], q[1], q[2], 0.07, e.pista); if (b < 0) break; e.pista = b; const a = b * 3, f = rad + sobre + capas.alto[b] - ((q[0] - P[a]) * N[a] + (q[1] - P[a + 1]) * N[a + 1] + (q[2] - P[a + 2]) * N[a + 2]); if (f <= 0) break; empuja(N[a], N[a + 1], N[a + 2], f); }
    if (q[1] < rad + 0.004) { q[1] = rad + 0.004; n = [0, 1, 0]; } return n;
  }
  /** Agrega un mechón ya armado, con sus puntos a distancias iguales. */
  private sumar(t: Traza, delSector: number[], piel: number[]): void {
    const h = this.hebras.length, m = t.P.length; if (h >= HEBRAS || m < 2) return; let L = 0; const S = [0]; for (let i = 1; i < m; i++) S.push((L += Math.hypot(t.P[i][0] - t.P[i - 1][0], t.P[i][1] - t.P[i - 1][1], t.P[i][2] - t.P[i - 1][2]))); if (L < 0.004) return;
    const n = Math.min(NODOS - 1, Math.max(m - 1, 4)), ini = h * NODOS * 3, G = this.caminos, M = this.afuera; for (let i = 0, a = 1; i <= n; i++) { const s = (i / n) * L; while (a < m - 1 && S[a] < s) a++; const b = Math.min(1, Math.max(0, (s - S[a - 1]) / (S[a] - S[a - 1] || 1))), j = ini + i * 3; for (let q = 0; q < 3; q++) { G[j + q] = t.P[a - 1][q] + (t.P[a][q] - t.P[a - 1][q]) * b; M[j + q] = t.N[a - 1][q] + (t.N[a][q] - t.N[a - 1][q]) * b; } this.piel[h * NODOS + i] = piel[b < 0.5 ? a - 1 : a]; this.luz[h * NODOS + i] = t.luz ? t.luz[a - 1] + (t.luz[a] - t.luz[a - 1]) * b : 1; }
    const r = this.raices[t.de]; this.hebras.push({ cel: t.de, nat: L, fino: L, v0: 0, filas: 0, ancho: 0, tejido: 0, marca: Infinity, propia: t.propia, r: { ...r, azar: azar(h + 0.21), azar2: azar(h + 0.77) }, s: delSector[t.de], n, ini, paso: L / n, largo: L, ext: false, alto: 1, patron: t.patron ?? 0, capa: 0, bola: !!t.bola, fija: true, tipo: t.tipo, w: t.w, cordon: t.cordon });
  }

  /** Cortes rectos de antes de la peluquería: cada mechón termina en el primero que cruza. */
  private cortar(p: Peinado): void { for (const k of p.cortes) this.corte(k); }
  private corte(k: Corte): void {
    const G = this.caminos, { tope, topeZ } = this.marco;
      const E = [k.ojo[0], k.ojo[1] + tope, k.ojo[2] + topeZ], a = [0, 1, 2].map((i) => k.a[i] - k.ojo[i]), b = [0, 1, 2].map((i) => k.b[i] - k.ojo[i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nn = n[0] ** 2 + n[1] ** 2 + n[2] ** 2; if (nn < 1e-12) return;
      const det = (u: number[], v: number[]) => ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]) / nn;
      for (const h of this.hebras) {
        if (k.libres.includes(SECTORES[h.s])) continue; let d0 = 0; const fin = Math.min(h.n, Math.ceil(h.largo / h.paso));
        for (let i = 0; i <= fin; i++) { const j = h.ini + i * 3, d = (G[j] - E[0]) * n[0] + (G[j + 1] - E[1]) * n[1] + (G[j + 2] - E[2]) * n[2]; if (i && d * d0 <= 0 && d !== d0) { const t = d0 / (d0 - d), X = [0, 1, 2].map((q) => G[j - 3 + q] + (G[j + q] - G[j - 3 + q]) * t - E[q]); if (det(X, b) >= 0 && det(a, X) >= 0) { h.largo = Math.min(h.largo, Math.max(0.004, (i - 1 + t) * h.paso)); break; } } d0 = d; }
      }
  }
  /** Puntas hacia adentro o hacia afuera. */
  private curvar(c: Cuerpo, capas: Capas, p: Peinado): void {
    const k = p.puntas.curva; if (Math.abs(k) < 0.02 || p.tejido !== 'suelto') return; const G = this.caminos, M = this.afuera, P = c.pos, N = c.normal, Z = 0.07;
    for (const h of this.hebras) { if (h.largo < 0.09 || h.fija) continue; const fin = h.ini + Math.min(h.n, Math.round(h.largo / h.paso)) * 3 + 1, kk = h.s > 2 && k > 0 ? k * (1 - 0.8 * suave(this.marco.oy - 0.12, this.marco.oy - 0.03, G[fin])) : k; for (let i = Math.max(1, Math.floor((h.largo - Z) / h.paso)); i <= Math.min(h.n, Math.ceil(h.largo / h.paso)); i++) {
      const j = h.ini + i * 3, t = Math.max(0, 1 - (h.largo - i * h.paso) / Z), d = kk * t * t * 0.045; for (let q = 0; q < 3; q++) G[j + q] += M[j + q] * d; G[j + 1] += Math.abs(kk) * t * t * 0.016;
      const b = c.grilla.cercano(G[j], G[j + 1], G[j + 2], 0.05); if (b >= 0) { const a = b * 3, f = h.capa + capas.alto[b] + AMP[h.patron] - ((G[j] - P[a]) * N[a] + (G[j + 1] - P[a + 1]) * N[a + 1] + (G[j + 2] - P[a + 2]) * N[a + 2]); if (f > 0) for (let q = 0; q < 3; q++) G[j + q] += N[a + q] * f; }
    } }
  }

  /** Convierte los mechones peinados en malla: cintas, tirabuzones o cordones, con su color. */
  tejer(p: Peinado): void {
    const G = this.caminos, M = this.afuera, X = this.pos, Q = this.normal, U = this.uv, C = this.color, I = this.tri, tej = p.tejido, grueso = 0.7 + p.fibra.grosor * 0.6, fz = p.fibra.frizz; let nv = 0, ni = 0;
    const tipo = (h: Hebra) => h.tipo ?? (tej !== 'suelto' ? 2 : h.patron >= RULO ? 1 : 0), filas = (h: Hebra, e: number) => { const t = tipo(h); if (h.fija && t === 0) return Math.max(4, Math.min(196, Math.ceil((h.n * Math.max(1, AMP[h.patron] ? 1.2 : 0.9)) / e))) + 1; const v = t === 2 ? 0.0052 : t === 1 ? VUELTA[h.patron] / 7 : h.patron > 1 ? Math.min(0.02, VUELTA[h.patron] / 7) : 0.02; return Math.max(3, Math.min(t === 0 ? 110 : 200, Math.ceil(h.largo / (v * e)))) + 1; }, ancho = (h: Hebra) => [3, 2, 5][tipo(h)];
    // Si no entra todo, se espacian los puntos de cada mechón: nunca faltan mechones
    let e = 1; for (let k = 0; k < 6; k++) { let v = 0, t = 0; for (const h of this.hebras) { const f = filas(h, e), a = ancho(h); v += f * a; t += (f - 1) * (a === 5 ? 5 : a - 1) * 6; } if (v <= TOPE_V && t <= TOPE_I) break; e *= Math.max(v / TOPE_V, t / TOPE_I) * 1.04; }
    const tk = p.tecnica, k2 = rgb(tk.color), cache = new Map<Tinte, [number, number, number][]>(), pinta = (t: Tinte) => { let v = cache.get(t); if (!v) cache.set(t, (v = [rgb(t.raiz), rgb(t.medios), rgb(t.puntas)])); return v; }, rx = p.raya * 0.05;
    const o = [0, 0, 0], m = [0, 0, 0], tg = [0, 0, 0], S = [0, 0, 0], W = [0, 0, 0], col = [0, 0, 0];
    this.hebras.forEach((h, hi) => {
      h.v0 = nv; h.filas = 0; h.tejido = 0; if (h.no) return;
      const f = filas(h, e), t = tipo(h), tj = h.cordon ?? tej, A = ancho(h), { r } = h, [c0, c1, c2] = pinta((h.ext ? p.extensiones.tinte : p.sectores[SECTORES[h.s]].tinte) ?? p.tinte), v0 = nv, tono = tipo(h) === 1 ? 0.8 + r.azar * 0.36 : 0.9 + r.azar * 0.2, amp = AMP[h.patron], vuelta = Math.max(VUELTA[h.patron] * (1 + (r.azar2 - 0.5) * (0.34 + fz * 0.5)), (h.largo * 6) / f);
      const mechon = p.mechones.findLast((k) => Math.hypot(k.raiz[0] - r.x, k.raiz[1] - r.y, k.raiz[2] - r.z) < k.radio), km = mechon ? rgb(mechon.color) : k2, iris = tk.tipo === 'arcoiris' ? arcoiris(r.x * 5.2 + r.z * 3 + r.y * 2) : k2, mano = r.azar2 > 0.5 ? 1 : -1, fase = t === 0 ? Math.floor(r.azar * 4) * 0.5 + r.x * 22 + r.y * 9 : r.azar * 6.283;
      const elegida = tk.tipo === 'mechas' || tk.tipo === 'balayage' ? r.azar2 < 0.12 + tk.cantidad * 0.6 : tk.tipo === 'moneyPiece' ? h.s < 5 && r.z > 0.139 - 0.075 - tk.cantidad * 0.03 && Math.abs(r.x) > 0.012 - tk.cantidad * 0.01 && r.y > 1.659 + 0.04 : tk.tipo === 'mitades' ? r.x > rx : tk.tipo === 'arcoiris' ? r.azar2 < 0.15 + tk.cantidad * 0.85 : false;
      const w0 = t === 0 ? (h.fija ? 0.0084 * (h.w ?? 1) : h.largo < 0.09 ? 0.0062 : p.fibra.densidad < 0.4 ? 0.0115 : 0.0092) * grueso * (0.85 + r.azar * 0.3) : t === 1 ? vuelta * (h.patron > 8 ? 0.31 : 0.215) * grueso : (tj === 'locs' ? 0.0056 : 0.005) * grueso * (h.w ?? 1), variante = Math.floor(r.azar * 4), vFin = h.fija && h.largo < 0.2 ? 0.55 : h.largo < 0.09 ? 0.95 : Math.min(0.92, 0.35 + p.puntas.desfilado * 0.57 + this.filos[h.cel] * 0.35), filo = h.fija ? 0 : this.filos[h.cel] * 0.8, flaco = h.fija ? 1 : 1 - this.ralos[h.cel] * 0.32;
      h.filas = f; h.ancho = A; h.tejido = h.largo;
      for (let i = 0; i < f; i++) {
        const u = i / (f - 1), s = u * h.largo, g = Math.min(h.n - 1e-6, s / h.paso), a = Math.floor(g), b = g - a, ja = h.ini + a * 3, jb = Math.min(ja + 3, h.ini + h.n * 3), jz = Math.max(h.ini, ja - 3), jd = Math.min(jb + 3, h.ini + h.n * 3);
        for (let q = 0; q < 3; q++) { const p0 = G[jz + q], p1 = G[ja + q], p2 = G[jb + q], p3 = G[jd + q]; o[q] = p1 + 0.5 * b * (p2 - p0 + b * (2 * p0 - 5 * p1 + 4 * p2 - p3 + b * (3 * (p1 - p2) + p3 - p0))); m[q] = M[ja + q] + (M[jb + q] - M[ja + q]) * b; tg[q] = (p2 - p0) * (1 - b) + (p3 - p1) * b; }
        let l = Math.hypot(tg[0], tg[1], tg[2]) || 1; tg[0] /= l; tg[1] /= l; tg[2] /= l; S[0] = tg[1] * m[2] - tg[2] * m[1]; S[1] = tg[2] * m[0] - tg[0] * m[2]; S[2] = tg[0] * m[1] - tg[1] * m[0]; l = Math.hypot(S[0], S[1], S[2]); if (l < 0.05) { S[0] = tg[2]; S[1] = 0; S[2] = -tg[0]; l = Math.hypot(S[0], S[2]) || 1; } S[0] /= l; S[1] /= l; S[2] /= l; W[0] = S[1] * tg[2] - S[2] * tg[1]; W[1] = S[2] * tg[0] - S[0] * tg[2]; W[2] = S[0] * tg[1] - S[1] * tg[0];
        // ---- Color: raíz, medios y puntas; después la técnica y los mechones pintados ----
        const z1 = suave(0.06, 0.4, u), z2 = suave(0.5, 0.95, u); const x = mechon ? 0 : elegida ? (tk.tipo === 'balayage' || tk.tipo === 'arcoiris' ? suave(0.05, 0.4, u) : tk.tipo === 'mitades' ? 1 : suave(0.0, 0.08, u)) : 0; for (let q = 0; q < 3; q++) { let v = c0[q] + (c1[q] - c0[q]) * z1; v += (c2[q] - v) * z2; col[q] = Math.min(255, (v + (iris[q] - v) * x) * tono); } if (mechon) for (let q = 0; q < 3; q++) col[q] = Math.min(255, km[q] * tono);
        if (this.marcando && s > h.marca) for (let q = 0; q < 3; q++) col[q] += (CAE[q] - col[q]) * 0.85;
        let ao = (0.62 + 0.38 * Math.min(1, h.alto * 1.3 + (h.ext ? 0 : 0.12))) * (h.fija ? 1 : 0.72 + 0.28 * Math.min(1, s / 0.05)); { const l0 = this.luz[(h.ini / 3) + a]; ao *= l0 + (this.luz[Math.min(h.ini / 3 + a + 1, h.ini / 3 + h.n)] - l0) * b; }
        const punta = flaco * (filo ? 1 - filo * suave(0.5, 1, u) : 1);
        if (t === 0) {
          const am = amp * suave(0.04, 0.2, s) * (1 + fz * 0.4), w = (s * 6.283) / vuelta + fase, sn = Math.sin(w), cs = Math.cos(w), wd = w0 * (h.ext ? 1.35 : 1) * (0.2 + 0.8 * Math.min(1, s / 0.014)) * (0.7 + 0.5 * Math.min(1, u * 4)) * (1 - 0.4 * p.puntas.desfilado * u * u) * punta, ff = fz * 0.004 * Math.sin(s * 190 + r.azar * 40) * u;
          for (let k = 0; k < 3; k++) { const a1 = k - 1, cv = (1 - a1 * a1) * wd * 0.3; for (let q = 0; q < 3; q++) { X[(nv + k) * 3 + q] = o[q] + S[q] * (a1 * wd + sn * am + ff) + W[q] * (cv + (0.5 + 0.5 * cs) * am * 0.8); Q[(nv + k) * 3 + q] = m[q] + S[q] * (a1 * 0.4 + cs * am * 45) - tg[q] * sn * am * 25; } U[(nv + k) * 2] = (variante + (k / 2) * 0.96 + 0.02) / 4; U[(nv + k) * 2 + 1] = u * vFin; }
        } else if (t === 1) {
          const w = mano * ((s * 6.283) / vuelta) + fase + fz * 1.6 * Math.sin(s * 70 + r.azar * 30), ra = Math.min(amp, 0.0008 + s * 0.36) * (h.bola || h.patron > 8 ? 1 + Math.min(1.3, s * 11) : 1 - 0.3 * u * u) * (1 + fz * 0.35 * Math.sin(s * 230 + r.azar2 * 50)) * (h.fija ? 1 : 1 - 0.35 * this.ralos[h.cel]), cs = Math.cos(w), sn = Math.sin(w); const suelta = h.bola || h.patron > 8 ? 0.3 : 1; ao *= 1 - (0.3 - 0.3 * sn) * (0.5 + 0.5 * suelta);
          for (let k = 0; k < 2; k++) { const d = (k * 2 - 1) * w0 * punta; for (let q = 0; q < 3; q++) { const rad = S[q] * cs + W[q] * sn; X[(nv + k) * 3 + q] = o[q] + rad * ra + tg[q] * (s < 0.004 ? 0 : d); Q[(nv + k) * 3 + q] = rad * (0.3 + 0.55 * suelta) + m[q] * (0.95 - 0.5 * suelta) + tg[q] * (k * 2 - 1) * 0.3; } U[(nv + k) * 2] = (variante + 0.12 + k * 0.76) / 4; U[(nv + k) * 2 + 1] = 0.02 + u * 0.3; }
        } else {
          const vv = tj === 'trenzas' ? 0.0155 : tj === 'twists' ? 0.013 : 0.03, ph = (s * 3.1416) / vv;
          for (let k = 0; k < 5; k++) { const an = (k / 5) * 6.283, cs = Math.cos(an), sn = Math.sin(an), bulto = tj === 'trenzas' ? Math.abs(Math.sin(ph + (cs > 0 ? 0 : 1.57))) : tj === 'twists' ? Math.abs(Math.sin(ph + an)) : 0.6 + 0.4 * Math.sin(ph * 1.7 + r.azar * 30 + an), rr = w0 * (0.72 + 0.42 * bulto) * (u > 0.94 ? 1 - (u - 0.94) * 11 : 1) * (tj === 'locs' ? 1 : 1 - u * 0.25); for (let q = 0; q < 3; q++) { const rad = S[q] * cs * 1.15 + W[q] * sn * 0.9; X[(nv + k) * 3 + q] = o[q] + rad * rr; Q[(nv + k) * 3 + q] = rad + m[q] * 0.3 + tg[q] * Math.cos(ph + (cs > 0 ? 0 : 1.57)) * 0.5; } U[(nv + k) * 2] = (variante + 0.3 + (k / 5) * 0.4) / 4; U[(nv + k) * 2 + 1] = 0.02 + ((s * 6) % 0.2); C[(nv + k) * 4 + 3] = 255 * ao * (0.45 + 0.55 * bulto); }
        }
        // Lo atado se aplana contra la piel en vez de meterse
        if (h.fija && this.cuerpo) { const b0 = this.piel[h.ini / 3 + a], b1 = this.piel[jb / 3]; for (const v of b0 === b1 ? [b0] : [b0, b1]) if (v >= 0) { const P = this.cuerpo.pos, N = this.cuerpo.normal, z = v * 3; for (let k = 0; k < A; k++) { const x = (nv + k) * 3, d = (X[x] - P[z]) * N[z] + (X[x + 1] - P[z + 1]) * N[z + 1] + (X[x + 2] - P[z + 2]) * N[z + 2]; if (d < 0.0004 && d > -0.03) for (let q = 0; q < 3; q++) X[x + q] += N[z + q] * (0.0004 - d); } } }
        for (let k = 0; k < A; k++) { const q = (nv + k) * 4; C[q] = col[0]; C[q + 1] = col[1]; C[q + 2] = col[2]; const y = (nv + k) * 3 + 1; if (X[y] < 0.001) X[y] = 0.001; if (t !== 2) C[q + 3] = 255 * ao; this.de[nv + k] = hi; }
        nv += A;
      }
      for (let i = 0; i < f - 1; i++) for (let k = 0; k < (A === 5 ? 5 : A - 1); k++) { const a = v0 + i * A + k, b = v0 + i * A + ((k + 1) % A); I[ni++] = a; I[ni++] = b; I[ni++] = a + A; I[ni++] = b; I[ni++] = b + A; I[ni++] = a + A; }
    });
    this.vertices = nv; this.indices = ni;
  }
  generar(c: Cuerpo, capas: Capas, p: Peinado, ropa: Obstaculo | null = null): void { this.peinar(c, capas, p, ropa); this.tejer(p); }
  /** Raíz del mechón al que pertenece un vértice, en la cabeza de referencia. */
  raizDe(v: number): [number, number, number] { const { r } = this.hebras[this.de[v]]; return [r.x, r.y, r.z]; }
  /** Largo del mechón al que pertenece un vértice. */
  largoDe(v: number): number { return this.hebras[this.de[v]].largo; }
  /** Zona de la pinza a la que pertenece un vértice. */
  zonaDe(v: number): Pinza { const s = this.hebras[this.de[v]].s; return (Object.keys(PINZAS) as Pinza[]).find((k) => (PINZAS[k].de as readonly number[]).includes(s))!; }
  /** Distancia de un vértice a la raíz de su mechón, para pruebas. */
  dist(v: number): number { const j = this.hebras[this.de[v]].ini, G = this.caminos, X = this.pos; return Math.hypot(X[v * 3] - G[j], X[v * 3 + 1] - G[j + 1], X[v * 3 + 2] - G[j + 2]); }
  /** Mechones con su sector y la altura a la que terminan, para pruebas. */
  puntas(): { sector: number; ext: boolean; x: number; y: number }[] { return this.hebras.map((h) => { const j = h.ini + Math.min(h.n, Math.round(h.largo / h.paso)) * 3; return { sector: h.s, ext: h.ext, x: this.caminos[j], y: this.caminos[j + 1] }; }); }
}
