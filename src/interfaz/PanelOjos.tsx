import { useState } from 'react';
import tonos from '../../contenido/ojos.json';
import { OJO, type Ojo, type Personaje } from '../nucleo/estado.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { Barra, Candado } from './Barra.tsx';
import { Color } from './Color.tsx';
const T = textos.ojos, MEDIDAS = [['pupila', -1], ['iris', -1], ['brillo', 0]] as const;
type Ojos = Personaje['ojos'];
export function PanelOjos({ ojos, candado, alCandado, alCambiar, azar }: { ojos: Ojos; candado: boolean; alCandado: () => void; alCambiar: (o: Ojos) => void; azar: () => void }) {
  const [cual, setCual] = useState<'los2' | 'i' | 'd'>('los2'), o = ojos[cual === 'd' ? 'd' : 'i'];
  const poner = (x: Partial<Ojo>) => alCambiar({ i: cual === 'd' ? ojos.i : { ...ojos.i, ...x }, d: cual === 'i' ? ojos.d : { ...ojos.d, ...x } });
  const barra = (k: keyof Ojo & string, min: number, nombre: string) => <Barra key={k} nombre={nombre} valor={o[k] as number} min={min} max={1} paso={0.01} inicial={OJO[k] as number} candado={candado} alCambiar={(v) => poner({ [k]: v })} />;
  return (<>
    <div className="botonera"><button className="ancho" onClick={azar} disabled={candado}>{T.azar}</button></div>
    <div className="titulo"><h2>{T.cual}</h2><Candado nombre={textos.solapas.ojos} puesto={candado} alCambiar={alCandado} /></div>
    <div className="zonas" role="group" aria-label={T.cual}>{(['los2', 'i', 'd'] as const).map((k) => <button key={k} aria-pressed={cual === k} onClick={() => setCual(k)}>{T[k]}</button>)}</div>
    <fieldset disabled={candado}>
      <h2>{T.colores}</h2>
      <div className="tonos iris" role="group" aria-label={T.colores}>{tonos.map((c, i) => <button key={i} style={{ background: `radial-gradient(circle, #17100e 0 26%, ${c.centro} 32% 52%, ${c.borde} 72% 88%, #0006 100%)` }} aria-label={`${c.grupo} ${i + 1}`} aria-pressed={o.centro === c.centro && o.borde === c.borde} onClick={() => poner({ centro: c.centro, borde: c.borde })} />)}</div>
      {(['centro', 'borde', 'esclera'] as const).map((k) => <Color key={k + cual} nombre={T[k]} valor={o[k]} alCambiar={(c) => poner({ [k]: c })} />)}
      {MEDIDAS.map(([k, m]) => barra(k, m, T[k]))}
      <h2>{T.parcial}</h2>{barra('sectorAncho', 0, T.sectorAncho)}{o.sectorAncho > 0 && <>{barra('sectorGiro', 0, T.sectorGiro)}<Color key={`s${cual}`} nombre={T.sector} valor={o.sector} alCambiar={(c) => poner({ sector: c })} /></>}
      <h2>{T.ciego}</h2>{barra('velo', 0, T.velo)}
      <div className="botonera"><button className="ancho" onClick={() => void confirmar(T.restablecerP, textos.cuerpo.reiniciar).then((ok) => { if (ok) poner(OJO); })}>{T.restablecer}</button></div>
    </fieldset>
  </>);
}
