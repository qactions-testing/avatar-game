/** Hilo aparte: corta y arma prendas sin frenar la pantalla. */
import { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { IndiceCuerpo } from '../nucleo/binario.ts';
import { preparar, type Pedido } from './preparar.ts';

export type Encargo = { cuerpo: ArrayBuffer; indice: IndiceCuerpo } | { n: number; pedido: Pedido };
let cuerpo: Cuerpo;
const yo = self as unknown as { onmessage: (e: MessageEvent<Encargo>) => void; postMessage: (m: unknown) => void };
yo.onmessage = async ({ data: d }) => {
  if ('cuerpo' in d) { cuerpo = new Cuerpo(d.cuerpo, d.indice); return; }
  try { yo.postMessage({ n: d.n, lista: await preparar(d.pedido, cuerpo) }); } catch (e) { yo.postMessage({ n: d.n, error: String(e) }); }
};
