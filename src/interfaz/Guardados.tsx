import { useCallback, useEffect, useRef, useState } from 'react';
import { anotar, borrar, cosmetica, exportar, importar, listar, nuevoId, type Guardado } from '../nucleo/biblioteca.ts';
import { INICIAL, ponerse, validar, validarPuestas } from '../nucleo/estado.ts';
import { nuevoPaso, useJuego } from '../nucleo/juego.ts';
import textos from '../textos.json';
import { avisar, confirmar } from './avisos.ts';

const T = textos.guardados, poner = (s: string, n: string | number) => s.replace('{n}', String(n));
/** Biblioteca de personajes y looks. Un look es la ropa puesta y se le pone a cualquier personaje. */
export function Guardados({ foto }: { foto: () => string }) {
  const [tipo, setTipo] = useState<Guardado['tipo']>('personaje'), [lista, setLista] = useState<Guardado[] | null>(null), [nombre, setNombre] = useState(''), [abierta, setAbierta] = useState<string | null>(null), archivo = useRef<HTMLInputElement>(null);
  const { editar, abrir, abierto } = useJuego(), falla = useCallback((e: unknown) => { console.warn(e); avisar(T.falla); }, []);
  const leer = useCallback(() => listar().then(setLista).catch((e: unknown) => { setLista([]); falla(e); }), [falla]); useEffect(() => { void leer(); }, [leer]);
  /** Hace algo en el álbum, lo vuelve a leer y avisa. */
  const hacer = (f: () => Promise<string | void>, aviso = '') => void f().then(async (propio) => { await leer(); avisar(propio ?? aviso); }).catch(falla);
  const l = (lista ?? []).filter((g) => g.tipo === tipo), actual = tipo === 'personaje' ? l.find((g) => g.id === abierto) : undefined;
  const nuevo = (): Guardado => { const { p } = useJuego.getState(), b = { id: nuevoId(), nombre: nombre.trim() || `${T.uno[tipo]} ${l.length + 1}`, foto: foto(), fecha: Date.now() }; return tipo === 'personaje' ? { ...b, tipo, datos: p } : { ...b, tipo, datos: { puestas: p.puestas, joyas: p.joyas, maquillaje: p.maquillaje, unas: p.unas } }; };
  const guardarNuevo = () => { const g = nuevo(); hacer(async () => { await anotar([g]); if (g.tipo === 'personaje') abrir(g.id); setNombre(''); }, poner(T.guardado, g.nombre)); };
  const usar = (g: Guardado) => { nuevoPaso(); const puestas = validarPuestas(g.datos.puestas), faltan = g.datos.puestas.length - puestas.length; if (g.tipo === 'personaje') { editar(() => validar({ ...g.datos, puestas }) ?? INICIAL); abrir(g.id); useJuego.getState().fijar({ candados: g.datos.candados }); } else editar({ puestas, ...(g.datos.joyas && { joyas: ponerse(g.datos.joyas) }), ...cosmetica(g.datos) }); avisar(faltan ? poner(T.faltan, faltan) : poner(T.puesto, g.nombre)); };
  const bajar = (q: Guardado[], n: string) => { const u = URL.createObjectURL(new Blob([exportar(q)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `${n.normalize('NFD').replace(/[^\w -]/g, '').trim() || 'avatar'}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const subir = (fs: File[]) => hacer(async () => { const r = (await Promise.all(fs.map((f) => f.text()))).map(importar), b = r.flatMap((x) => x.buenos), m = r.reduce((s, x) => s + x.malos, 0); if (b.length) await anotar(b); if (b[0]) setTipo(b[0].tipo); return poner(T.importados, b.length) + (m ? ` ${poner(T.malos, m)}` : ''); });
  return (<>
    <div className="zonas" role="group" aria-label={T.que}>{(['personaje', 'look'] as const).map((t) => <button key={t} aria-pressed={tipo === t} onClick={() => { setTipo(t); setAbierta(null); }}>{T.varios[t]}</button>)}</div>
    <p>{T.ayuda[tipo]}</p>
    {actual && <div className="botonera"><button className="ancho fuerte" onClick={() => hacer(() => anotar([{ ...nuevo(), id: actual.id, nombre: actual.nombre } as Guardado]), poner(T.guardado, actual.nombre))}>{poner(T.actualizar, actual.nombre)}</button></div>}
    <form className="fila nuevo" onSubmit={(e) => { e.preventDefault(); guardarNuevo(); }}><input type="text" maxLength={40} aria-label={T.nombre} placeholder={T.nombre} value={nombre} onChange={(e) => setNombre(e.target.value)} /><button className={actual ? '' : 'fuerte'}>{T.guardar}</button></form>
    {lista && !l.length && <p className="vacio">{T.nada[tipo]}</p>}
    <ul className="fichas">{l.map((g) => <li key={g.id}>
      <button className="foto" aria-label={`${T.usar[g.tipo]}: ${g.nombre}`} aria-pressed={g.id === abierto} onClick={() => usar(g)}>{g.foto && <img src={g.foto} alt="" />}<span>{g.nombre}</span></button>
      <button className="mas" aria-expanded={abierta === g.id} aria-label={`${T.opciones}: ${g.nombre}`} onClick={() => setAbierta(abierta === g.id ? null : g.id)}>⋯</button>
      {abierta === g.id && <div className="opciones"><input type="text" maxLength={40} aria-label={`${T.nombre}: ${g.nombre}`} defaultValue={g.nombre} onBlur={(e) => { const n = e.target.value.trim(); if (n && n !== g.nombre) hacer(() => anotar([{ ...g, nombre: n }]), poner(T.guardado, n)); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        <button onClick={() => hacer(() => anotar([{ ...g, id: nuevoId(), nombre: `${g.nombre} ${T.copia}`.slice(0, 40), fecha: Date.now() }]), T.duplicado)}>{T.duplicar}</button><button onClick={() => bajar([g], g.nombre)}>{T.exportar}</button>
        <button onClick={() => void confirmar(poner(T.borrarP, g.nombre), T.borrar).then((ok) => { if (ok) hacer(async () => { await borrar(g.id); if (abierto === g.id) abrir(null); }, T.borrado); })}>{T.borrar}</button></div>}
    </li>)}</ul>
    <input ref={archivo} type="file" accept=".json,application/json" multiple hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) subir(f); }} />
    <div className="botonera"><button onClick={() => archivo.current?.click()}>{T.importar}</button><button disabled={!lista?.length} onClick={() => bajar(lista!, T.copiaTodo)}>{T.exportarTodo}</button>
      <button className="ancho" onClick={() => void confirmar(T.ceroP, T.cero).then((ok) => { if (ok) { nuevoPaso(); editar(() => INICIAL); useJuego.getState().fijar({ candados: [] }); abrir(null); } })}>{T.cero}</button></div>
  </>);
}
