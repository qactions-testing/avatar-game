import * as THREE from 'three';
import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { HuesoIndice } from '../nucleo/binario.ts';
import { enBrazo, Esqueleto, type Postura } from '../pose/esqueleto.ts';
import { aplicar, bajoDe, CuerpoPosado, deCuerpo, dePelo, despegar, dePieza, dePrenda, heredar, type Atadura } from '../pose/piel.ts';
import { POSES, QUIETA } from '../pose/poses.ts';
import type { Prenda } from '../prendas/prenda.ts';

export interface Ropa { malla: THREE.Mesh; prenda: Prenda; corrida: boolean; falda: boolean; /** Va entera con la cabeza. */ cabeza: boolean; /** Va con la espalda aunque se muevan los brazos. */ espalda: boolean; calzado: boolean; /** Comparte huesos con lo que la tapa. */ capas: boolean; /** No deja ver lo que tiene debajo. */ opaca: boolean }
export interface Vestuario { piel: THREE.Mesh; ropa: Ropa[]; pelo: { malla: THREE.Mesh; pos: Float32Array; n: number } | null; joyas: { malla: THREE.Mesh; partes: { pos: Float32Array; /** Cómo acompaña al cuerpo, o el hueso con el que va. */ modo: string }[] } | null; unas: { malla: THREE.Mesh; por: number }; alto: Float32Array; suelo: number }
const DURA = 420, CICLO = 3800;
/** Lleva todo lo que se ve de la postura base a la pose elegida, con los huesos en la placa de video. */
export class Posador {
  private datos: Float32Array<ArrayBuffer>; private esq: Esqueleto; private m: Float32Array; readonly u: { huesos: { value: THREE.DataTexture }; posa: { value: number } };
  private desde: Postura; private hasta: Postura; private actual: Postura; private t = 1; private pose = QUIETA; private hecho = ''; private atados = new Map<THREE.Mesh, Atadura>(); private piel: Atadura | null = null; private reloj = 0;
  /** Se ve algo distinto de la postura base. */ activa = false; aire = true; /** Alto y ancho que ocupa la pose. */ caja = { tope: 0, ancho: 0 }; /** Milisegundos del último acomodo. */ tardo = 0;
  constructor(private c: Cuerpo, huesos: HuesoIndice[]) {
    this.esq = new Esqueleto(huesos); this.m = new Float32Array(huesos.length * 12); this.datos = new Float32Array(huesos.length * 12); const t = new THREE.DataTexture(this.datos, 3, huesos.length, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.u = { huesos: { value: t }, posa: { value: 0 } }; this.desde = this.hasta = this.actual = this.esq.quieta();
  }
  /** `pose` vacía vuelve a la postura base. `version` cambia cuando cambió algo de lo que se ve. */
  acomodar(pose: string, version: number, v: () => Vestuario): void {
    const id = pose && POSES.has(pose) ? pose : '', clave = `${id}|${id ? version : ''}`; if (clave === this.hecho) return; const t0 = performance.now(), antes = this.hecho.split('|'), otra = antes[0] !== id; this.hecho = clave; if (!id && !this.activa) return;
    this.desde = this.actual; if (otra) this.t = 0; this.activa = true; this.pose = id;
    if (!id) { this.hasta = this.esq.quieta(); return; }
    const w = v(), c = this.c; this.esq.medir(c); if (antes[1] !== String(version)) this.atar(w); this.hasta = this.esq.resolver(POSES.get(id)!, w.alto); this.esq.matrices(this.hasta, this.m); this.piso(w); this.ajustar(w); this.tardo = performance.now() - t0;
  }
  private poner(o: THREE.Mesh, a: Atadura, n: number, mapa?: ArrayLike<number>): void {
    this.atados.set(o, a); const g = o.geometry, N = g.getAttribute('position').count, A = (k: string) => { let x = g.getAttribute(k) as THREE.BufferAttribute | undefined; if (!x || x.count !== N) { x = new THREE.BufferAttribute(new Uint8Array(N * 4), 4, k === 'huesoPeso'); g.setAttribute(k, x); } x.needsUpdate = true; return x.array; }, I = A('hueso'), W = A('huesoPeso');
    if (!mapa) { I.set(a.i.subarray(0, n * 4)); W.set(a.w.subarray(0, n * 4)); return; } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { I[i * 4 + k] = a.i[mapa[i] * 4 + k]; W[i * 4 + k] = a.w[mapa[i] * 4 + k]; }
  }
  private correr(o: THREE.Mesh, d: Float32Array, n: number, mapa?: ArrayLike<number>): void {
    const g = o.geometry, N = g.getAttribute('position').count; let x = g.getAttribute('ajuste') as THREE.BufferAttribute | undefined; if (!x || x.count !== N) { x = new THREE.BufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('ajuste', x); } const a = x.array; if (!mapa) a.set(d.subarray(0, n * 3)); else for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = d[mapa[i] * 3 + k]; x.needsUpdate = true;
  }
  private enteros = new Map<THREE.BufferGeometry, THREE.TypedArray>();
  /** Mientras posa, la tela tapada del todo no se dibuja: no puede asomar por un doblez. */
  private esconder(r: Ropa, o: { e: Ropa; m: Int32Array }[]): void {
    const p = r.prenda, no = new Uint8Array(p.cantidad); for (const { e, m } of o) if (e.opaca) m.forEach((v, i) => { if (v >= 0 && e.prenda.anillo[v] >= 3) no[i] = 1; });
    const g = r.malla.geometry, x = g.index!, T = x.array.slice(); this.enteros.set(g, T); for (let t = 0; t < T.length; t += 3) if (no[p.mapa[T[t]]] && no[p.mapa[T[t + 1]]] && no[p.mapa[T[t + 2]]]) x.array[t] = x.array[t + 1] = x.array[t + 2]; x.needsUpdate = true;
  }
  private mostrar(): void { for (const [g, T] of this.enteros) { g.index!.array.set(T); g.index!.needsUpdate = true; } this.enteros.clear(); }
  private atar(w: Vestuario): void {
    const c = this.c, e = this.esq, solo = (n: number, h: string) => { const a = { i: new Uint8Array(n * 4), w: new Uint8Array(n * 4) }; for (let i = 0; i < n; i++) { a.i[i * 4] = e.id.get(h)!; a.w[i * 4] = 255; } return a; };
    this.piel ??= deCuerpo(c); if (!this.atados.has(w.piel)) this.poner(w.piel, this.piel, c.mapa.length);
    // De afuera hacia adentro: cada prenda toma los huesos de la que la tapa
    this.mostrar(); this.tapan.clear(); const L = w.ropa.filter((r) => r.capas); for (const r of [...w.ropa].reverse()) { const p = r.prenda, a = r.cabeza ? solo(p.cantidad, 'cabeza') : dePrenda(p, c, e, r.corrida, r.falda); if (r.espalda) { const T = e.id.get('torax')!; for (let i = 0; i < a.i.length; i++) if (/^(clav|brazo|ante|mano|dedo)/.test(this.nombre(a.i[i]))) a.i[i] = T; } const o = r.capas ? L.slice(L.indexOf(r) + 1).map((e) => ({ e, m: bajoDe(p, e.prenda, c) })) : []; if (o.length) { this.esconder(r, o); const y = e.j[e.id.get('columna2')!][1] + 0.08; for (const { m } of o) m.forEach((v, i) => { if (v >= 0 && (p.vista[i * 3 + 1] > y || (p.cerca[i] >= 0 && enBrazo(c, p.cerca[i])))) m[i] = -1; }); this.tapan.set(r, o); for (const { e, m } of [...o].reverse()) heredar(a, this.atados.get(e.malla)!, m); } this.poner(r.malla, a, p.mapa.length, p.mapa); }
    if (w.pelo) this.poner(w.pelo.malla, dePelo(w.pelo.pos, w.pelo.n, e), w.pelo.n);
    if (w.joyas) { const n = w.joyas.partes.reduce((s, x) => s + x.pos.length / 3, 0), a: Atadura = { i: new Uint8Array(n * 4), w: new Uint8Array(n * 4) }; let v = 0; for (const x of w.joyas.partes) { dePieza(x.pos, x.pos.length / 3, c, a, v, x.modo, e); v += x.pos.length / 3; } this.poner(w.joyas.malla, a, n); }
    const P = w.unas.malla.geometry.getAttribute('position'), a = solo(P.count, 'raiz'); for (let i = 0; i < P.count; i++) { const u = Math.floor(i / w.unas.por), l = u % 10 < 5 === true ? 'l' : 'r'; a.i[i * 4] = e.id.get(u < 10 ? `dedo${(u % 5) + 1}3.${l}` : `puntera.${l}`)!; } this.poner(w.unas.malla, a, P.count);
  }
  private nombres: string[] = [];
  private nombre(i: number): string { if (!this.nombres.length) for (const [k, v] of this.esq.id) this.nombres[v] = k; return this.nombres[i]; }
  /** Lo más bajo del calzado, o del pie, queda justo en el piso. */
  private piso(w: Vestuario): void {
    const s = [0, 0, 0]; let y = 9; for (const r of w.ropa) if (r.calzado) { const a = this.atados.get(r.malla)!; for (let i = 0; i < r.prenda.cantidad; i++) { aplicar(this.m, a.i, a.w, i, r.prenda.vista, i, s, 1); y = Math.min(y, s[1]); } }
    if (y > 8) { const P = w.piel.geometry.getAttribute('position').array, a = this.piel!; for (let i = 0; i < a.i.length / 4; i++) if (P[i * 3 + 1] < 0.25) { aplicar(this.m, a.i, a.w, i, P, i, s, 1); y = Math.min(y, s[1]); } }
    this.hasta.cadera[1] += w.suelo - y; this.esq.matrices(this.hasta, this.m);
  }
  private tapan = new Map<Ropa, { e: Ropa; m: Int32Array }[]>(); private posado?: CuerpoPosado; anchoDe(giro: number): number { return this.posado?.anchoDe(giro) ?? 0.95; }
  private ajustar(w: Vestuario): void {
    const q = (this.posado ??= new CuerpoPosado(this.c, this.m)); q.armar(); this.caja = { tope: q.tope, ancho: q.ancho * 2 };
    const D = new Map<THREE.Mesh, Float32Array>(); for (const r of [...w.ropa].reverse()) { const p = r.prenda; if (r.cabeza || r.espalda) continue; const d = despegar(p.vista, p.cantidad, this.atados.get(r.malla)!, this.m, this.c, q, { cerca: p.cerca, prenda: p, minimo: 0.003 }); for (const { e, m } of [...(this.tapan.get(r) ?? [])].reverse()) { const f = D.get(e.malla)!; m.forEach((v, i) => { if (v >= 0) for (let k = 0; k < 3; k++) d[i * 3 + k] = f[v * 3 + k]; }); } D.set(r.malla, d); this.correr(r.malla, d, p.mapa.length, p.mapa); }
    if (w.pelo) this.correr(w.pelo.malla, despegar(w.pelo.pos, w.pelo.n, this.atados.get(w.pelo.malla)!, this.m, this.c, q, { minimo: 0.004, alto: w.alto, saltar: this.esq.id.get('cabeza')!, vueltas: 1 }), w.pelo.n);
  }
  /** Avanza la transición y la respiración. Devuelve si hace falta seguir dibujando: 2 en movimiento, 1 solo respira. */
  avanzar(dt: number): 0 | 1 | 2 {
    if (!this.activa) return 0; this.t = Math.min(1, this.t + dt / DURA); const k = this.t * this.t * (3 - 2 * this.t); this.actual = Esqueleto.mezcla(this.desde, this.hasta, k); const vuelve = !this.pose; if (vuelve && this.t === 1) { this.activa = false; this.mostrar(); this.hecho = ''; this.u.posa.value = 0; return 0; }
    this.reloj += dt; const respira = this.aire && !vuelve; this.esq.matrices(this.actual, this.datos, respira ? Math.sin((this.reloj / CICLO) * Math.PI * 2) * k : 0); this.u.huesos.value.needsUpdate = true; this.u.posa.value = Math.max(0.001, vuelve ? 1 - k : k); return this.t < 1 ? 2 : respira ? 1 : 0;
  }
  /** Salta la transición, para fotos y pruebas. */
  ya(): void { this.t = 1; this.avanzar(0); }
  /** Dónde quedó una articulación. */
  /** Los dos pies (x, z) sin pose. */
  enBase(c: Cuerpo): number[] { this.esq.medir(c); return ['l', 'r'].flatMap((l) => { const j = this.esq.j[this.esq.id.get(`pie.${l}`)!]; return [j[0], j[2] + 0.04]; }); }
  donde(h: string): number[] { const i = this.esq.id.get(h)!, s: number[] = [0, 0, 0], j = this.esq.j[i], M = this.datos; for (let k = 0; k < 3; k++) s[k] = M[i * 12 + k * 4] * j[0] + M[i * 12 + k * 4 + 1] * j[1] + M[i * 12 + k * 4 + 2] * j[2] + M[i * 12 + k * 4 + 3]; return s; }
  liberar(): void { this.u.huesos.value.dispose(); }
}
