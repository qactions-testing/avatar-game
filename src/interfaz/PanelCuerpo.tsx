import { useState } from 'react';
import cuerpos from '../../contenido/cuerpos.json';
import { alAzar, anios, cambiar, CONTROLES, FORMAS_BUSTO, minimo, reemplazar, valor, ZONAS, type Control, type Forma } from '../cuerpo/controles.ts';
import textos from '../textos.json';
import { Barra } from './Barra.tsx';

const T = textos.cuerpo;
interface Datos {
  forma: Forma; candados: string[]; simetria: boolean; moldear: boolean; alto: number; puedeDeshacer: boolean; puedeRehacer: boolean;
  alCambiar: (f: Forma) => void; alCandado: (id: string) => void; alSimetria: (s: boolean) => void; alMoldear: (m: boolean) => void; deshacer: () => void; rehacer: () => void;
}
export function PanelCuerpo(d: Datos) {
  const [zona, setZona] = useState('general'), [verCuerpos, setVer] = useState(false), nombreZona = ZONAS.find((z) => z.id === zona)!.nombre;
  const barra = (c: Control, lado?: 'i' | 'd') => { const v = valor(d.forma, c.id, lado); return <Barra key={c.id + (lado ?? '')} nombreCandado={c.nombre} nombre={lado ? `${c.nombre}, ${T.lados[lado]}` : c.nombre} valor={v} min={minimo(c)} max={1} paso={0.01} inicial={0} muestra={c.anios ? `${anios(c, v)} ${T.anios}` : undefined} alCambiar={(x) => d.alCambiar(cambiar(d.forma, c.id, x, lado))} candado={d.candados.includes(c.id)} alCandado={lado === 'd' ? undefined : () => d.alCandado(c.id)} />; };
  return (<>
    <div className="botonera"><button onClick={d.deshacer} disabled={!d.puedeDeshacer}>{T.deshacer}</button><button onClick={d.rehacer} disabled={!d.puedeRehacer}>{T.rehacer}</button>
      <button aria-expanded={verCuerpos} onClick={() => setVer(!verCuerpos)}>{T.predefinidos}</button><button onClick={() => d.alCambiar(reemplazar(d.forma, alAzar(), d.candados))}>{T.azar}</button></div>
    {verCuerpos && <div className="cuerpos" role="group" aria-label={T.predefinidos}>{cuerpos.map((c, i) => <button key={c.nombre} onClick={() => d.alCambiar(reemplazar(d.forma, c.valores as unknown as Forma, d.candados))}><span className="mini" style={{ backgroundPosition: `${(i % 10) * (100 / 9)}% ${Math.floor(i / 10) * 50}%` }} />{c.nombre}</button>)}</div>}
    <label className="marca"><input type="checkbox" checked={d.moldear} onChange={(e) => d.alMoldear(e.target.checked)} />{T.moldear}</label>
    <label className="marca"><input type="checkbox" checked={d.simetria} onChange={(e) => d.alSimetria(e.target.checked)} />{T.simetria}</label>
    <div className="zonas" role="group" aria-label={T.zonas}>{ZONAS.map((z) => <button key={z.id} aria-pressed={z.id === zona} onClick={() => setZona(z.id)}>{z.nombre}</button>)}</div>
    <h2>{nombreZona}{zona === 'general' && d.alto > 0 && <small> · {d.alto.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m</small>}</h2>
    {zona === 'busto' && <div className="zonas" role="group" aria-label={T.formas}>{FORMAS_BUSTO.map((f) => <button key={f.nombre} onClick={() => d.alCambiar(reemplazar(d.forma, f.valores, d.candados, 'busto'))}>{f.nombre}</button>)}</div>}
    {CONTROLES.filter((c) => c.zona === zona).map((c) => (c.lado && !d.simetria ? [barra(c, 'i'), barra(c, 'd')] : barra(c)))}
    <p>{textos.dobleClic}</p>
    <div className="botonera"><button onClick={() => d.alCambiar(reemplazar(d.forma, alAzar(), d.candados, zona))}>{T.azarZona}</button><button onClick={() => d.alCambiar(reemplazar(d.forma, {}, d.candados, zona))}>{T.reiniciarZona}</button><button className="ancho" onClick={() => d.alCambiar(reemplazar(d.forma, {}, d.candados))}>{textos.restablecer}</button></div>
  </>);
}
