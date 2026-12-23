import type { Escena } from '../escena/escena.ts';
import { LOOKS } from '../maquillaje/maquillaje.ts';
import { INICIAL, type Personaje } from './estado.ts';
import { EN_SU_LUGAR } from '../prendas/prenda.ts';

const SEGUNDOS = 3, coma = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
/**
 * Mide en el equipo donde se abre, con 5 prendas, 5 tatuajes y maquillaje.
 * Da el ritmo habitual (mediana) y aparte la traba más larga: un promedio de las dos cosas no dice cuál es el problema.
 */
export async function medir(e: Escena, avisar: (t: string) => void): Promise<void> {
  let tapada = document.hidden; const mirar = () => { tapada ||= document.hidden; }; document.addEventListener('visibilitychange', mirar);
  const espera = (f: () => boolean) => new Promise<number>((ya) => { const t0 = performance.now(), v = () => { if (f() || performance.now() - t0 > 30000) ya(performance.now() - t0); else requestAnimationFrame(v); }; v(); });
  /** Espera a que la placa termine lo que tiene en cola, para no cargárselo a lo que sigue. */
  const vaciar = async () => { await espera(() => e.quieta()); const t = performance.now(); e.vaciarPlaca(); return performance.now() - t; };
  avisar('Preparando los dibujos…'); const inicio = e.tiempos.programas, programas = await e.preparar();
  const base: Personaje = { ...INICIAL, puestas: ['corpino', 'faja', 'zapatillas', 'jean', 'remera'].map((id) => ({ id, ...EN_SU_LUGAR, color: '#c2255c' })), tatuajes: Array.from({ length: 5 }, (_, i) => ({ id: 'flor', ancla: e.anclaInicial(), tam: 0.12, giro: i / 9, color: '#1d2430', opacidad: 0.3 })), maquillaje: LOOKS[1].capas };
  await e.aplicar(base); const cola = await vaciar(); await new Promise((f) => setTimeout(f, 600));
  const correr = async (paso: (t: number) => void) => {
    const m = await new Promise<number[]>((f) => { const l: number[] = []; let antes = 0, ini = 0; const cuadro = (t: number) => { if (!ini) ini = t; else l.push(t - antes); antes = t; if (t - ini > SEGUNDOS * 1000) { f(l); return; } paso((t - ini) / 1000); requestAnimationFrame(cuadro); }; requestAnimationFrame(cuadro); });
    m.sort((a, b) => a - b); const r = `${coma(1000 / m[m.length >> 1], 0)} fps, traba mayor ${coma(m[m.length - 1] / 1000, 2)} s`; await vaciar(); return r;
  };
  const girar = (t: number) => e.fijar(t * 90, 0), l: string[] = [];
  avisar('Midiendo giro…'); for (const [n, modo] of [['nítido', 'alta'], ['liviano', 'liviana'], ['automático', 'auto']] as const) { e.fluidez(modo); l.push(`Girar ${n}: ${await correr(girar)}`); }
  avisar('Midiendo arrastre…'); l.push(`Arrastrar prenda: ${await correr((t) => { void e.aplicar({ ...base, puestas: base.puestas.map((q) => (q.id === 'remera' ? { ...q, dx: Math.sin(t * 3) * 0.03 } : q)) }); })}`);
  avisar('Midiendo cuerpo…'); l.push(`Mover control de cuerpo: ${await correr((t) => { void e.aplicar({ ...base, cuerpo: { cadera: Math.sin(t * 2) } }); })}`); const { cuerpo, ropa, pelo, tinta } = e.tiempos;
  avisar('Midiendo cómo se viste…'); await e.aplicar({ ...INICIAL, puestas: [] }); await vaciar();
  const sale: number[] = [], fin: number[] = [], puestas: Personaje['puestas'] = [];
  for (const id of ['remera_suelta_potrero', 'jean_ancho_tonel', 'sweater_biblioteca', 'blazer_reunion_larga']) { puestas.push({ id, ...EN_SU_LUGAR, color: '#2a6f97' }); void e.aplicar({ ...INICIAL, puestas: [...puestas] }); const t = await espera(() => e.seVe(id)); sale.push(t); fin.push(t + (await espera(() => e.quieta()))); }
  const seg = (x: number[]) => x.map((t) => coma(t / 1000)).join(' · '); document.removeEventListener('visibilitychange', mirar);
  avisar([`Armar dibujos: al abrir ${coma(inicio / 1000)} s, después ${coma(programas / 1000)} s, cola ${coma(cola / 1000)} s`, ...l, `Cálculo: cuerpo ${coma(cuerpo, 0)}, ropa ${coma(ropa, 0)}, pelo ${coma(pelo, 0)}, piel ${coma(tinta, 0)} ms`, `Poner 4 prendas, aparecen en: ${seg(sale)} s`, `Terminan de acomodarse en: ${seg(fin)} s`, e.equipo(), ...(tapada ? ['La ventana quedó tapada un rato: repetí la medición sin cambiar de pestaña.'] : [])].join('\n'));
}
