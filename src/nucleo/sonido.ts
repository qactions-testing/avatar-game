import { useGustos } from './gustos.ts';
import { useJuego } from './juego.ts';
export type Sonido = 'poner' | 'sacar' | 'marcar' | 'paso' | 'encastre' | 'foto';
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
    else if (que === 'paso') nota(520, 0.05, t, 0.08); else if (que === 'encastre') { nota(1320, 0.05, t, 0.07); nota(1760, 0.04, t + 0.04, 0.1); } else { tela(3000, 5000, 0.18, t, 0.05); tela(2200, 1400, 0.14, t + 0.09, 0.07); }
  } catch { /* un equipo sin sonido no frena el juego */ }
}
/** Suena según lo que cambió, venga de donde venga: un toque, un arrastre o el teclado. */
export function escucharCambios(): () => void {
  return useJuego.subscribe((s, a) => {
    if (s.p === a.p || !useGustos.getState().sonido) return; if (s.despues.length > a.despues.length || (s.despues.length && s.despues.length < a.despues.length)) { sonar('paso'); return; } /* deshacer y rehacer */
    const n = (p: typeof s.p) => p.puestas.length + p.joyas.length, d = n(s.p) - n(a.p); if (d) sonar(d > 0 ? 'poner' : 'sacar'); else if (s.p.tatuajes.length !== a.p.tatuajes.length) sonar(s.p.tatuajes.length > a.p.tatuajes.length ? 'marcar' : 'sacar');
  });
}
