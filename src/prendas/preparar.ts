import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { IndicePieza } from '../nucleo/binario.ts';
import { Encimado } from './encimado.ts';
import { Molde } from './molde.ts';
import { Prenda } from './prenda.ts';
import type { Receta } from './taller/receta.ts';
import type { RecetaZapato } from './taller/zapatero.ts';

export interface Pedido { hechura?: Receta; zapato?: RecetaZapato; bin?: ArrayBuffer; entrada?: IndicePieza; /** Tiene calce: lleva calculado el orden entre sus partes. */ corte: boolean }
export interface Lista { prenda: Prenda; marca: { zona: Uint8Array; filo: Uint8Array } | null; /** Partes de un calzado. */ zona: Uint8Array | null }
/** Todo lo que se sabe de una prenda antes de ponerla: depende de su receta y del cuerpo base, no del personaje. */
export async function preparar(q: Pedido, c: Cuerpo): Promise<Lista> {
  const zapato = q.zapato && (await import('./taller/zapatero.ts')).calzar(q.zapato, c), cosida = q.hechura && (await import('./taller/coser.ts')).coser(q.hechura, c), prenda = new Prenda(cosida?.bin ?? zapato?.bin ?? q.bin!, cosida?.entrada ?? zapato?.entrada ?? q.entrada!, c);
  if (q.corte) prenda.ordenarPartes(c); return { prenda, marca: cosida?.marcar(prenda) ?? null, zona: zapato?.zona ?? null };
}
/** Al pasar de un hilo a otro se copian los datos pero no el comportamiento: acá se le devuelve. */
export function revivir(l: Lista): Lista {
  const p = l.prenda as unknown as { molde: object; orden: object | null }; Object.setPrototypeOf(p, Prenda.prototype); Object.setPrototypeOf(p.molde, Molde.prototype); if (p.orden) Object.setPrototypeOf(p.orden, Encimado.prototype); return l;
}
