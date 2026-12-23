import { useEffect, useRef } from 'react';
import { cuantoFalta, guardarTodo, instalar, useSinConexion } from '../nucleo/sinconexion.ts';
import { useGustos } from '../nucleo/gustos.ts';
import { sonar } from '../nucleo/sonido.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { Creditos } from './Creditos.tsx';
import { Icono } from './Iconos.tsx';

const T = textos.opciones, mb = (b: number) => (b / 1e6).toFixed(b < 1e7 ? 1 : 0).replace('.', ',');
/** Lo que no es del personaje: ayuda, sonido, instalar el juego, tenerlo sin conexión y créditos. */
export function Opciones({ cerrar, recorrer, reiniciar }: { cerrar: () => void; recorrer: () => void; reiniciar: () => void }) {
  const d = useRef<HTMLDialogElement>(null), { puede, todo, queda, guardando, fallo, instalador } = useSinConexion(), hecho = todo - queda, listo = puede && queda === 0, sonido = useGustos((s) => s.sonido);
  useEffect(() => { d.current?.showModal(); void cuantoFalta(); }, []);
  return (
    <dialog ref={d} className="opciones-juego" aria-labelledby="opciones-titulo" onCancel={(e) => { e.preventDefault(); cerrar(); }} onClick={(e) => { if (e.target === d.current) cerrar(); }}>
      <div className="encabezado"><h2 id="opciones-titulo">{T.titulo}</h2><button className="redondo" autoFocus aria-label={T.cerrar} title={T.cerrar} onClick={cerrar}><Icono de="cerrar" /></button></div>
      <button className="ancho" onClick={() => void confirmar(T.reiniciarP, T.reiniciarSi).then((ok) => { if (ok) reiniciar(); })}>{T.reiniciar}</button>
      <section aria-labelledby="opciones-jugar"><h3 id="opciones-jugar">{T.jugar}</h3><button className="ancho" onClick={recorrer}>{T.recorrido}</button>
        <details><summary>{T.teclas}</summary><dl className="teclas">{T.atajos.map(([k, q]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{q}</dd></div>)}</dl></details></section>
      <section aria-labelledby="opciones-sonido"><h3 id="opciones-sonido">{T.sonido}</h3><label className="marca"><input type="checkbox" checked={sonido} onChange={(e) => { useGustos.setState({ sonido: e.target.checked }); sonar('marcar'); }} />{T.sonidoSi}</label></section>
      <section aria-labelledby="opciones-equipo"><h3 id="opciones-equipo">{T.equipo}</h3>
        {instalador ? <><p>{T.instalarAyuda}</p><button className="fuerte ancho" onClick={() => void instalar()}>{T.instalar}</button></> : !matchMedia('(display-mode: standalone)').matches && <p>{T.instalarMano}</p>}
        <p role="status" className="guardado">{!puede ? T.noPuede : listo ? T.todoListo : guardando ? T.guardando.replace('{a}', mb(hecho)).replace('{b}', mb(todo)) : T.basico.replace('{x}', mb(queda))}</p>
        {puede && !listo && <><progress max={todo} value={hecho} aria-label={T.avance} /><button className="ancho" disabled={guardando} onClick={() => void guardarTodo()}>{T.guardarTodo}</button></>}
        {fallo && <p role="alert">{T.fallo}</p>}
      </section>
      <details className="creditos"><summary>{T.creditos}</summary><Creditos /></details>
    </dialog>
  );
}
