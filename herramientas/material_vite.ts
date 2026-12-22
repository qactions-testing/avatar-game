import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';

const UTIL = /\.(svg|png|jpe?g|webp|glb|gltf|obj|mtl|bin|zip)$/i, SUELTO = /\.(svg|png|jpe?g|webp|glb|obj|zip)$/i, ID = 'virtual:marcas';
interface Pieza { huella: string; marca: string; ficha: unknown; archivos: { nombre: string; datos: Buffer; url: string }[] }
/** Recorre /marcas/<marca>/. Cada subcarpeta es una pieza; cada archivo suelto, otra, con su ficha en un .json del mismo nombre. */
export function leerMarcas(raiz: string): Pieza[] {
  if (!existsSync(raiz)) return []; const r: Pieza[] = [], json = (f: string): unknown => { if (!existsSync(f)) return null; try { return JSON.parse(readFileSync(f, 'utf8')); } catch { throw new Error(`La ficha ${f} no es un JSON válido.`); } }, ver = (d: string) => readdirSync(d).filter((n) => !n.startsWith('.')).sort();
  const sumar = (marca: string, archivos: { nombre: string; ruta: string }[], ficha: unknown) => { const a = archivos.map(({ nombre, ruta }) => { const datos = readFileSync(ruta), h = createHash('sha256').update(datos).digest('hex').slice(0, 24); return { nombre, datos, url: `/propio/${h}${extname(nombre).toLowerCase()}` }; }); r.push({ huella: createHash('sha256').update(JSON.stringify([marca, ficha, a.map((x) => [x.nombre, x.url])])).digest('hex').slice(0, 32), marca, ficha, archivos: a }); };
  for (const marca of ver(raiz)) { const M = join(raiz, marca); if (!statSync(M).isDirectory()) continue;
    for (const n of ver(M)) { const p = join(M, n); if (statSync(p).isDirectory()) { const l = ver(p).filter((x) => UTIL.test(x)); if (l.length) sumar(marca, l.map((x) => ({ nombre: x, ruta: join(p, x) })), json(join(p, 'ficha.json'))); } else if (SUELTO.test(n)) sumar(marca, [{ nombre: basename(n), ruta: p }], json(join(M, `${n.slice(0, -extname(n).length)}.json`))); } }
  return r;
}
/** Único lugar por donde /marcas entra al juego, y solo en modo «privado». En la versión pública la lista va vacía. */
export function material(modo: string): Plugin {
  const privado = modo === 'privado'; if (privado && (process.env.VERCEL || process.env.CI)) throw new Error('La versión privada lleva material de marcas: no se arma en un servidor.');
  const raiz = resolve(process.env.MARCAS_DIR || 'marcas'); let piezas: Pieza[] = [], construye = false;
  return { name: 'material', configResolved(c) { construye = c.command === 'build'; }, buildStart() { piezas = privado ? leerMarcas(raiz) : []; if (privado) console.log(`Piezas de /marcas incluidas: ${piezas.length}`); },
    resolveId: (id) => (id === ID ? `\0${ID}` : null), load(id) { if (id !== `\0${ID}`) return null; if (construye) for (const p of piezas) for (const a of p.archivos) this.emitFile({ type: 'asset', fileName: a.url.slice(1), source: a.datos }); return `export default ${JSON.stringify(piezas.map((p) => ({ ...p, archivos: p.archivos.map(({ nombre, url }) => ({ nombre, url })) })))}`; },
    configureServer(s) { s.middlewares.use((q, r, sigue) => { const a = piezas.flatMap((p) => p.archivos).find((x) => x.url === q.url); if (!a) { sigue(); return; } r.end(a.datos); }); } };
}
