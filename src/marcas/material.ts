import { Cuerpo } from '../cuerpo/cuerpo.ts';
import { con } from '../nucleo/base.ts';
import type { Indice, IndicePieza } from '../nucleo/binario.ts';
import { PRENDAS, type FichaPrenda } from '../prendas/vestir.ts';
import type { Encaje, Limpio, Maniqui } from './adaptar.ts';
import { esModelo, esMuneco, pareceImagen, pareceModelo, SIN_RETOQUE, validarFicha, type Ajuste, type Ficha } from './ficha.ts';
import { LOGOS } from './marcas.ts';
import type { Crudo, Material3D } from './modelo.ts';
import { Falla, type Archivos, type Retoque, type TipoModelo } from './tipos.ts';

/** Todo queda en el navegador de quien lo carga: nada de esto se manda a ningún lado. */
export interface Material { id: string; ficha: Ficha; fecha: number; /** Dibujo del logo, o de la prenda. */ imagen: Blob | null; aspecto: number; foto: string; modelo: { bin: ArrayBuffer; entrada: IndicePieza; mangas: boolean; piernas: boolean } | null; /** Como vino, para volver a ajustarlo o llevarlo a otro equipo. */ archivos: { nombre: string; datos: Uint8Array }[] }
/** Prendas cargadas que la escena no baja de internet. */
export const AJENAS = new Map<string, { bin: ArrayBuffer; entrada: IndicePieza; dibujo: CanvasImageSource | null; foto: string }>();
export const MATERIAL = new Map<string, Material>();
export const PRUEBA = 'propio:prueba';
export const TOPES = { archivo: 60e6, abierto: 250e6, dibujo: 1024 };

// ---------- Lectura ----------
const minus = (n: string) => n.toLowerCase();
/** Junta los archivos elegidos y abre los comprimidos, con límite para que un zip tramposo no tire abajo el navegador. */
export async function juntar(l: { nombre: string; datos: Uint8Array }[]): Promise<Archivos> {
  const f: Archivos = new Map(); let total = 0; const poner = (n: string, d: Uint8Array) => { total += d.length; if (total > TOPES.abierto) throw new Falla('pesado'); f.set(n, d); };
  for (const { nombre, datos } of l) {
    if (datos.length > TOPES.archivo) throw new Falla('pesado'); if (!minus(nombre).endsWith('.zip')) { poner(nombre, datos); continue; }
    const { unzipSync } = await import('three/examples/jsm/libs/fflate.module.js'); let suma = 0, x: Record<string, Uint8Array>; try { x = unzipSync(datos, { filter: (q) => { if (/(^|\/)(__MACOSX|\.)/.test(q.name) || q.name.endsWith('/')) return false; suma += q.originalSize; if (suma > TOPES.abierto) throw new Falla('pesado'); return true; } }); } catch (e) { throw e instanceof Falla ? e : new Falla('roto'); }
    for (const [n, d] of Object.entries(x)) poner(n, d);
  }
  return f;
}
const MAGIA: [string, number[]][] = [['image/png', [0x89, 0x50]], ['image/jpeg', [0xff, 0xd8]], ['image/webp', [0x52, 0x49, 0x46, 0x46]]];
const tipoDe = (d: Uint8Array) => MAGIA.find(([, m]) => m.every((b, i) => d[i] === b))?.[0];
const lienzo = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; return [c, g]; };
const aBlob = (c: HTMLCanvasElement, t = 'image/png') => new Promise<Blob>((si, no) => c.toBlob((b) => (b ? si(b) : no(new Falla('roto'))), t, 0.92));
/** Los SVG se abren como imagen: así el navegador no ejecuta nada de lo que traigan adentro ni sale a buscar nada. */
async function abrirImagen(d: Uint8Array, svg: boolean): Promise<{ img: CanvasImageSource; w: number; h: number }> {
  if (!svg) { const t = tipoDe(d); if (!t) throw new Falla('imagen'); try { const b = await createImageBitmap(new Blob([d as BlobPart], { type: t })); return { img: b, w: b.width, h: b.height }; } catch { throw new Falla('imagen'); } }
  const u = URL.createObjectURL(new Blob([d as BlobPart], { type: 'image/svg+xml' })), img = new Image(); try { img.src = u; await img.decode(); } catch { throw new Falla('imagen'); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  const v = /viewBox\s*=\s*["']\s*[-\d.e]+[\s,]+[-\d.e]+[\s,]+([\d.e]+)[\s,]+([\d.e]+)/i.exec(new TextDecoder().decode(d.subarray(0, 4e5))), w = v ? Number(v[1]) : img.naturalWidth, h = v ? Number(v[2]) : img.naturalHeight; if (!(w > 0 && h > 0)) throw new Falla('imagen'); return { img, w, h };
}
/** Borra el blanco que toca los bordes; el blanco de adentro del dibujo queda. */
export function sacarFondo(d: Uint8ClampedArray, w: number, h: number): void {
  const n = w * h, hecho = new Uint8Array(n), cola: number[] = [], claro = (i: number) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), ver = (i: number) => { if (hecho[i]) return; hecho[i] = 1; if (d[i * 4 + 3] < 8 || claro(i) > 236) cola.push(i); };
  for (let x = 0; x < w; x++) { ver(x); ver((h - 1) * w + x); } for (let y = 0; y < h; y++) { ver(y * w); ver(y * w + w - 1); }
  const fuera = new Uint8Array(n); while (cola.length) { const i = cola.pop()!, x = i % w; fuera[i] = 1; if (x) ver(i - 1); if (x < w - 1) ver(i + 1); if (i >= w) ver(i - w); if (i < n - w) ver(i + w); }
  for (let i = 0; i < n; i++) {
    if (fuera[i]) { d[i * 4 + 3] = 0; continue; } const x = i % w; if (!((x && fuera[i - 1]) || (x < w - 1 && fuera[i + 1]) || fuera[i - w] || fuera[i + w])) continue;
    // Orilla suavizada: lo que tiene de blanco pasa a transparencia
    const a = 1 - Math.max(0, claro(i) - 60) / 195; for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, (d[i * 4 + k] - 255 * (1 - a)) / Math.max(a, 0.05)); d[i * 4 + 3] *= a;
  }
}
/** Deja un logo listo: medida pareja, sin márgenes vacíos y, si se pide, sin fondo blanco. */
export async function prepararLogo(d: Uint8Array, nombre: string, sinFondo: boolean, entera: boolean): Promise<{ imagen: Blob; aspecto: number; opaco: boolean }> {
  const { img, w, h } = await abrirImagen(d, /\.svg$/i.test(nombre)), k = TOPES.dibujo / Math.max(w, h), [c, g] = lienzo(w * k, h * k); g.drawImage(img, 0, 0, c.width, c.height);
  const x = g.getImageData(0, 0, c.width, c.height), D = x.data, W = c.width, H = c.height, esquina = [0, W - 1, (H - 1) * W, H * W - 1].every((i) => D[i * 4 + 3] > 250 && Math.min(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]) > 236); if (sinFondo) { sacarFondo(D, W, H); g.putImageData(x, 0, 0); }
  let a = 0, b = 0, q = W, r = H; if (!entera) { a = W; b = H; q = r = 0; for (let i = 0; i < W * H; i++) if (D[i * 4 + 3] > 12) { const X = i % W, Y = (i - X) / W; a = Math.min(a, X); q = Math.max(q, X + 1); b = Math.min(b, Y); r = Math.max(r, Y + 1); } if (q <= a) throw new Falla('imagenVacia'); }
  const [s, S] = lienzo(q - a, r - b); S.drawImage(c, a, b, q - a, r - b, 0, 0, q - a, r - b); return { imagen: await aBlob(s), aspecto: Math.max(0.05, Math.min(20, (q - a) / (r - b))), opaco: esquina };
}
/** Dibujo de la prenda: las imágenes de sus materiales en una sola lámina. */
async function lamina(l: Limpio, M: Material3D[]): Promise<{ c: HTMLCanvasElement; fallas: number }> {
  let fallas = 0; const abrir = async (m: Material3D) => { if (!m.imagen) return null; try { return await abrirImagen(m.imagen, false); } catch { fallas++; return null; } }, uno = !l.laminas.length, T = TOPES.dibujo; const celdas = uno ? [{ material: M.findIndex((m) => m.imagen), x: 0, y: 0, w: 1, h: 1, doble: false }] : l.laminas, [c, g] = lienzo(T, T);
  for (const k of celdas) {
    const m = M[k.material] ?? M[M.length - 1], i = await abrir(m), X = k.x * T, Y = k.y * T, W = k.w * T, H = k.h * T; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); const color = `rgb(${m.color.map((v) => Math.round(v * 255)).join()})`; if (!i || !m.recorte) { g.fillStyle = color; g.fillRect(X, Y, W, H); }
    if (i) { const n = k.doble ? 2 : 1; for (let u = 0; u < n * n; u++) g.drawImage(i.img, X + ((u % n) * W) / n, Y + (Math.floor(u / n) * H) / n, W / n, H / n); if (!m.recorte && m.color.some((v) => v < 0.99)) { g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(X, Y, W, H); } } g.restore();
  }
  return { c, fallas };
}

// ---------- Registro ----------
const MOLDE: Record<Exclude<TipoModelo, 'calzado'>, string> = { arriba: 'remera', abajo: 'jean', vestidos: 'vestido', abrigo: 'tapado' };
function fichaPrenda(m: Material): FichaPrenda {
  const tipo = m.ficha.categoria as TipoModelo, calzado = tipo === 'calzado', base = PRENDAS.get(calzado ? 'zapatillas' : tipo === 'abajo' && !m.modelo!.piernas ? 'pollera' : MOLDE[tipo as 'arriba'])!, c = base.corte && { ...base.corte }; if (c) { delete c.cinto; if (tipo !== 'abajo') { if (m.modelo!.mangas) c.dobla = 'mangas'; else { delete c.dobla; delete c.holgura; } } }
  return { id: m.id, nombre: m.ficha.nombre, tipo, etiquetas: [m.ficha.marca, m.ficha.origen].filter(Boolean), capa: calzado ? 'calzado' : 'exterior', colores: ['#ffffff', '#f2c4cf', '#b9d3ea', '#c9c3bb'], color2: '#ffffff', tela: { ...base.tela, asentar: calzado ? undefined : 4 }, relieve: base.relieve, difuso: base.difuso, textura: 0, satinado: 0.1, material: 'algodon', corte: c, marca: m.ficha.marca, anio: m.ficha.anio ?? undefined, propia: true };
}
const oyentes = new Set<() => void>(); let version = 0;
/** Para que los paneles se enteren de lo que se agrega o se borra. */
export const escuchar = (f: () => void): (() => void) => { oyentes.add(f); return () => oyentes.delete(f); };
export const versionMaterial = (): number => version;
const avisarCambio = () => { version++; for (const f of oyentes) f(); };
export async function registrar(m: Material): Promise<void> {
  const dibujo = m.imagen ? await createImageBitmap(m.imagen) : null; MATERIAL.set(m.id, m);
  if (m.modelo) { AJENAS.set(m.id, { bin: m.modelo.bin, entrada: m.modelo.entrada, dibujo, foto: m.foto }); PRENDAS.set(m.id, fichaPrenda(m)); }
  else if (dibujo) LOGOS.set(m.id, { id: m.id, nombre: m.ficha.nombre, marca: m.ficha.marca, aspecto: m.aspecto, continuo: m.ficha.categoria === 'textura', pintar: (g, w, h) => g.drawImage(dibujo, 0, 0, w, h) });
  avisarCambio();
}
export function olvidar(id: string): void { MATERIAL.delete(id); AJENAS.delete(id); LOGOS.delete(id); if (id.includes(':')) PRENDAS.delete(id); avisarCambio(); }
export const guardarMaterial = async (m: Material): Promise<void> => { await con('material', 'readwrite', (s) => { s.put(m); }); void navigator.storage?.persist?.().catch(() => false); };
export const borrarMaterial = async (id: string): Promise<void> => { await con('material', 'readwrite', (s) => { s.delete(id); }); olvidar(id); };
export const nuevoPropio = (): string => `propio:${crypto.randomUUID()}`;

// ---------- Modelos ----------
let maniqui: Promise<Maniqui> | null = null;
/** Cuerpo de referencia, aparte del que se está editando. */
const traerManiqui = () => (maniqui ??= (async () => { const { Maniqui: M } = await import('./adaptar.ts'), ind = (await (await fetch('/f3/indice.json')).json()) as Indice, c = new Cuerpo(await (await fetch(`/f3/${ind.cuerpo.archivo}`)).arrayBuffer(), ind.cuerpo); return new M(c); })().catch((e: unknown) => { maniqui = null; throw e; }));
/** Modelo abierto, con los pasos lentos ya hechos: mover una barra solo repite el último. */
export class Taller {
  private limpio: Limpio | null = null; private encaje: Encaje | null = null; private clave = ''; private dibujo: Blob | null = null; fallas = 0; triangulos = 0; traia = 0;
  constructor(readonly crudo: Crudo) {}
  static async abrir(f: Archivos): Promise<Taller> { const { leerModelo } = await import('./modelo.ts'); return new Taller(leerModelo(f)); }
  get apagadas(): number[] { const l = this.crudo.partes.flatMap((p, i) => (esMuneco(p.nombre) ? [i] : [])); return l.length < this.crudo.partes.length ? l : []; }
  async probar(tipo: TipoModelo, a: Ajuste): Promise<Pick<Material, 'imagen' | 'aspecto' | 'modelo'>> {
    const [{ limpiar, encajar, adaptar }, { cargarSimplificador }, man] = await Promise.all([import('./adaptar.ts'), import('./simplificar.ts'), traerManiqui()]), r: Retoque = a.retoque, partes = this.crudo.partes.map((_, i) => i).filter((i) => !a.apagadas.includes(i)), cual = `${tipo}|${partes}`, clave = `${cual}|${r.vuelta}|${r.parado}`; if (!partes.length) throw new Falla('vacio');
    if (!this.clave.startsWith(`${cual}|`) || !this.limpio) { this.limpio = limpiar(this.crudo, partes, tipo, await cargarSimplificador()); const { c, fallas } = await lamina(this.limpio, this.crudo.materiales); this.fallas = fallas; this.dibujo = await aBlob(c, 'image/webp'); }
    if (this.clave !== clave || !this.encaje) this.encaje = encajar(this.limpio, man, tipo, r); this.clave = clave;
    const x = adaptar(this.limpio, this.encaje, man, tipo, r); this.triangulos = x.triangulos; this.traia = this.limpio.traia; return { imagen: this.dibujo, aspecto: 1, modelo: { bin: x.bin, entrada: x.entrada, mangas: x.mangas, piernas: x.piernas } };
  }
}
export const SIN_AJUSTE: Ajuste = { apagadas: [], retoque: SIN_RETOQUE };
/** De archivos y ficha a material listo, sin preguntar nada: carpeta /marcas y paquetes exportados. */
export async function preparar(id: string, crudos: Material['archivos'], ficha0: unknown, carpeta = ''): Promise<Material> {
  const f = await juntar(crudos), nombres = [...f.keys()], modelo = nombres.find((n) => pareceModelo(n)), imagen = nombres.find((n) => pareceImagen(n)), principal = modelo ?? imagen; if (!principal) throw new Falla('sinModelo');
  const ficha = validarFicha(ficha0, principal, carpeta), b = { id, fecha: Date.now(), foto: '', archivos: [...f].filter(([n]) => !/(^|\/)ficha\.json$/.test(n)).map(([nombre, datos]) => ({ nombre, datos })) };
  if (esModelo(ficha.categoria)) { const t = await Taller.abrir(f), ajuste = ficha.ajuste ?? { ...SIN_AJUSTE, apagadas: t.apagadas }; return { ...b, ficha: { ...ficha, ajuste }, ...(await t.probar(ficha.categoria, ajuste)) }; }
  const l = await prepararLogo(f.get(principal)!, principal, ficha.sinFondo === true, ficha.categoria === 'textura'); return { ...b, ficha, imagen: l.imagen, aspecto: l.aspecto, modelo: null };
}
/** Paquete para llevar a otro equipo: los archivos como vinieron más su ficha. */
export async function empaquetar(l: Material[]): Promise<Blob> {
  const { zipSync, strToU8 } = await import('three/examples/jsm/libs/fflate.module.js'), x: Record<string, Uint8Array> = {}; l.forEach((m, i) => { const d = `${i + 1}-${m.ficha.nombre.normalize('NFD').replace(/[^\w -]/g, '').trim() || 'pieza'}/`; x[`${d}ficha.json`] = strToU8(JSON.stringify(m.ficha, null, 2)); for (const a of m.archivos) x[d + a.nombre] = a.datos; });
  return new Blob([zipSync(x, { level: 6 }) as BlobPart], { type: 'application/zip' });
}
/** Si lo que se abrió es un paquete exportado, sus piezas por separado. */
export function desempaquetar(f: Archivos): { ficha: unknown; archivos: Material['archivos'] }[] {
  return [...f.keys()].filter((n) => /(^|\/)ficha\.json$/.test(n)).flatMap((n) => { const d = n.slice(0, -'ficha.json'.length); try { return [{ ficha: JSON.parse(new TextDecoder().decode(f.get(n)!)) as unknown, archivos: [...f].filter(([k]) => k.startsWith(d) && k !== n).map(([k, datos]) => ({ nombre: k.slice(d.length), datos })) }]; } catch { return []; } });
}

// ---------- Arranque ----------
/** Una pieza de la carpeta /marcas, incluida solo en la versión privada. */
export interface DeCarpeta { huella: string; marca: string; ficha: unknown; archivos: { nombre: string; url: string }[] }
/** Registra lo guardado antes de abrir el personaje. En la versión privada, además, incorpora lo nuevo de /marcas. */
export async function cargarMaterial(carpeta: DeCarpeta[], contar: (n: number, total: number) => void): Promise<string[]> {
  const l = ((await con('material', 'readonly', (s) => s.getAll())) ?? []) as Material[], fallas: string[] = [], vigentes = new Set(carpeta.map((c) => `priv:${c.huella}`));
  for (const m of l) { if (carpeta.length && m.id.startsWith('priv:') && !vigentes.has(m.id)) { await con('material', 'readwrite', (s) => { s.delete(m.id); }); continue; } try { await registrar(m); } catch (e) { console.warn(e); fallas.push(m.ficha?.nombre ?? m.id); } }
  const nuevos = carpeta.filter((c) => !MATERIAL.has(`priv:${c.huella}`)); let i = 0;
  for (const c of nuevos) { contar(++i, nuevos.length); try { const a = await Promise.all(c.archivos.map(async (q) => ({ nombre: q.nombre, datos: new Uint8Array(await (await fetch(q.url)).arrayBuffer()) }))), m = await preparar(`priv:${c.huella}`, a, c.ficha, c.marca); await registrar(m); await guardarMaterial(m); } catch (e) { console.warn(c.archivos[0]?.nombre, e); fallas.push(c.archivos[0]?.nombre ?? c.marca); } }
  return fallas;
}
