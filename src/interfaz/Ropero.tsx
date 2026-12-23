import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as PE } from 'react';
import { useGustos } from '../nucleo/gustos.ts';
import type { Puesta } from '../prendas/prenda.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { buscado, FAMILIAS, familia, MUESTRAS, type Familia } from '../prendas/colores.ts';
import { PRENDAS, TELAS } from '../prendas/vestir.ts';
import { Capas, EditorPrenda } from './EditorPrenda.tsx';
import { Icono } from './Iconos.tsx';
import { Importador, type Probador } from './Importador.tsx';
import type { AyudaLogos } from './LogosPrenda.tsx';
import { JOYAS, type FichaJoya, type Joya } from '../joyas/joyas.ts';
import { EditorJoya } from './EditorJoya.tsx';
import { decada, FICTICIAS } from '../marcas/marcas.ts';
import { AJENAS, escuchar, MATERIAL, PRUEBA, versionMaterial } from '../marcas/material.ts';
import type { FichaPrenda } from '../prendas/vestir.ts';

/** En el ropero, una prenda y una joya se buscan y se eligen igual. */
type Ficha = FichaPrenda | FichaJoya; const esJoya = (f: Ficha): f is FichaJoya => 'modo' in f;
const marcaDe = (f: Ficha) => FICTICIAS.get(f.marca ?? '')?.nombre ?? f.marca ?? '', modeloDe = (f: Ficha) => f.modelo ?? (!esJoya(f) && f.propia ? f.nombre : ''), fotoDe = (id: string) => (AJENAS.has(id) ? AJENAS.get(id)!.foto : `/f3/ropero_${id}.webp`);
const juntos = <X,>(l: X[]) => [...new Set(l)].filter((x) => x !== '' && x !== null) as NonNullable<X>[];

const T = textos.ropero, TIPOS = Object.keys(T.tipos) as (keyof typeof T.tipos)[], llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
interface Datos { joyas: Joya[]; joya: number | null; elegirJoya: (n: number) => void; sumarJoya: (id: string) => void; cambiarJoya: (n: number, x: Partial<Joya>) => void; quitarJoya: (n: number) => void; puestas: Puesta[]; elegida: string | null; tomar: (id: string) => (e: PE) => void; /** Está por elegirse: se prepara antes del toque. */ adelantar: (id: string) => void; tocar: (id: string) => void; cambiar: (id: string, x: Partial<Puesta>) => void; mudar: (id: string, paso: number) => void; quitar: (id: string) => void; sacarTodo: () => void; cerrar: () => void; logos: Omit<AyudaLogos, 'cargar'>; probador: Probador; ponerLogo: (prenda: string, logo: string) => void }
/** Cuántas se dibujan de entrada en cada estante; el resto aparece al llegar al final. */
const TANDA = 60, FILTROS = { marca: '', modelo: '', epoca: '', ocasion: '', color: '', tela: '' };
function Seguir({ mas }: { mas: () => void }) {
  const r = useRef<HTMLButtonElement>(null), m = useRef(mas); m.current = mas;
  useEffect(() => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) m.current(); }, { rootMargin: '300px' }); o.observe(r.current!); return () => o.disconnect(); }, []);
  return <button ref={r} className="seguir" onClick={mas}>{T.verMas}</button>;
}
/** Ropero abierto por estantes. Cada prenda se arrastra al personaje o se toca para ponerla en su lugar. */
export function Ropero(d: Datos) {
  useSyncExternalStore(escuchar, versionMaterial); const catalogo: Ficha[] = [...[...PRENDAS.values()].filter((f) => f.id !== PRUEBA), ...JOYAS.values()], [cargando, setCargando] = useState<{ para: string | null } | null>(null), [F, setF] = useState(FILTROS), { marca, modelo, epoca, ocasion, color, tela } = F, poner = (x: Partial<typeof FILTROS>) => { setF((a) => ({ ...a, ...x })); setHasta({}); };
  const [abierto, setAbierto] = useState(() => matchMedia('(min-width: 701px) and (min-height: 521px)').matches), [hasta, setHasta] = useState<Record<string, number>>({}); useEffect(() => { buscado.color = color as Familia | ''; return () => { buscado.color = ''; }; }, [color]);
  const [busca, setBusca] = useState(''), [filtro, setFiltro] = useState('todo'), { prendas: favoritas, prenda: favorita, iman, guia } = useGustos(), q = llano(busca.trim());
  const rasgos = (f: Ficha, x: typeof FILTROS) => (!x.marca || marcaDe(f) === x.marca) && (!x.modelo || modeloDe(f) === x.modelo) && (!x.epoca || decada(f.anio) === Number(x.epoca)) && (!x.ocasion || !!f.ocasiones?.includes(x.ocasion)) && (!x.color || f.colores.some((c) => familia(c) === x.color)) && (!x.tela || f.material === x.tela);
  const lleva = (id: string) => d.puestas.find((k) => k.id === id) ?? d.joyas.find((k) => k.id === id), pasa = (f: Ficha) => rasgos(f, F) && (filtro === 'todo' || filtro === f.tipo || (filtro === 'puestas' && !!lleva(f.id)) || (filtro === 'favoritas' && favoritas.includes(f.id))) && q.split(/\s+/).every((w) => llano([f.nombre, marcaDe(f), modeloDe(f), ...f.etiquetas].join(' ')).includes(w));
  const l = catalogo.filter(pasa), f = PRENDAS.get(d.elegida ?? ''), j = d.joya === null ? undefined : d.joyas[d.joya], fj = j && JOYAS.get(j.id), puesta = d.puestas.find((k) => k.id === d.elegida);
  // Cada lista ofrece solo lo que existe con lo ya elegido en las otras
  const con = (k: keyof typeof FILTROS) => catalogo.filter((f) => rasgos(f, { ...F, modelo: '', [k]: '' })), marcas = juntos(con('marca').map(marcaDe)).sort((a, b) => a.localeCompare(b)), modelos = juntos(con('modelo').map(modeloDe)).sort((a, b) => a.localeCompare(b)), epocas = juntos(con('epoca').map((k) => decada(k.anio))).sort((a, b) => a - b);
  const hayO = new Set(con('ocasion').flatMap((k) => k.ocasiones ?? [])), hayC = new Set(con('color').flatMap((k) => k.colores.map(familia))), telas = juntos(con('tela').map((k) => k.material)).map((k): [string, string] => [k, TELAS.get(k)?.nombre ?? k]).sort((a, b) => a[1].localeCompare(b[1])), activos = Object.values(F).filter(Boolean).length;
  const lista = (n: string, v: string, todo: string, l: [string, string][], poner: (v: string) => void) => <label>{n}<select value={v} onChange={(e) => poner(e.target.value)}><option value="">{todo}</option>{l.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>;
  if (cargando) return <Importador probador={d.probador} alLogo={cargando.para ? (logo) => d.ponerLogo(cargando.para!, logo) : null} cerrar={() => setCargando(null)} />;
  return (<>
    <button className="saltar" onClick={(e) => e.currentTarget.parentElement?.querySelector<HTMLElement>('.prenda button')?.focus()}>{T.saltar}</button>
    <div className="busqueda"><input type="search" className="buscar" aria-label={T.buscar} placeholder={T.buscar} value={busca} onChange={(e) => { setBusca(e.target.value); setHasta({}); }} /><button aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>{T.masFiltros}{activos > 0 && ` (${activos})`}</button></div>
    <div className="zonas tira" role="group" aria-label={T.filtros}>{['todo', ...TIPOS, 'puestas', 'favoritas'].map((k) => <button key={k} aria-pressed={filtro === k} onClick={() => { setFiltro(k); setHasta({}); }}>{k in T.tipos ? T.tipos[k as 'arriba'] : T[k as 'todo']}</button>)}</div>
    {abierto && <><div className="listas" role="group" aria-label={T.filtros2}>{lista(T.ocasion, ocasion, T.todas, (Object.keys(T.ocasiones) as (keyof typeof T.ocasiones)[]).filter((k) => hayO.has(k)).map((k) => [k, T.ocasiones[k]]), (x) => poner({ ocasion: x, modelo: '' }))}{lista(T.decada, epoca, T.todas, epocas.map((x) => [String(x), T.decadaDe.replace('{n}', x >= 2000 ? String(x) : String(x % 100))]), (x) => poner({ epoca: x, modelo: '' }))}{lista(T.tela, tela, T.todas, telas, (x) => poner({ tela: x, modelo: '' }))}{lista(T.marca, marca, T.todas, marcas.map((m) => [m, m]), (m) => poner({ marca: m, modelo: '' }))}{lista(T.modelo, modelo, T.todos, modelos.map((m) => [m, m]), (x) => poner({ modelo: x }))}</div>
    <div className="tintas" role="group" aria-label={T.color}>{FAMILIAS.map((k) => <button key={k} aria-pressed={color === k} aria-label={T.colores[k]} title={T.colores[k]} disabled={!hayC.has(k) && color !== k} style={{ '--c': MUESTRAS[k] } as CSSProperties} onClick={() => poner({ color: color === k ? '' : k, modelo: '' })} />)}</div></>}
    <p className="cuantas" role="status" data-total={l.length}>{T.cuantas.replace('{n}', String(l.length))}</p>
    {activos > 0 && <button className="limpiar" onClick={() => poner(FILTROS)}>{T.limpiar}</button>}
    <div className="ropero">{(['exterior', 'interior', 'calzado', 'accesorio'] as const).map((capa) => { const e = l.filter((k) => (esJoya(k) ? 'accesorio' : k.capa) === capa); return e.length > 0 && <section key={capa} className={`estante ${capa}`}><h2>{textos.capas[capa]}</h2><div className="barral">{e.slice(0, hasta[capa] ?? TANDA).map((k) => { const p = lleva(k.id); return (
      <div key={k.id} className="prenda" data-id={k.id}><button className="percha" aria-pressed={!!p} onPointerEnter={p ? undefined : () => d.adelantar(k.id)} onFocus={p ? undefined : () => d.adelantar(k.id)} onPointerDown={p ? undefined : d.tomar(k.id)} onClick={() => d.tocar(k.id)} onContextMenu={(ev) => ev.preventDefault()}><img src={fotoDe(k.id)} alt="" loading="lazy" decoding="async" draggable={false} /><span>{k.nombre}</span>{p && <small style={{ '--c': p.color } as CSSProperties}>{textos.puesta}</small>}</button></div>); })}</div>{e.length > (hasta[capa] ?? TANDA) && <Seguir key={hasta[capa] ?? 0} mas={() => setHasta((a) => ({ ...a, [capa]: (a[capa] ?? TANDA) + TANDA }))} />}</section>; })}
      {!l.length && <p className="vacio">{T.nada}</p>}</div>
    {f && puesta && <section className="ficha" aria-label={f.nombre}><div className="titulo"><h2>{f.nombre}</h2><button onClick={() => d.quitar(f.id)}>{T.sacar}</button><button className="redondo" aria-label={`${T.favorita}: ${f.nombre}`} title={T.favorita} aria-pressed={favoritas.includes(f.id)} onClick={() => favorita(f.id)}><Icono de="estrella" lleno={favoritas.includes(f.id)} /></button><button className="fuerte" onClick={d.cerrar}>{T.listo}</button></div>{(f.marca || f.anio) && <p className="de">{[marcaDe(f), f.modelo, f.anio, MATERIAL.has(f.id) && textos.importar.licencias[MATERIAL.get(f.id)!.ficha.licencia]].filter(Boolean).join(' · ')}</p>}<EditorPrenda key={f.id} f={f} logos={{ ...d.logos, cargar: () => setCargando({ para: f.id }) }} puestas={d.puestas} q={puesta} alCambiar={(x) => d.cambiar(f.id, x)} /></section>}
    {j && fj && <section className="ficha" aria-label={fj.nombre}><div className="titulo"><h2>{fj.nombre}</h2><button onClick={() => d.quitarJoya(d.joya!)}>{T.sacar}</button><button className="redondo" aria-label={`${T.favorita}: ${fj.nombre}`} title={T.favorita} aria-pressed={favoritas.includes(fj.id)} onClick={() => favorita(fj.id)}><Icono de="estrella" lleno={favoritas.includes(fj.id)} /></button><button className="fuerte" onClick={d.cerrar}>{T.listo}</button></div><p className="de">{[marcaDe(fj), fj.modelo, fj.anio].join(' · ')}</p><EditorJoya key={fj.id} f={fj} j={j} n={d.joya!} iguales={d.joyas.flatMap((k, i) => (k.id === fj.id ? [i] : []))} puestas={d.puestas} alCambiar={(x) => d.cambiarJoya(d.joya!, x)} elegir={d.elegirJoya} otra={() => d.sumarJoya(fj.id)} /></section>}
    <Capas puestas={d.puestas} tocar={d.tocar} mudar={d.mudar} />
    <div className="botonera"><button className="ancho" onClick={() => setCargando({ para: null })}>{T.propio}</button></div>
    <p>{textos.ropaAyuda}</p>
    <label className="marca"><input type="checkbox" checked={iman} onChange={(e) => useGustos.setState({ iman: e.target.checked })} />{textos.iman}</label>
    <label className="marca"><input type="checkbox" checked={guia} onChange={(e) => useGustos.setState({ guia: e.target.checked })} />{textos.guia.opcion}</label>
    <div className="botonera"><button className="ancho" disabled={!d.puestas.length && !d.joyas.length} onClick={() => void confirmar(T.sacarTodoP, T.sacarTodo).then((ok) => { if (ok) d.sacarTodo(); })}>{T.sacarTodo}</button></div>
  </>);
}
