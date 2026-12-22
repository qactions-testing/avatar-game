import type { Cuerpo } from '../../cuerpo/cuerpo.ts';
import { leer, type IndicePieza } from '../../nucleo/binario.ts';
import { Horma } from './horma.ts';
import type { Receta } from './receta.ts';
import { armar, vincular } from './taller.ts';

const HORMAS = new WeakMap<Cuerpo, Horma>();
export interface Cosida { bin: ArrayBuffer; entrada: IndicePieza; /** Qué puntos van en la tela de detalle y qué orillas llevan ribete. */ marcar: (p: { cantidad: number; molde: { orilla: Float32Array } }) => { zona: Uint8Array; filo: Uint8Array } }
/** Corta y arma una prenda a partir de su receta. */
export function coser(r: Receta, c: Cuerpo): Cosida {
  let h = HORMAS.get(c); if (!h) HORMAS.set(c, (h = new Horma(c))); const t = armar(r, h), B = t.p, { bin, entrada } = vincular(t, r, h);
  return { bin, entrada, marcar: (p) => {
    const zona = leer(bin, entrada.campos, 'zona') as Uint8Array, m = leer(bin, entrada.campos, 'filo') as Uint8Array, filo = new Uint8Array(p.cantidad), O = p.molde.orilla, con: number[] = [], sin: number[] = [];
    // Cerca de cada orilla manda la más próxima
    for (let i = 0; i < p.cantidad; i++) if (O[i] < 1e-5) (m[i] ? con : sin).push(i);  const D = (i: number, l: number[]) => { let r = 9; for (const j of l) { const d = Math.hypot(B[i * 3] - B[j * 3], B[i * 3 + 1] - B[j * 3 + 1], B[i * 3 + 2] - B[j * 3 + 2]); if (d < r) r = d; } return r; };
    for (let i = 0; i < p.cantidad; i++) if (O[i] < 1e-5) filo[i] = m[i]; else if (O[i] < 0.08) filo[i] = D(i, con) <= D(i, sin) ? 1 : 0; return { zona, filo };
  } };
}
