/* Pasa una pieza del catálogo con demasiados polígonos por el mismo proceso que los modelos propios: suelda, reduce y vuelve a vincularla al cuerpo base.
   node --experimental-transform-types --no-warnings herramientas/reducir.ts <public/f3> <id>:<tipo>[:<alto del ruedo>][,…]   Va después de piezas.py.
   Con alto (metros desde el piso), empareja el ruedo a esa altura y conserva el dibujo. */
import { readFileSync, writeFileSync } from 'node:fs';
import { cuerpo, prenda } from '../pruebas/comun.ts';
import { adaptar, limpiar, Maniqui } from '../src/marcas/adaptar.ts';
import { cargarSimplificador } from '../src/marcas/simplificar.ts';
import type { TipoModelo } from '../src/marcas/tipos.ts';
const [, , D, lista] = process.argv, c = cuerpo(), man = new Maniqui(c), S = await cargarSimplificador(), I = JSON.parse(readFileSync(`${D}/indice.json`, 'utf8'));
for (const x of lista.split(',')) {
  const [id, tipo, ruedo] = x.split(':') as [string, TipoModelo, string | undefined], y0 = Number(ruedo ?? -9); if (I.piezas[id].campos.pano) { console.log(id, 'ya estaba reducida'); continue; } const p = prenda(id, c), pos = new Float32Array(p.mapa.length * 3); p.mapa.forEach((v, i) => { for (let k = 0; k < 3; k++) pos[i * 3 + k] = k === 1 ? Math.max(y0, p.neutra[v * 3 + 1]) : p.neutra[v * 3 + k]; });
  const l = limpiar({ pos, uv: ruedo ? p.uv.slice() : null, tri: Uint32Array.from(p.tri), partes: [{ nombre: id, cuantos: p.tri.length / 3, desde: 0, material: 0 }], materiales: [{ nombre: id, color: [1, 1, 1], imagen: ruedo ? new Uint8Array(1) : null, recorte: false }], avisos: [] }, [0], tipo, S);
  const mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < l.pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], l.pos[i]); mx[i % 3] = Math.max(mx[i % 3], l.pos[i]); }
  const a = adaptar(l, { vuelta: 0, parado: 0, s: 1, ax: 1, az: 1, x: (mn[0] + mx[0]) / 2, y: mx[1], z: (mn[2] + mx[2]) / 2, giro: 0, brazos: 47, piernas: 0, costo: 0 }, man, tipo, { vuelta: 0, parado: 0, escala: 1, ancho: 1, fondo: 1, subir: 0, adelante: 0, brazos: 47, cenir: 0 });
  writeFileSync(`${D}/${id}.bin`, new Uint8Array(a.bin)); I.piezas[id] = { ...a.entrada, archivo: `${id}.bin` }; console.log(id, l.traia, '→', a.triangulos, 'triángulos');
}
writeFileSync(`${D}/indice.json`, JSON.stringify(I));
