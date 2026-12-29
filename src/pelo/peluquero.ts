/** Tijera, máquina y tónico: cambian hasta dónde llega el pelo de cada raíz mientras el dedo se mueve. Lo definitivo se escribe en el mapa del peinado al soltar. */
import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import { escribirMapa, LARGO_MAX, RAICES, type Peinado } from './peinado.ts';
import { PINZAS, type Hebra, type Pelo } from './pelo.ts';

/** Cómo se ve ahora: matriz del personaje a la pantalla (por columnas) y medida del lienzo. */
export interface Mira { m: ArrayLike<number>; ancho: number; alto: number }
export type Resultado = Pick<Peinado, 'mapa' | 'mapaExt'> & Partial<Pick<Peinado, 'atados' | 'hileras'>>;
/** Alto de la grilla de profundidad del cuerpo. */ const FINO = 220;
/** Metros que puede quedar algo detrás de la piel y contar como a la vista. */ const HOLGURA = 0.014;
/** Metros por segundo que crece lo corto, y cuánto más rápido lo largo. */ const CRECE = 0.05, CRECE_LARGO = 0.9;

export class Peluquero {
  private mira: Mira = { m: [], ancho: 1, alto: 1 }; private hondo = new Float32Array(0); private cols = 1;
  /** Pantalla de cada nudo: x, y y si se ve. */ private nudos = new Float32Array(0); private raiz = new Float32Array(RAICES * 3);
  /** Raíz del otro lado. */ private otra: Int16Array | null = null;
  /** De cada raíz suelta, el mechón dibujado más cercano: las que no se dibujan siguen a su vecina. */ private guia = new Int16Array(RAICES); private guiaExt = new Int16Array(RAICES);
  /** El mechón dibujado del otro lado, por lugar en la lista. */ private par: Int16Array = new Int16Array(0); private marcas = new Float32Array(0);
  private cola: number[] = []; private pintada: number[] = []; private espejo = false; private tocado = false;
  constructor(private pelo: Pelo) {}

  private proyectar(x: number, y: number, z: number): [number, number, number] { const { m, ancho, alto } = this.mira, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) * 0.5 * ancho, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5 * alto, w]; }
  /** Prepara un gesto: qué tapa el cuerpo y dónde está cada mechón en la pantalla. La cámara no se mueve hasta soltar. */
  empezar(c: Cuerpo, mira: Mira, espejo: boolean): void {
    this.mira = mira; this.espejo = espejo; this.tocado = false; this.cola = this.pelo.colas.map(() => Infinity); this.pintada = [...this.cola];
    // Profundidad del cuerpo, como la guardaría una placa de video, en una grilla gruesa
    const k = FINO / mira.alto, W = (this.cols = Math.max(1, Math.ceil(mira.ancho * k))), Z = (this.hondo = new Float32Array(W * FINO).fill(1e9)), P = c.pos, T = c.triForma, n = P.length / 3, S = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const [x, y, w] = this.proyectar(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); S[i * 3] = x * k; S[i * 3 + 1] = y * k; S[i * 3 + 2] = w; }
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, d = T[t + 2] * 3, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], dx = S[d], dy = S[d + 1], det = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay); if (Math.abs(det) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, dx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, dx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, dy))), y1 = Math.min(FINO - 1, Math.ceil(Math.max(ay, by, dy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x + 0.5 - ax) * (dy - ay) - (dx - ax) * (y + 0.5 - ay)) / det, v = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / det; if (u < -0.02 || v < -0.02 || u + v > 1.02) continue; const w = S[a + 2] + u * (S[b + 2] - S[a + 2]) + v * (S[d + 2] - S[a + 2]), i = y * W + x; if (w < Z[i]) Z[i] = w; }
    }
    const { raices, hebras, caminos: G } = this.pelo;
    raices.forEach((r, i) => { let x = 0, y = 0, z = 0; for (let e = 0; e < 3; e++) { const v = r.v[e] * 3; x += P[v] * r.w[e]; y += P[v + 1] * r.w[e]; z += P[v + 2] * r.w[e]; } this.anotar(this.raiz, i * 3, x, y, z); });
    if (this.nudos.length < G.length) this.nudos = new Float32Array(G.length); for (const h of hebras) if (!h.fija) for (let i = 0; i <= h.n; i++) { const j = h.ini + i * 3; this.anotar(this.nudos, j, G[j], G[j + 1], G[j + 2]); }
    this.emparejar();
  }
  private anotar(a: Float32Array, j: number, x: number, y: number, z: number): void { const [sx, sy, w] = this.proyectar(x, y, z), k = FINO / this.mira.alto, c = Math.floor(sx * k), f = Math.floor(sy * k); a[j] = sx; a[j + 1] = sy; a[j + 2] = c < 0 || f < 0 || c >= this.cols || f >= FINO || w < this.hondo[f * this.cols + c] + HOLGURA ? 1 : 0; }
  private emparejar(): void {
    const { raices: R, hebras: H, sueltas } = this.pelo, cerca = (x: number, y: number, z: number, l: number[], cel: (i: number) => number, tope: number) => { let m = -1, md = tope * tope; for (const i of l) { const r = R[cel(i)], d = (r.x - x) ** 2 + (r.y - y) ** 2 + (r.z - z) ** 2; if (d < md) { md = d; m = i; } } return m; };
    if (!this.otra) { const l = R.map((_, i) => i); this.otra = Int16Array.from(R, (r) => cerca(-r.x, r.y, r.z, l, (i) => i, 9)); }
    this.par = new Int16Array(H.length).fill(-1); this.marcas = new Float32Array(H.length).fill(Infinity);
    for (const ext of [false, true]) {
      const l = H.flatMap((h, i) => (!h.fija && h.ext === ext ? [i] : [])), cel = (i: number) => H[i].cel, g = ext ? this.guiaExt : this.guia; g.fill(-1);
      for (const i of l) g[H[i].cel] = i; if (this.espejo) for (const i of l) { const r = H[i].r; this.par[i] = cerca(-r.x, r.y, r.z, l, cel, 0.02); }
      if (!ext) for (let i = 0; i < RAICES; i++) if (g[i] < 0 && sueltas[i]) g[i] = cerca(R[i].x, R[i].y, R[i].z, l, cel, 0.016);
    }
  }

  // ---------- Tijera ----------
  /** Suma un tramo del trazo. `todo`: corta también lo que tapa el cuerpo. */
  trazo(x0: number, y0: number, x1: number, y1: number, todo: boolean): void {
    /** Fracción del tramo A→B del mechón donde lo cruza la tijera, o -1. */
    const cruce = (ax: number, ay: number, bx: number, by: number): number => { const rx = bx - ax, ry = by - ay, sx = x1 - x0, sy = y1 - y0, d = rx * sy - ry * sx; if (Math.abs(d) < 1e-9) return -1; const t = ((x0 - ax) * sy - (y0 - ay) * sx) / d, u = ((x0 - ax) * ry - (y0 - ay) * rx) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1; };
    const H = this.pelo.hebras, S = this.nudos; H.forEach((h, k) => { if (h.fija || h.no) return; const fin = Math.min(h.n, Math.ceil(Math.min(h.largo, this.marcas[k]) / h.paso)); for (let i = 1; i <= fin; i++) { const j = h.ini + i * 3; if (!todo && !S[j + 2]) continue; const t = cruce(S[j - 3], S[j - 2], S[j], S[j + 1]); if (t < 0) continue; const l = (i - 1 + t) * h.paso; if (l < Math.min(h.largo, this.marcas[k])) this.marcas[k] = l; break; } });
    this.pelo.colas.forEach((c, k) => { let a = this.proyectar(...c.P[0]); for (let i = 1; i < c.P.length; i++) { const b = this.proyectar(...c.P[i]), t = cruce(a[0], a[1], b[0], b[1]); a = b; if (t < 0) continue; const l = c.S[i - 1] + (c.S[i] - c.S[i - 1]) * t - c.base; if (l > 0.02) { this.cola[k] = Math.min(this.cola[k], l); break; } } });
    // Dos colas de un mismo atado, o las trenzas cosidas, comparten el largo: se acortan juntas
    const C = this.pelo.colas; C.forEach((c, k) => { const m = Math.min(...C.map((d, j) => (d.atado === c.atado ? this.cola[j] : Infinity))); if (m === this.pintada[k]) return; this.cola[k] = this.pintada[k] = m; this.pintarCola(k); });
    H.forEach((h, k) => { const o = this.par[k]; h.marca = Math.min(this.marcas[k], o >= 0 ? this.marcas[o] : Infinity); if (h.marca < h.largo) this.tocado = true; }); if (this.cola.some(Number.isFinite)) this.tocado = true; this.pelo.marcando = true;
  }
  /** Marca, en lo que forma la cola, desde dónde se va a caer. */
  private pintarCola(k: number): void {
    const { hebras: H, caminos: G, colas } = this.pelo, c = colas[k], corte = this.cola[k] + c.base; H.forEach((h, q) => { if (!h.fija || h.propia) return; for (let i = 0; i <= h.n; i++) { const j = h.ini + i * 3; let d = 0.008, m = -1; for (let e = 0; e < c.P.length; e++) { const p = c.P[e], l = (p[0] - G[j]) ** 2 + (p[1] - G[j + 1]) ** 2 + (p[2] - G[j + 2]) ** 2; if (l < d) { d = l; m = e; } } if (m >= 0 && c.S[m] > corte) { this.marcas[q] = Math.min(this.marcas[q], Math.max(0, i - 0.5) * h.paso); return; } } });
  }
  /** Extremos de lo que cuelga y se va a cortar, para señalarlo. */
  colasCortadas(): [number, number][] { return this.pelo.colas.flatMap((c, k) => { if (!Number.isFinite(this.cola[k])) return []; const i = c.S.findIndex((s) => s >= this.cola[k] + c.base), [x, y] = this.proyectar(...c.P[Math.max(0, i)]); return [[x, y] as [number, number]]; }); }

  // ---------- Máquina ----------
  private dentro(j: number, x0: number, y0: number, x1: number, y1: number, r: number, S = this.raiz): boolean { const dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((S[j] - x0) * dx + (S[j + 1] - y0) * dy) / q)) : 0; return (S[j] - x0 - dx * t) ** 2 + (S[j + 1] - y0 - dy * t) ** 2 < r * r; }
  private apartada(i: number): boolean { return !this.pelo.sueltas[i] && this.pelo.apartadas.some((k) => (PINZAS[k].de as readonly number[]).includes(this.pelo.sectorDe[i])); }
  /** Pasa la máquina entre dos puntos. Afeita lo que nace ahí, aunque lo tape pelo de más arriba. */
  maquina(x0: number, y0: number, x1: number, y1: number, radio: number, largo: number): void { this.rapar(this.pelo.raices.flatMap((_, i) => (this.raiz[i * 3 + 2] && this.dentro(i * 3, x0, y0, x1, y1, radio) ? [i] : [])), largo); }
  /** Pasa la máquina por toda la zona que nace bajo un punto. */
  zona(x: number, y: number, radio: number, largo: number): void { let m = -1, md = Math.max(radio, 40) ** 2; for (let i = 0; i < RAICES; i++) { const d = (this.raiz[i * 3] - x) ** 2 + (this.raiz[i * 3 + 1] - y) ** 2; if (this.raiz[i * 3 + 2] && d < md && this.pelo.sectorDe[i] < 255) { md = d; m = i; } } if (m < 0) return; const s = Object.values(PINZAS).find((z) => (z.de as readonly number[]).includes(this.pelo.sectorDe[m]))!; this.rapar(this.pelo.raices.flatMap((_, i) => ((s.de as readonly number[]).includes(this.pelo.sectorDe[i]) ? [i] : [])), largo); }
  private rapar(l: number[], largo: number): void {
    const { topes, topesExt } = this.pelo, va = new Set(l); if (this.espejo) for (let i = 0; i < RAICES; i++) if (va.has(this.otra![i]) && !l.includes(i)) va.add(i);
    for (const i of va) { if (this.pelo.sectorDe[i] === 255 || this.apartada(i)) continue; if (topes[i] > largo) { topes[i] = largo; this.tocado = true; } topesExt[i] = Math.min(topesExt[i], largo); } this.pelo.topar();
  }

  // ---------- Tónico ----------
  /** Alarga lo que toca el pincel durante `dt` segundos. Devuelve si tocó pelo y si a algo le faltaba crecer. */
  crecer(x: number, y: number, radio: number, dt: number): { toca: boolean; falta: boolean } {
    const { hebras: H, topes, topesExt } = this.pelo, S = this.nudos, sube = new Set<number>(); let toca = false;
    H.forEach((h, k) => { if (h.fija) return; const fin = h.no ? 0 : Math.min(h.n, Math.ceil(h.largo / h.paso)); for (let i = 0; i <= fin; i += i + 4 > fin && i < fin ? fin - i : 4) if (S[h.ini + i * 3 + 2] && this.dentro(h.ini + i * 3, x, y, x, y, radio, S)) { toca = true; if ((h.ext ? topesExt : topes)[h.cel] < h.nat) { sube.add(k); if (this.par[k] >= 0) sube.add(this.par[k]); } break; } });
    const nuevo = (h: Hebra) => { const t = Math.max(0.006, (h.ext ? topesExt : topes)[h.cel]), n = t + (CRECE + CRECE_LARGO * t) * dt; return n >= h.nat ? Infinity : n; }, va = new Map([...sube].map((k) => [k, nuevo(H[k])]));
    for (let i = 0; i < RAICES; i++) { const a = va.get(this.guia[i]), b = va.get(this.guiaExt[i]); if (a !== undefined) topes[i] = Math.max(topes[i], a); if (b !== undefined) topesExt[i] = Math.max(topesExt[i], b); }
    if (va.size) { this.tocado = true; this.pelo.topar(); } return { toca, falta: va.size > 0 };
  }

  // ---------- Cierre ----------
  /** Se arrepintió: segundo dedo o gesto cortado por el sistema. */
  cancelar(): void { for (const h of this.pelo.hebras) h.marca = Infinity; this.pelo.marcando = false; }
  /** Deja lo hecho en el peinado, o null si no cambió nada. */
  terminar(p: Peinado): Resultado | null {
    const { hebras: H, topes, topesExt, colas } = this.pelo; if (!this.tocado) { this.cancelar(); return null; }
    if (this.pelo.marcando) for (let i = 0; i < RAICES; i++) { const a = H[this.guia[i]], b = H[this.guiaExt[i]]; if (a && a.marca < a.largo) topes[i] = Math.min(topes[i], a.marca); if (b && b.marca < b.largo) topesExt[i] = Math.min(topesExt[i], b.marca); }
    let { atados, hileras } = p; colas.forEach((c, k) => {
      const l = this.cola[k]; if (!Number.isFinite(l)) return; if (c.atado < 0) { hileras = { ...hileras, largo: Math.min(hileras.largo, l) }; return; }
      atados = atados.map((a, i) => (i === c.atado ? { ...a, largo: Math.max(0.05, Math.min(a.largo, l)) } : a));
      // Al soltarlo, el pelo queda del largo al que se lo cortó
      const P = this.pelo.marco; for (const i of c.toma) { const r = this.pelo.raices[i], d = Math.hypot(r.x - c.nudo[0], (r.y - 1.65925) * P.ky + P.oy - c.nudo[1], r.z - c.nudo[2]) * 1.15; topes[i] = Math.min(topes[i], Math.min(LARGO_MAX, d + l)); }
    });
    // Entre raíces atadas quedan otras sin dibujar: siguen a la más cercana
    if (atados !== p.atados) for (let i = 0; i < RAICES; i++) if (!this.pelo.sueltas[i] && !this.apartada(i) && !Number.isFinite(topes[i])) { let m = Infinity, t = Infinity; const a = this.pelo.raices[i]; for (const c of colas) for (const j of c.toma) { const b = this.pelo.raices[j], d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2; if (d < m && d < 3e-4) { m = d; t = topes[j]; } } topes[i] = t; }
    this.cancelar(); const mapa = escribirMapa(topes), mapaExt = p.extensiones.lado === 'no' ? '' : escribirMapa(topesExt); return { mapa, mapaExt, ...(atados !== p.atados && { atados }), ...(hileras !== p.hileras && { hileras }) };
  }
}
