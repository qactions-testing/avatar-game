import { useState } from 'react';
import { TAM_JOYA, type FichaJoya, type Joya } from '../joyas/joyas.ts';
import type { Puesta } from '../prendas/prenda.ts';
import { PRENDAS, TELAS } from '../prendas/vestir.ts';
import textos from '../textos.json';
import { Barra } from './Barra.tsx';
import { Colores } from './Color.tsx';

const E = textos.joyas, GRADOS = (g: number) => ((((g + 180) % 360) + 360) % 360) - 180;
/** Primero, lo que se usa en joyas y accesorios; después, el resto de las telas. */
const MATERIALES = ['metal', 'nacar', 'cristal', 'plastico', 'goma', 'cuero', 'charol', 'gamuza', 'terciopelo', 'saten', 'seda', 'punto'], TODOS = [...new Set([...MATERIALES, ...TELAS.keys()])].filter((k) => TELAS.has(k) && !['gasa', 'tul', 'encaje', 'vidrio'].includes(k)); /* las caladas no: acá no se ve a través */
interface Datos { f: FichaJoya; j: Joya; n: number; /** Las que hay puestas de este modelo. */ iguales: number[]; puestas: Puesta[]; alCambiar: (x: Partial<Joya>) => void; elegir: (n: number) => void; otra: () => void }
/** Color, material, tamaño y por encima de qué va una joya o un accesorio. */
export function EditorJoya({ f, j, n, iguales, puestas, alCambiar, elegir, otra }: Datos) {
  const [parte, setParte] = useState<'cuerpo' | 'detalle'>('cuerpo'), [todos, setTodos] = useState(false), det = parte === 'detalle' && !!f.detalle, l = todos ? TODOS : [...new Set([f.material, j.material, ...TODOS.slice(0, 7)])];
  return (<div className="editor">
    <div className="fila iguales" role="group" aria-label={E.cual}>{iguales.length > 1 && iguales.map((k, i) => <button key={k} aria-pressed={k === n} aria-label={`${f.nombre} n.º ${i + 1}`} onClick={() => elegir(k)}>{i + 1}</button>)}<button onClick={otra}>{E.otra}</button></div>
    {f.detalle && <div className="zonas partes" role="group" aria-label={textos.editor.partes}><button aria-pressed={!det} onClick={() => setParte('cuerpo')}>{E.cuerpo}</button><button aria-pressed={det} onClick={() => setParte('detalle')}>{f.detalle}</button></div>}
    <Colores key={parte} nombre={det ? `${f.nombre}, ${f.detalle}` : f.nombre} lista={[...new Set(det ? [f.color2, ...E.tintas] : [...f.colores, ...E.tintas.slice(0, 3)])]} valor={det ? j.color2 : j.color} alCambiar={(c) => alCambiar(det ? { color2: c } : { color: c })} />
    {!det && <><h3>{E.material}</h3><div className="zonas telas" role="group" aria-label={E.material}>{l.map((k) => <button key={k} aria-pressed={j.material === k} onClick={() => alCambiar({ material: k })}>{TELAS.get(k)!.nombre}</button>)}<button className="suave" aria-expanded={todos} onClick={() => setTodos(!todos)}>{todos ? textos.logos.menos : E.mas}</button></div></>}
    <Barra nombre={textos.tam} valor={Math.log2(j.tam)} min={Math.log2(TAM_JOYA[0])} max={Math.log2(TAM_JOYA[1])} inicial={0} paso={0.02} muestra={`${Math.round(j.tam * 100)} %`} alCambiar={(t) => alCambiar({ tam: 2 ** t })} />
    <Barra nombre={textos.editor.giro} valor={GRADOS(j.giro)} min={-180} max={180} inicial={0} paso={1} muestra={`${Math.round(GRADOS(j.giro))}°`} alCambiar={(giro) => alCambiar({ giro })} />
    {puestas.length > 0 && <label className="capa-joya">{E.capa}<select value={j.debajo === '*' || puestas.some((q) => q.id === j.debajo) ? j.debajo : ''} onChange={(e) => alCambiar({ debajo: e.target.value })}><option value="">{E.encima}</option>{[...puestas].reverse().map((q) => <option key={q.id} value={q.id}>{E.bajo.replace('{n}', PRENDAS.get(q.id)?.nombre ?? '')}</option>)}<option value="*">{E.piel}</option></select></label>}
    <label className="marca"><input type="checkbox" checked={j.par} onChange={(e) => alCambiar({ par: e.target.checked })} />{E.par}</label>
  </div>);
}
