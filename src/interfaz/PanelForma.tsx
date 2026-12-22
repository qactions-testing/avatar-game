import { useState, type ReactNode } from 'react';
import { anios, cambiar, CONTROLES, FORMAS_BUSTO, minimo, reemplazar, valor, ZONAS, type Control, type Forma, type Parte } from '../cuerpo/controles.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { Barra } from './Barra.tsx';

const T = textos.cuerpo;
export interface Predefinido { nombre: string; poner: () => void }
interface Datos {
  parte: Parte; /** Nombre del botón de predefinidos y su lámina de miniaturas. */ lamina?: { titulo: string; clase: string; lista: Predefinido[]; filas: number }; azar: () => void; azarZona: (zona: string) => void; children?: ReactNode;
  forma: Forma; candados: string[]; simetria: boolean; moldear: boolean; alto: number;
  alCambiar: (f: Forma) => void; alCandado: (id: string) => void; alSimetria: (s: boolean) => void; alMoldear: (m: boolean) => void;
}
export function PanelForma(d: Datos) {
  const suyas = ZONAS.filter((z) => z.parte === d.parte), [zona, setZona] = useState(suyas[0].id), [ver, setVer] = useState(false), L = d.lamina, nombreZona = ZONAS.find((z) => z.id === zona)!.nombre;
  const barra = (c: Control, lado?: 'i' | 'd') => { const v = valor(d.forma, c.id, lado); return <Barra key={c.id + (lado ?? '')} nombreCandado={c.nombre} nombre={lado ? `${c.nombre}, ${T.lados[lado]}` : c.nombre} valor={v} min={minimo(c)} max={1} paso={0.01} inicial={0} muestra={c.anios ? `${anios(c, v)} ${T.anios}` : undefined} alCambiar={(x) => d.alCambiar(cambiar(d.forma, c.id, x, lado))} candado={d.candados.includes(c.id)} alCandado={lado === 'd' ? undefined : () => d.alCandado(c.id)} />; };
  const reiniciar = (pregunta: string, que: string) => void confirmar(pregunta, T.reiniciar).then((ok) => { if (ok) d.alCambiar(reemplazar(d.forma, {}, d.candados, que)); });
  return (<>
    <div className="botonera">{L && <button aria-expanded={ver} onClick={() => setVer(!ver)}>{L.titulo}</button>}<button className={L ? '' : 'ancho'} onClick={d.azar}>{T.azar}</button></div>
    {L && ver && <div className={`cuerpos ${L.clase}`} role="group" aria-label={L.titulo}>{L.lista.map((c, i) => <button key={c.nombre} onClick={c.poner}><span className="mini" style={{ backgroundPosition: `${(i % 10) * (100 / 9)}% ${Math.floor(i / 10) * (100 / (L.filas - 1))}%` }} />{c.nombre}</button>)}</div>}
    {d.children}
    {d.parte !== 'piel' && <label className="marca"><input type="checkbox" checked={d.moldear} onChange={(e) => d.alMoldear(e.target.checked)} />{T.moldear[d.parte]}</label>}
    <label className="marca"><input type="checkbox" checked={d.simetria} onChange={(e) => d.alSimetria(e.target.checked)} />{T.simetria}</label>
    <div className="zonas" role="group" aria-label={T.zonas[d.parte]}>{suyas.map((z) => <button key={z.id} aria-pressed={z.id === zona} onClick={() => setZona(z.id)}>{z.nombre}</button>)}</div>
    <h2>{nombreZona}{zona === 'general' && d.alto > 0 && <small> · {d.alto.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m</small>}</h2>
    {zona === 'busto' && <div className="zonas" role="group" aria-label={T.formas}>{FORMAS_BUSTO.map((f) => <button key={f.nombre} onClick={() => d.alCambiar(reemplazar(d.forma, f.valores, d.candados, 'busto'))}>{f.nombre}</button>)}</div>}
    {CONTROLES.filter((c) => c.zona === zona).map((c) => (c.lado && !d.simetria ? [barra(c, 'i'), barra(c, 'd')] : barra(c)))}
    <p>{textos.dobleClic}</p>
    <div className="botonera"><button onClick={() => d.azarZona(zona)}>{T.azarZona}</button><button onClick={() => reiniciar(T.reiniciarZonaP.replace('{n}', nombreZona), zona)}>{T.reiniciarZona}</button><button className="ancho" onClick={() => reiniciar(T.restablecerP[d.parte], d.parte)}>{T.restablecer[d.parte]}</button></div>
  </>);
}
