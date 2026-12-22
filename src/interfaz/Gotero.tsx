import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import textos from '../textos.json';
import { deRgb } from '../nucleo/color.ts';
import { Lupa } from './Color.tsx';
const PIX = 11, CELDA = 9;
/** Toma un color del personaje: se apoya el dedo, la lupa muestra los píxeles y al soltar se elige. */
export function Gotero({ imagen, responder }: { imagen: ImageData; responder: (c: string | null) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null), zoom = useRef<HTMLCanvasElement>(null), [q, setQ] = useState({ x: Math.floor(imagen.width / 2), y: Math.floor(imagen.height / 2) }), [ver, setVer] = useState(false), [org, setOrg] = useState({ x: 0, y: 0 });
  const color = (x: number, y: number) => { const i = (Math.max(0, Math.min(imagen.height - 1, y)) * imagen.width + Math.max(0, Math.min(imagen.width - 1, x))) * 4, d = imagen.data, a = d[i + 3] / 255; return deRgb([0, 1, 2].map((k) => d[i + k] * a + [251, 247, 238][k] * (1 - a)) as [number, number, number]); };
  useEffect(() => { const c = lienzo.current!; c.getContext('2d')!.putImageData(imagen, 0, 0); const b = c.getBoundingClientRect(); setOrg({ x: b.left, y: b.top }); c.focus(); }, [imagen]);
  useEffect(() => { const x = zoom.current?.getContext('2d'); if (!x) return; for (let j = 0; j < PIX; j++) for (let i = 0; i < PIX; i++) { x.fillStyle = color(q.x + i - 5, q.y + j - 5); x.fillRect(i * CELDA, j * CELDA, CELDA, CELDA); } });
  const mover = (e: PE) => { const b = lienzo.current!.getBoundingClientRect(), l = (v: number, m: number) => Math.max(0, Math.min(m - 1, Math.floor(v))); setQ({ x: l(e.clientX - b.left, imagen.width), y: l(e.clientY - b.top, imagen.height) }); setVer(true); };
  return (<div className="gotero">
    <canvas ref={lienzo} width={imagen.width} height={imagen.height} tabIndex={0} role="application" aria-label={textos.color.goteroAyuda} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mover(e); }} onPointerMove={mover} onPointerUp={() => responder(color(q.x, q.y))} onPointerCancel={() => setVer(false)}
      onKeyDown={(e) => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key], f = e.shiftKey ? 10 : 1; e.stopPropagation(); if (d) { e.preventDefault(); setVer(true); setQ((a) => ({ x: Math.max(0, Math.min(imagen.width - 1, a.x + d[0] * f)), y: Math.max(0, Math.min(imagen.height - 1, a.y + d[1] * f)) })); } else if (e.key === 'Enter') { e.preventDefault(); responder(color(q.x, q.y)); } else if (e.key === 'Escape') responder(null); }} />
    {ver && <Lupa x={org.x + q.x} y={org.y + q.y} color={color(q.x, q.y)}><canvas ref={zoom} width={PIX * CELDA} height={PIX * CELDA} /></Lupa>}
    <button onClick={() => responder(null)}>{textos.cancelar}</button>
  </div>);
}
