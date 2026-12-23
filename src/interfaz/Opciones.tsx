import { useEffect, useRef } from 'react';
import { cuantoFalta, guardarTodo, instalar, useSinConexion } from '../nucleo/sinconexion.ts';
import textos from '../textos.json';
import { Icono } from './Iconos.tsx';

const T = textos.opciones, mb = (b: number) => (b / 1e6).toFixed(b < 1e7 ? 1 : 0).replace('.', ',');
/** Lo que no es del personaje: instalar el juego y tenerlo sin conexión. */
export function Opciones({ cerrar }: { cerrar: () => void }) {
  const d = useRef<HTMLDialogElement>(null), { puede, todo, queda, guardando, fallo, instalador } = useSinConexion(), hecho = todo - queda, listo = puede && queda === 0;
  useEffect(() => { d.current?.showModal(); void cuantoFalta(); }, []);
  return (
    <dialog ref={d} className="opciones-juego" aria-labelledby="opciones-titulo" onCancel={(e) => { e.preventDefault(); cerrar(); }} onClick={(e) => { if (e.target === d.current) cerrar(); }}>
      <div className="encabezado"><h2 id="opciones-titulo">{T.titulo}</h2><button className="redondo" autoFocus aria-label={T.cerrar} title={T.cerrar} onClick={cerrar}><Icono de="cerrar" /></button></div>
      <section aria-labelledby="opciones-equipo"><h3 id="opciones-equipo">{T.equipo}</h3>
        {instalador ? <><p>{T.instalarAyuda}</p><button className="fuerte ancho" onClick={() => void instalar()}>{T.instalar}</button></> : !matchMedia('(display-mode: standalone)').matches && <p>{T.instalarMano}</p>}
        <p role="status">{!puede ? T.noPuede : listo ? T.todoListo : guardando ? T.guardando.replace('{a}', mb(hecho)).replace('{b}', mb(todo)) : T.basico.replace('{x}', mb(queda))}</p>
        {puede && !listo && <><progress max={todo} value={hecho} aria-label={T.avance} /><button className="ancho" disabled={guardando} onClick={() => void guardarTodo()}>{T.guardarTodo}</button></>}
        {fallo && <p role="alert">{T.fallo}</p>}
      </section>
    </dialog>
  );
}
