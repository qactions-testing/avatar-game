import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import type { IndiceCuerpo } from '../nucleo/binario.ts';
import { preparar, revivir, type Lista, type Pedido } from './preparar.ts';

interface Tarea { id: string; pedido: () => Promise<Pedido>; urgente: boolean; bien: (l: Lista) => void; mal: (e: unknown) => void; promesa: Promise<Lista> }
const GUARDADAS = 6;
/** Reparte las prendas por preparar: de a una, primero lo que se pidió y después lo que se adelanta. Sin hilo aparte, las hace acá. */
export class Costura {
  private obrero: Worker | null = null; private n = 0; private fila: Tarea[] = []; private curso: Tarea | null = null; private listas = new Map<string, Promise<Lista>>(); private aviso: ((m: { n: number; lista?: Lista; error?: string }) => void) | null = null;
  constructor(private c: Cuerpo, datos: ArrayBuffer, indice: IndiceCuerpo) {
    try {
      const o = new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module' }); o.onmessage = (e) => this.aviso?.(e.data); o.onerror = () => { this.obrero = null; o.terminate(); this.aviso?.({ n: this.n, error: 'hilo' }); }; o.postMessage({ cuerpo: datos, indice }); this.obrero = o;
    } catch { this.obrero = null; }
  }
  pedir(id: string, pedido: () => Promise<Pedido>): Promise<Lista> {
    const ya = this.listas.get(id); if (ya) { this.listas.delete(id); return ya; } const t = this.fila.find((x) => x.id === id) ?? (this.curso?.id === id ? this.curso : undefined); if (t) { t.urgente = true; return t.promesa; }
    return this.sumar(id, pedido, true);
  }
  /** Se va a usar pronto: se prepara si no hay nada más urgente. Solo queda en espera la última. */
  adelantar(id: string, pedido: () => Promise<Pedido>): void {
    if (!this.obrero || this.listas.has(id) || this.curso?.id === id || this.fila.some((x) => x.id === id)) return; this.fila = this.fila.filter((x) => x.urgente); this.sumar(id, pedido, false).catch(() => {});
  }
  /** La ficha cambió: lo preparado ya no sirve. */
  olvidar(id: string): void { this.listas.delete(id); this.fila = this.fila.filter((x) => x.id !== id || x.urgente); }
  private sumar(id: string, pedido: () => Promise<Pedido>, urgente: boolean): Promise<Lista> {
    const t = { id, pedido, urgente } as Tarea; t.promesa = new Promise<Lista>((bien, mal) => { t.bien = bien; t.mal = mal; }); this.fila.push(t); void this.seguir(); return t.promesa;
  }
  private async seguir(): Promise<void> {
    if (this.curso) return; const i = Math.max(0, this.fila.findIndex((x) => x.urgente)), [t] = this.fila.splice(i, 1); if (!t) return; this.curso = t;
    try { const l = await this.hacer(await t.pedido()); if (!t.urgente) { this.listas.set(t.id, Promise.resolve(l)); if (this.listas.size > GUARDADAS) this.listas.delete(this.listas.keys().next().value!); } t.bien(l); } catch (e) { t.mal(e); }
    this.curso = null; void this.seguir();
  }
  private async hacer(p: Pedido): Promise<Lista> {
    const o = this.obrero; if (o) { const n = ++this.n, m = await new Promise<{ n: number; lista?: Lista; error?: string }>((r) => { this.aviso = (x) => { if (x.n === n) r(x); }; o.postMessage({ n, pedido: p }); }); if (m.lista) return revivir(m.lista); }
    return preparar(p, this.c);
  }
  liberar(): void { this.obrero?.terminate(); this.obrero = null; this.fila = []; }
}
