import { useState, type CSSProperties, type PointerEvent as PE } from 'react';
import { useGustos } from '../nucleo/gustos.ts';
import type { Puesta } from '../prendas/prenda.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { PRENDAS } from '../prendas/vestir.ts';
import { Capas, EditorPrenda } from './EditorPrenda.tsx';
import { Icono } from './Iconos.tsx';

const catalogo = [...PRENDAS.values()], T = textos.ropero, TIPOS = Object.keys(T.tipos) as (keyof typeof T.tipos)[], llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
interface Datos { puestas: Puesta[]; elegida: string | null; tomar: (id: string) => (e: PE) => void; tocar: (id: string) => void; cambiar: (id: string, x: Partial<Puesta>) => void; mudar: (id: string, paso: number) => void; quitar: (id: string) => void; sacarTodo: () => void; cerrar: () => void }
/** Ropero abierto por estantes. Cada prenda se arrastra al personaje o se toca para ponerla en su lugar. */
export function Ropero(d: Datos) {
  const [busca, setBusca] = useState(''), [filtro, setFiltro] = useState('todo'), { prendas: favoritas, prenda: favorita, iman, guia } = useGustos(), q = llano(busca.trim());
  const pasa = (f: (typeof catalogo)[number]) => (filtro === 'todo' || filtro === f.tipo || (filtro === 'puestas' && d.puestas.some((k) => k.id === f.id)) || (filtro === 'favoritas' && favoritas.includes(f.id))) && q.split(/\s+/).every((w) => llano([f.nombre, ...f.etiquetas].join(' ')).includes(w));
  const l = catalogo.filter(pasa), f = catalogo.find((k) => k.id === d.elegida), puesta = d.puestas.find((k) => k.id === d.elegida);
  return (<>
    <input type="search" className="buscar" aria-label={T.buscar} placeholder={T.buscar} value={busca} onChange={(e) => setBusca(e.target.value)} />
    <div className="zonas tira" role="group" aria-label={T.filtros}>{['todo', ...TIPOS, 'puestas', 'favoritas'].map((k) => <button key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{k in T.tipos ? T.tipos[k as 'arriba'] : T[k as 'todo']}</button>)}</div>
    <div className="ropero">{(['exterior', 'interior', 'calzado'] as const).map((capa) => { const e = l.filter((k) => k.capa === capa); return e.length > 0 && <section key={capa} className={`estante ${capa}`}><h2>{textos.capas[capa]}</h2><div className="barral">{e.map((k) => { const p = d.puestas.find((x) => x.id === k.id); return (
      <div key={k.id} className="prenda" data-id={k.id}><button className="percha" aria-pressed={!!p} onPointerDown={p ? undefined : d.tomar(k.id)} onClick={() => d.tocar(k.id)} onContextMenu={(ev) => ev.preventDefault()}><img src={`/f3/ropero_${k.id}.webp`} alt="" draggable={false} /><span>{k.nombre}</span>{p && <small style={{ '--c': p.color } as CSSProperties}>{textos.puesta}</small>}</button></div>); })}</div></section>; })}
      {!l.length && <p className="vacio">{T.nada}</p>}</div>
    {f && puesta && <section className="ficha" aria-label={f.nombre}><div className="titulo"><h2>{f.nombre}</h2><button onClick={() => d.quitar(f.id)}>{T.sacar}</button><button className="redondo" aria-label={`${T.favorita}: ${f.nombre}`} title={T.favorita} aria-pressed={favoritas.includes(f.id)} onClick={() => favorita(f.id)}><Icono de="estrella" lleno={favoritas.includes(f.id)} /></button><button className="fuerte" onClick={d.cerrar}>{T.listo}</button></div><EditorPrenda key={f.id} f={f} puestas={d.puestas} q={puesta} alCambiar={(x) => d.cambiar(f.id, x)} /></section>}
    <Capas puestas={d.puestas} tocar={d.tocar} mudar={d.mudar} />
    <p>{textos.ropaAyuda}</p>
    <label className="marca"><input type="checkbox" checked={iman} onChange={(e) => useGustos.setState({ iman: e.target.checked })} />{textos.iman}</label>
    <label className="marca"><input type="checkbox" checked={guia} onChange={(e) => useGustos.setState({ guia: e.target.checked })} />{textos.guia.opcion}</label>
    <div className="botonera"><button className="ancho" disabled={!d.puestas.length} onClick={() => void confirmar(T.sacarTodoP, T.sacarTodo).then((ok) => { if (ok) d.sacarTodo(); })}>{T.sacarTodo}</button></div>
  </>);
}
