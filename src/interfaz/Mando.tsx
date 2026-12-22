import { useEffect, useRef } from 'react';
import { useGustos } from '../nucleo/gustos.ts';
import textos from '../textos.json';
const CRUZ: [string, string, number, number][] = [['arriba', '▲', 0, -1], ['izquierda', '◀', -1, 0], ['derecha', '▶', 1, 0], ['abajo', '▼', 0, 1]];
/** Las primeras cuatro se repiten al mantener. */
const BOTONES: [keyof typeof textos.mando, string, boolean?][] = [['girarI', '↺', true], ['girarD', '↻', true], ['agrandar', '+', true], ['achicar', '−', true], ['adelante', '⇧'], ['atras', '⇩'], ['quitar', '✕'], ['cerrar', '✓']];

/** Mando transparente: 1 píxel, 1 grado o 1 % por toque; al mantener, acelera hasta 8. */
export function Mando({ nombre, ayudas, correr, accion }: { nombre: string; /** Imán y guía: solo para prendas. */ ayudas: boolean; correr: (x: number, y: number) => void; accion: (k: string, f?: number) => void }) {
  const reloj = useRef(0), f = useRef({ correr, accion }), { iman, guia } = useGustos(); f.current = { correr, accion };
  const parar = () => { clearTimeout(reloj.current); reloj.current = 0; };
  useEffect(() => { window.addEventListener('blur', parar); return () => { parar(); window.removeEventListener('blur', parar); }; }, []);
  // Avanza según el tiempo que pasó y no según los pasos: en una computadora lenta va igual de rápido
  const empezar = (hacer: (v: number) => void, tope: number) => {
    parar(); hacer(1); const t0 = performance.now() + 380; let n = 0;
    const paso = () => { const hasta = Math.min(n + 8, Math.floor((performance.now() - t0) / 40) + 1); let v = 0; for (; n < hasta; n++) v += Math.min(tope, 1 + Math.floor(n / 8)); if (v) hacer(v); reloj.current = window.setTimeout(paso, 40); }; reloj.current = window.setTimeout(paso, 380);
  };
  const mantener = (hacer: (v: number) => void, tope = 8) => ({ onPointerDown: (e: React.PointerEvent) => { if (e.button) return; e.preventDefault(); empezar(hacer, tope); }, onPointerUp: parar, onPointerLeave: parar, onPointerCancel: parar, onContextMenu: (e: React.MouseEvent) => e.preventDefault(), onClick: (e: React.MouseEvent) => { if (e.detail === 0) hacer(1); } });
  return (
    <div className="mando" role="group" aria-label={`${textos.mando.titulo}: ${nombre}`}>
      <b>{nombre}</b>
      <div className="cruz">
        {CRUZ.map(([k, s, x, y]) => <button key={k} className={k} aria-label={textos.mando[k as 'arriba']} {...mantener((v) => f.current.correr(x * v, y * v))}>{s}</button>)}
        <button className="centro" aria-label={textos.mando.centro} title={textos.mando.centro} onClick={() => accion('centro')}>●</button>
      </div>
      <div className="acciones">{BOTONES.map(([k, s, repite]) => <button key={k} aria-label={textos.mando[k]} title={textos.mando[k]} {...(repite ? mantener((v) => f.current.accion(k, v), 4) : { onClick: () => accion(k) })}>{s}</button>)}</div>
      {ayudas && <div className="ayudas"><button aria-pressed={iman} title={textos.iman} onClick={() => useGustos.setState({ iman: !iman })}>{textos.guia.imanCorto}</button><button aria-pressed={guia} title={textos.guia.opcion} onClick={() => useGustos.setState({ guia: !guia })}>{textos.guia.guiaCorta}</button></div>}
    </div>
  );
}
