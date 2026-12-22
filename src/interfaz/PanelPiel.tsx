import pieles from '../../contenido/pieles.json';
import textos from '../textos.json';
import { Candado } from './Barra.tsx';
import { Color } from './Color.tsx';
const T = textos.piel;
/** Selector A: 120 tonos por subtono y profundidad. Selector B: la rueda completa. */
export function TonosPiel({ piel, candado, alCandado, alCambiar }: { piel: string; candado: boolean; alCandado: () => void; alCambiar: (c: string) => void }) {
  return (<>
    <div className="titulo"><h2>{T.titulo}</h2><Candado nombre={T.titulo} puesto={candado} alCambiar={alCandado} /></div>
    {pieles.map((s) => <div key={s.id}><small>{s.nombre}</small><div className="tonos" role="group" aria-label={`${T.tonos}: ${s.nombre}`}>{s.tonos.map((c, i) => <button key={i} style={{ background: c }} aria-label={`${s.nombre} ${i + 1}`} aria-pressed={c === piel} disabled={candado} onClick={() => alCambiar(c)} />)}</div></div>)}
    {!candado && <Color nombre={T.libre} valor={piel} alCambiar={alCambiar} />}
  </>);
}
