import { useEffect, useRef, useState } from 'react';
import { useGustos } from '../nucleo/gustos.ts';
import textos from '../textos.json';
import type { Solapa } from './App.tsx';

const T = textos.tutorial, PASOS = T.pasos as { titulo: string; texto: string; dedo?: string; solapa?: Solapa; marca?: string }[];
/** Recorrido corto. No tapa el juego: cada paso se puede probar mientras se lee. */
export function Tutorial({ irA, cerrar }: { irA: (s: Solapa) => void; cerrar: () => void }) {
  const [n, setN] = useState(-1), titulo = useRef<HTMLHeadingElement>(null), dedo = matchMedia('(pointer: coarse)').matches, p = PASOS[n], fin = () => { useGustos.setState({ visto: true }); cerrar(); }, ir = (k: number) => { if (k >= PASOS.length) { fin(); return; } setN(k); if (PASOS[k].solapa) irA(PASOS[k].solapa!); };
  useEffect(() => { if (n < 0) return; titulo.current?.focus({ preventScroll: true }); const m = PASOS[n].marca, e = m ? document.querySelector(m) : null; e?.setAttribute('data-senalado', ''); return () => e?.removeAttribute('data-senalado'); }, [n]);
  return (
    <section className="tutorial" aria-label={T.nombre} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); fin(); } }}>
      {!p ? <><h2>{T.hola}</h2><p>{T.invita}</p><div className="botonera"><button onClick={fin}>{T.no}</button><button className="fuerte" onClick={() => ir(0)}>{T.si}</button></div></>
        : <><small>{T.cuenta.replace('{n}', String(n + 1)).replace('{m}', String(PASOS.length))}</small><h2 ref={titulo} tabIndex={-1}>{p.titulo}</h2><p>{dedo && p.dedo ? p.dedo : p.texto}</p>
          <div className="botonera"><button onClick={n ? () => ir(n - 1) : fin}>{n ? T.antes : T.saltar}</button><button className="fuerte" onClick={() => ir(n + 1)}>{n === PASOS.length - 1 ? T.listo : T.sigue}</button></div></>}
    </section>
  );
}
