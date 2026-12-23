import type { Escena } from '../escena/escena.ts';
import { LOOKS } from '../maquillaje/maquillaje.ts';
import { INICIAL, type Personaje } from './estado.ts';
import { EN_SU_LUGAR } from '../prendas/prenda.ts';

const SEGUNDOS = 4;
/** Peor caso: 5 prendas, relieve, 100 tatuajes superpuestos y maquillaje. Mide cuadros por segundo de verdad, en el equipo donde se abre. */
export async function medir(e: Escena, avisar: (t: string) => void): Promise<void> {
  const base: Personaje = { ...INICIAL, puestas: ['corpino', 'faja', 'zapatillas', 'jean', 'remera'].map((id) => ({ id, ...EN_SU_LUGAR, color: '#c2255c' })), tatuajes: Array.from({ length: 100 }, (_, i) => ({ id: 'flor', ancla: e.anclaInicial(), tam: 0.12, giro: i / 9, color: '#1d2430', opacidad: 0.3 })), maquillaje: LOOKS[1].capas };
  await e.aplicar(base); await new Promise((f) => setTimeout(f, 1500));
  const correr = (paso: (t: number) => void) => new Promise<string>((f) => {
    const m: number[] = []; let antes = 0, ini = 0;
    const cuadro = (t: number) => { if (!ini) ini = t; else m.push(t - antes); antes = t; if (t - ini > SEGUNDOS * 1000) { m.sort((a, b) => a - b); const media = m.reduce((a, b) => a + b, 0) / m.length; f(`${(1000 / media).toFixed(0)} fps (peor 5 %: ${(1000 / m[Math.floor(m.length * 0.95)]).toFixed(0)})`); return; } paso((t - ini) / 1000); requestAnimationFrame(cuadro); };
    requestAnimationFrame(cuadro);
  });
  avisar('Midiendo giro…'); const a = await correr((t) => e.fijar(t * 90, 0));
  avisar('Midiendo arrastre…'); const b = await correr((t) => { void e.aplicar({ ...base, puestas: base.puestas.map((q) => (q.id === 'remera' ? { ...q, dx: Math.sin(t * 3) * 0.03 } : q)) }); });
  avisar('Midiendo cuerpo…'); const c = await correr((t) => { void e.aplicar({ ...base, cuerpo: { cadera: Math.sin(t * 2) } }); });
  avisar('Midiendo cómo se viste…'); await e.aplicar({ ...INICIAL, puestas: [] }); const espera = (f: () => boolean) => new Promise<number>((ya) => { const t0 = performance.now(), v = () => { if (f() || performance.now() - t0 > 30000) ya(performance.now() - t0); else requestAnimationFrame(v); }; v(); }); await espera(() => e.quieta());
  const sale: number[] = [], fin: number[] = [], puestas: Personaje['puestas'] = [];
  for (const id of ['remera_suelta_potrero', 'jean_ancho_tonel', 'sweater_biblioteca', 'blazer_reunion_larga']) { puestas.push({ id, ...EN_SU_LUGAR, color: '#2a6f97' }); void e.aplicar({ ...INICIAL, puestas: [...puestas] }); const t = await espera(() => e.seVe(id)); sale.push(t); fin.push(t + (await espera(() => e.quieta()))); }
  const seg = (l: number[]) => l.map((t) => (t / 1000).toFixed(1).replace('.', ',')).join(' · ');
  avisar(`Girar: ${a}\nArrastrar prenda: ${b}\nMover control de cuerpo: ${c}\nPoner 4 prendas, aparecen en: ${seg(sale)} s\nTerminan de acomodarse en: ${seg(fin)} s\n${e.equipo()}`);
}
