import { useState, useSyncExternalStore, type CSSProperties, type PointerEvent as PE } from 'react';
import { useGustos } from '../nucleo/gustos.ts';
import type { Puesta } from '../prendas/prenda.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { PRENDAS } from '../prendas/vestir.ts';
import { Capas, EditorPrenda } from './EditorPrenda.tsx';
import { Icono } from './Iconos.tsx';
import { Importador, type Probador } from './Importador.tsx';
import type { AyudaLogos } from './LogosPrenda.tsx';
import { decada, FICTICIAS } from '../marcas/marcas.ts';
import { AJENAS, escuchar, MATERIAL, PRUEBA, versionMaterial } from '../marcas/material.ts';
import type { FichaPrenda } from '../prendas/vestir.ts';

const marcaDe = (f: FichaPrenda) => FICTICIAS.get(f.marca ?? '')?.nombre ?? f.marca ?? '', modeloDe = (f: FichaPrenda) => f.modelo ?? (f.propia ? f.nombre : ''), fotoDe = (id: string) => (AJENAS.has(id) ? AJENAS.get(id)!.foto : `/f3/ropero_${id}.webp`);
const juntos = <X,>(l: X[]) => [...new Set(l)].filter((x) => x !== '' && x !== null) as NonNullable<X>[];

const T = textos.ropero, TIPOS = Object.keys(T.tipos) as (keyof typeof T.tipos)[], llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
interface Datos { puestas: Puesta[]; elegida: string | null; tomar: (id: string) => (e: PE) => void; tocar: (id: string) => void; cambiar: (id: string, x: Partial<Puesta>) => void; mudar: (id: string, paso: number) => void; quitar: (id: string) => void; sacarTodo: () => void; cerrar: () => void; logos: Omit<AyudaLogos, 'cargar'>; probador: Probador; ponerLogo: (prenda: string, logo: string) => void }
/** Ropero abierto por estantes. Cada prenda se arrastra al personaje o se toca para ponerla en su lugar. */
export function Ropero(d: Datos) {
  useSyncExternalStore(escuchar, versionMaterial); const catalogo = [...PRENDAS.values()].filter((f) => f.id !== PRUEBA), [cargando, setCargando] = useState<{ para: string | null } | null>(null), [marca, setMarca] = useState(''), [modelo, setModelo] = useState(''), [epoca, setEpoca] = useState('');
  const [busca, setBusca] = useState(''), [filtro, setFiltro] = useState('todo'), { prendas: favoritas, prenda: favorita, iman, guia } = useGustos(), q = llano(busca.trim());
  const pasa = (f: FichaPrenda) => (!marca || marcaDe(f) === marca) && (!modelo || modeloDe(f) === modelo) && (!epoca || decada(f.anio) === Number(epoca)) && (filtro === 'todo' || filtro === f.tipo || (filtro === 'puestas' && d.puestas.some((k) => k.id === f.id)) || (filtro === 'favoritas' && favoritas.includes(f.id))) && q.split(/\s+/).every((w) => llano([f.nombre, marcaDe(f), modeloDe(f), ...f.etiquetas].join(' ')).includes(w));
  const l = catalogo.filter(pasa), f = catalogo.find((k) => k.id === d.elegida), puesta = d.puestas.find((k) => k.id === d.elegida);
  // Cada lista ofrece solo lo que existe con lo ya elegido en las otras
  const con = (x: { marca?: string; epoca?: string }) => catalogo.filter((k) => (!x.marca || marcaDe(k) === x.marca) && (!x.epoca || decada(k.anio) === Number(x.epoca))), marcas = juntos(con({ epoca }).map(marcaDe)).sort((a, b) => a.localeCompare(b)), modelos = juntos(con({ marca, epoca }).map(modeloDe)).sort((a, b) => a.localeCompare(b)), epocas = juntos(con({ marca }).map((k) => decada(k.anio))).sort((a, b) => a - b);
  const lista = (n: string, v: string, todo: string, l: [string, string][], poner: (v: string) => void) => <label>{n}<select value={v} onChange={(e) => poner(e.target.value)}><option value="">{todo}</option>{l.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>;
  if (cargando) return <Importador probador={d.probador} alLogo={cargando.para ? (logo) => d.ponerLogo(cargando.para!, logo) : null} cerrar={() => setCargando(null)} />;
  return (<>
    <input type="search" className="buscar" aria-label={T.buscar} placeholder={T.buscar} value={busca} onChange={(e) => setBusca(e.target.value)} />
    <div className="zonas tira" role="group" aria-label={T.filtros}>{['todo', ...TIPOS, 'puestas', 'favoritas'].map((k) => <button key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{k in T.tipos ? T.tipos[k as 'arriba'] : T[k as 'todo']}</button>)}</div>
    <div className="listas" role="group" aria-label={T.filtros2}>{lista(T.marca, marca, T.todas, marcas.map((m) => [m, m]), (m) => { setMarca(m); setModelo(''); })}{lista(T.modelo, modelo, T.todos, modelos.map((m) => [m, m]), setModelo)}{lista(T.decada, epoca, T.todas, epocas.map((x) => [String(x), T.decadaDe.replace('{n}', x >= 2000 ? String(x) : String(x % 100))]), (x) => { setEpoca(x); setModelo(''); })}</div>
    {(marca || modelo || epoca) && <button className="limpiar" onClick={() => { setMarca(''); setModelo(''); setEpoca(''); }}>{T.limpiar}</button>}
    <div className="ropero">{(['exterior', 'interior', 'calzado'] as const).map((capa) => { const e = l.filter((k) => k.capa === capa); return e.length > 0 && <section key={capa} className={`estante ${capa}`}><h2>{textos.capas[capa]}</h2><div className="barral">{e.map((k) => { const p = d.puestas.find((x) => x.id === k.id); return (
      <div key={k.id} className="prenda" data-id={k.id}><button className="percha" aria-pressed={!!p} onPointerDown={p ? undefined : d.tomar(k.id)} onClick={() => d.tocar(k.id)} onContextMenu={(ev) => ev.preventDefault()}><img src={fotoDe(k.id)} alt="" draggable={false} /><span>{k.nombre}</span>{p && <small style={{ '--c': p.color } as CSSProperties}>{textos.puesta}</small>}</button></div>); })}</div></section>; })}
      {!l.length && <p className="vacio">{T.nada}</p>}</div>
    {f && puesta && <section className="ficha" aria-label={f.nombre}><div className="titulo"><h2>{f.nombre}</h2><button onClick={() => d.quitar(f.id)}>{T.sacar}</button><button className="redondo" aria-label={`${T.favorita}: ${f.nombre}`} title={T.favorita} aria-pressed={favoritas.includes(f.id)} onClick={() => favorita(f.id)}><Icono de="estrella" lleno={favoritas.includes(f.id)} /></button><button className="fuerte" onClick={d.cerrar}>{T.listo}</button></div>{(f.marca || f.anio) && <p className="de">{[marcaDe(f), f.modelo, f.anio, MATERIAL.has(f.id) && textos.importar.licencias[MATERIAL.get(f.id)!.ficha.licencia]].filter(Boolean).join(' · ')}</p>}<EditorPrenda key={f.id} f={f} logos={{ ...d.logos, cargar: () => setCargando({ para: f.id }) }} puestas={d.puestas} q={puesta} alCambiar={(x) => d.cambiar(f.id, x)} /></section>}
    <Capas puestas={d.puestas} tocar={d.tocar} mudar={d.mudar} />
    <div className="botonera"><button className="ancho" onClick={() => setCargando({ para: null })}>{T.propio}</button></div>
    <p>{textos.ropaAyuda}</p>
    <label className="marca"><input type="checkbox" checked={iman} onChange={(e) => useGustos.setState({ iman: e.target.checked })} />{textos.iman}</label>
    <label className="marca"><input type="checkbox" checked={guia} onChange={(e) => useGustos.setState({ guia: e.target.checked })} />{textos.guia.opcion}</label>
    <div className="botonera"><button className="ancho" disabled={!d.puestas.length} onClick={() => void confirmar(T.sacarTodoP, T.sacarTodo).then((ok) => { if (ok) d.sacarTodo(); })}>{T.sacarTodo}</button></div>
  </>);
}
