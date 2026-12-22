import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react';
import textos from '../textos.json';
type HSV = [number, number, number];
function aHSV(hex: string): HSV { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, v = Math.max(r, g, b), c = v - Math.min(r, g, b); const h = !c ? 0 : v === r ? ((g - b) / c + 6) % 6 : v === g ? (b - r) / c + 2 : (r - g) / c + 4; return [h / 6, v ? c / v : 0, v]; }
function aHex([h, s, v]: HSV): string { const k = (n: number) => { const q = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(q, 4 - q, 1))) * 255).toString(16).padStart(2, '0'); }; return `#${k(5)}${k(3)}${k(1)}`; }
/** Rueda RGB completa: tono en el ángulo, pureza en el radio, luz aparte y código escrito. */
export function Rueda({ nombre, valor, alCambiar }: { nombre: string; valor: string; alCambiar: (c: string) => void }) {
  const [hsv, setHsv] = useState<HSV>(() => aHSV(valor)), [texto, setTexto] = useState(valor), propio = useRef(valor), R = textos.rueda;
  useEffect(() => { setTexto(valor); if (valor !== propio.current) { propio.current = valor; setHsv(aHSV(valor)); } }, [valor]);
  const poner = (x: HSV) => { setHsv(x); const c = aHex(x); propio.current = c; alCambiar(c); };
  const tocar = (e: PE<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = 0.5 - (e.clientY - b.top) / b.height; poner([(Math.atan2(y, x) / (2 * Math.PI) + 1) % 1, Math.min(1, Math.hypot(x, y) * 2), hsv[2] < 0.05 ? 0.7 : hsv[2]]); };
  const a = hsv[0] * 2 * Math.PI;
  return (
    <div className="rueda" role="group" aria-label={nombre}>
      <div className="disco" role="slider" tabIndex={0} aria-label={`${nombre}: ${R.rueda}`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(hsv[0] * 360)} aria-valuetext={valor}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); tocar(e); }} onPointerMove={(e) => { if (e.buttons) tocar(e); }}
        onKeyDown={(e) => { const d = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); poner([(hsv[0] + d[0] / 72 + 1) % 1, Math.max(0, Math.min(1, hsv[1] + d[1] * 0.04)), hsv[2]]); } }}><i style={{ left: `${50 + Math.cos(a) * hsv[1] * 50}%`, top: `${50 - Math.sin(a) * hsv[1] * 50}%`, background: valor }} /></div>
      <label>{R.luz}<input type="range" aria-label={`${nombre}: ${R.luz}`} min={0} max={1} step={0.01} value={hsv[2]} onChange={(e) => poner([hsv[0], hsv[1], Number(e.target.value)])} /></label>
      <label>{R.codigo}<input type="text" aria-label={`${nombre}: ${R.codigo}`} maxLength={7} value={texto} onChange={(e) => { const v = e.target.value; setTexto(v); if (/^#[0-9a-f]{6}$/i.test(v)) alCambiar(v.toLowerCase()); }} /></label>
    </div>);
}
/** Rueda plegada detrás del color actual. */
export function Color({ nombre, valor, alCambiar }: { nombre: string; valor: string; alCambiar: (c: string) => void }) { const [abierto, setAbierto] = useState(false); return <details open={abierto} onToggle={(e) => setAbierto(e.currentTarget.open)}><summary style={{ '--c': valor } as CSSProperties}>{nombre}</summary>{abierto && <Rueda nombre={nombre} valor={valor} alCambiar={alCambiar} />}</details>; }
