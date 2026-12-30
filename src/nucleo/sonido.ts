import { useGustos } from './gustos.ts';
import { useJuego } from './juego.ts';
export type Sonido = 'poner' | 'sacar' | 'marcar' | 'paso' | 'encastre' | 'foto' | 'tijera' | 'corte' | 'navaja' | 'maquina';
let caja: AudioContext | null = null, ruido: AudioBuffer | null = null;
/** Todos los sonidos se arman acá, sin archivos: soplidos de tela y notas cortas. Apagados salvo que se los prenda. */
export function sonar(que: Sonido): void {
  if (!useGustos.getState().sonido || typeof AudioContext === 'undefined') return;
  try {
    const c = (caja ??= new AudioContext()); if (c.state === 'suspended') void c.resume(); const t = c.currentTime + 0.005;
    if (!ruido) { ruido = c.createBuffer(1, c.sampleRate / 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const nivel = (max: number, desde: number, dura: number) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, desde); g.gain.exponentialRampToValueAtTime(max, desde + dura * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, desde + dura); g.connect(c.destination); return g; };
    const tela = (de: number, a: number, max: number, desde: number, dura: number) => { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = ruido; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(de, desde); f.frequency.exponentialRampToValueAtTime(a, desde + dura); s.connect(f).connect(nivel(max, desde, dura)); s.start(desde); s.stop(desde + dura); };
    const nota = (hz: number, max: number, desde: number, dura: number) => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz; o.connect(nivel(max, desde, dura)); o.start(desde); o.stop(desde + dura); };
    if (que === 'poner') { tela(700, 2600, 0.16, t, 0.22); nota(660, 0.05, t + 0.12, 0.16); } else if (que === 'sacar') tela(2400, 600, 0.14, t, 0.2); else if (que === 'marcar') { nota(880, 0.05, t, 0.09); nota(1175, 0.04, t + 0.05, 0.12); }
    else if (que === 'paso') nota(520, 0.05, t, 0.08); else if (que === 'encastre') { nota(1320, 0.05, t, 0.07); nota(1760, 0.04, t + 0.04, 0.1); } 
    else if (que === 'tijera') { tela(5200, 7200, 0.1, t, 0.035); nota(2900, 0.012, t + 0.01, 0.04); tela(4200, 6400, 0.13, t + 0.06, 0.03); } else if (que === 'corte') { tela(5200, 7200, 0.14, t, 0.04); tela(2600, 3800, 0.16, t + 0.05, 0.11); nota(2500, 0.02, t + 0.06, 0.05); } else if (que === 'navaja') tela(4200, 2000, 0.09, t, 0.12); else if (que === 'maquina') { zumbar(true); clearTimeout(corta); corta = window.setTimeout(() => zumbar(false), 380); }
    else { tela(3000, 5000, 0.18, t, 0.05); tela(2200, 1400, 0.14, t + 0.09, 0.07); }
  } catch { /* un equipo sin sonido no frena el juego */ }
}
let motor: { g: GainNode; o: OscillatorNode[] } | null = null, corta = 0;
/** El motor de la máquina: suena mientras está apoyada. */
export function zumbar(si: boolean): void {
  try {
    clearTimeout(corta); if (motor) { const { g, o } = motor, t = g.context.currentTime; motor = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.03); for (const q of o) q.stop(t + 0.2); }
    if (!si || !useGustos.getState().sonido || typeof AudioContext === 'undefined') return; const c = (caja ??= new AudioContext()); if (c.state === 'suspended') void c.resume(); const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; g.gain.setValueAtTime(0.0001, t); g.gain.setTargetAtTime(0.045, t, 0.025); f.connect(g).connect(c.destination);
    motor = { g, o: ([['sawtooth', 120], ['square', 60.7]] as const).map(([k, hz]) => { const o = c.createOscillator(); o.type = k; o.frequency.value = hz; o.connect(f); o.start(t); return o; }) };
  } catch { /* un equipo sin sonido no frena el juego */ }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) zumbar(false); });
/** Suena según lo que cambió, venga de donde venga: un toque, un arrastre o el teclado. */
export function escucharCambios(): () => void {
  return useJuego.subscribe((s, a) => {
    if (s.p === a.p || !useGustos.getState().sonido) return; if (s.despues.length > a.despues.length || (s.despues.length && s.despues.length < a.despues.length)) { sonar('paso'); return; } /* deshacer y rehacer */
    const n = (p: typeof s.p) => p.puestas.length + p.joyas.length, d = n(s.p) - n(a.p); if (d) sonar(d > 0 ? 'poner' : 'sacar'); else if (s.p.tatuajes.length !== a.p.tatuajes.length) sonar(s.p.tatuajes.length > a.p.tatuajes.length ? 'marcar' : 'sacar');
  });
}
