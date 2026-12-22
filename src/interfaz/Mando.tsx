import { useEffect, useRef } from 'react';
import textos from '../textos.json';
const CRUZ: [string, string, number, number][] = [['arriba', '▲', 0, -1], ['izquierda', '◀', -1, 0], ['derecha', '▶', 1, 0], ['abajo', '▼', 0, 1]];
const BOTONES: [keyof typeof textos.mando, string][] = [['girarI', '↺'], ['girarD', '↻'], ['agrandar', '+'], ['achicar', '−'], ['adelante', '⇧'], ['atras', '⇩'], ['quitar', '✕'], ['cerrar', '✓']];

/** Cruceta transparente: 1 píxel por toque; al mantener, acelera hasta 8. */
export function Mando({ nombre, correr, accion }: { nombre: string; correr: (x: number, y: number) => void; accion: (k: string) => void }) {
  const reloj = useRef(0), f = useRef(correr); f.current = correr;
  const parar = () => { clearTimeout(reloj.current); reloj.current = 0; };
  useEffect(() => parar, []);
  const empezar = (x: number, y: number) => { parar(); f.current(x, y); let n = 0; const paso = () => { n++; const v = Math.min(8, 1 + Math.floor(n / 8)); f.current(x * v, y * v); reloj.current = window.setTimeout(paso, 40); }; reloj.current = window.setTimeout(paso, 380); };
  return (
    <div className="mando" role="group" aria-label={`${textos.mando.titulo}: ${nombre}`}>
      <b>{nombre}</b>
      <div className="cruz">
        {CRUZ.map(([k, s, x, y]) => <button key={k} className={k} aria-label={textos.mando[k as 'arriba']} onPointerDown={(e) => { e.preventDefault(); empezar(x, y); }} onPointerUp={parar} onPointerLeave={parar} onPointerCancel={parar} onClick={(e) => { if (e.detail === 0) f.current(x, y); }}>{s}</button>)}
        <button className="centro" aria-label={textos.mando.centro} onClick={() => accion('centro')}>●</button>
      </div>
      <div className="acciones">{BOTONES.map(([k, s]) => <button key={k} aria-label={textos.mando[k]} title={textos.mando[k]} onClick={() => accion(k)}>{s}</button>)}</div>
    </div>
  );
}
