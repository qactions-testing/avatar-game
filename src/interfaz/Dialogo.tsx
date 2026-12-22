import { useEffect, useRef } from 'react';
import textos from '../textos.json';
import { useAvisos } from './avisos.ts';
export function Dialogo() {
  const q = useAvisos((s) => s.pregunta), d = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (q) d.current?.showModal(); else d.current?.close(); }, [q]);
  return <dialog ref={d} aria-labelledby="pregunta" onCancel={(e) => { e.preventDefault(); q?.responder(false); }} onClick={(e) => { if (e.target === d.current) q?.responder(false); }}>{q && <><p id="pregunta">{q.texto}</p><div className="botonera"><button autoFocus onClick={() => q.responder(false)}>{textos.cancelar}</button><button className="fuerte" onClick={() => q.responder(true)}>{q.si}</button></div></>}</dialog>;
}
