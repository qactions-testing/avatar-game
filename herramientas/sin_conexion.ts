import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** Todo lo que se publica, con su huella y su peso: así el juego sabe qué guardar y qué cambió. */
export function listar(raiz: string): Record<string, [string, number]> {
  const r: Record<string, [string, number]> = {}, ver = (d: string, base: string) => { for (const n of readdirSync(d).sort()) { const p = join(d, n), u = `${base}/${n}`; if (statSync(p).isDirectory()) ver(p, u); else if (u !== '/sw.js') { const b = readFileSync(p); r[u === '/index.html' ? '/' : u] = [createHash('sha256').update(b).digest('hex').slice(0, 12), b.length]; } } };
  ver(raiz, ''); return r;
}
/** Agrega `sw.js` a la versión pública. La privada no lo lleva: el material de /marcas no se guarda en otro lado. */
export function sinConexion(modo: string): Plugin {
  let sale = ''; return { name: 'sin-conexion', apply: 'build', configResolved(c) { sale = resolve(c.root, c.build.outDir); }, closeBundle() { if (modo === 'privado') return; writeFileSync(join(sale, 'sw.js'), readFileSync(resolve('herramientas/sw.js'), 'utf8').replace('/*LISTA*/{}', () => JSON.stringify(listar(sale)))); } };
}
