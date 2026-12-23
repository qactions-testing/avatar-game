import { useEffect, useState } from 'react';
import { LISTA_FONDOS } from '../escena/fondos.ts';
import type { Personaje } from '../nucleo/estado.ts';
import { FLUIDEZ, useGustos } from '../nucleo/gustos.ts';
import { LISTA_POSES } from '../pose/poses.ts';
import { sonar } from '../nucleo/sonido.ts';
import textos from '../textos.json';
import { avisar } from './avisos.ts';
import { Colores } from './Color.tsx';

const T = textos.escena, LISOS = ['#ffffff', '#ffd6e4', '#cfe8f7', '#d8f0dc', '#fff0bf', '#d9cdf5', '#2b2326'];
const FORMAS = { vertical: [3, 4], historia: [9, 16], cuadrada: [1, 1] } as const, ALTOS = { normal: 2048, grande: 4096 } as const; type FormaFoto = keyof typeof FORMAS; type Tamano = keyof typeof ALTOS;
/** Las láminas tienen una miniatura al lado de la otra. */
const lugar = (i: number, cols: number, filas: number) => ({ backgroundPosition: `${((i % cols) / (cols - 1)) * 100}% ${(Math.floor(i / cols) / (filas - 1)) * 100}%` });
interface Datos { p: Personaje; cambiar: (p: Partial<Personaje>) => void; sinAire: () => boolean; sacar: (w: number, h: number, fondo: boolean, entera: boolean) => HTMLCanvasElement }
export function PanelEscena(d: Datos) {
  const [parte, setParte] = useState<keyof typeof T.partes>('fondo');
  return (<><div className="zonas tres" role="group" aria-label={T.que}>{(['fondo', 'pose', 'foto'] as const).map((k) => <button key={k} aria-pressed={parte === k} onClick={() => setParte(k)}>{T.partes[k]}</button>)}</div>
    {parte === 'fondo' ? <Fondo {...d} /> : parte === 'pose' ? <Pose {...d} /> : <Foto {...d} />}</>);
}
function Fondo({ p, cambiar }: Datos) {
  return (<>
    <h2>{T.liso}</h2><Colores nombre={T.liso} lista={LISOS} valor={p.fondo[0] === '#' ? p.fondo : ''} alCambiar={(fondo) => cambiar({ fondo })} />
    <h2>{T.lugares}</h2><div className="lugares" role="group" aria-label={T.lugares}><button aria-pressed={!p.fondo} onClick={() => cambiar({ fondo: '' })}><i className="estudio" />{T.estudio}</button>
      {LISTA_FONDOS.map((f, i) => <button key={f.id} aria-pressed={p.fondo === f.id} onClick={() => cambiar({ fondo: f.id })}><i style={lugar(i, 7, 5)} />{f.nombre}</button>)}</div>
  </>);
}
function Pose({ p, cambiar, sinAire }: Datos) {
  const { fluidez } = useGustos(), [justo, setJusto] = useState(sinAire); useEffect(() => { const r = setInterval(() => setJusto(sinAire()), 1000); return () => clearInterval(r); }, [sinAire]);
  return (<>
    <p>{T.poseAyuda}</p><div className="lugares poses" role="group" aria-label={T.poses}>{LISTA_POSES.map((x, i) => <button key={x.id} aria-pressed={p.pose === x.id} onClick={() => cambiar({ pose: x.id })}><i style={lugar(i, 5, 4)} />{x.nombre}</button>)}</div>
    <label className="fila"><input type="checkbox" checked={p.aire} onChange={(e) => cambiar({ aire: e.target.checked })} />{T.respira}</label>{p.aire && justo && <p className="nota" role="status">{T.respiraSola}</p>}
    <h2>{T.fluidez}</h2><div className="zonas" role="group" aria-label={T.fluidez}>{FLUIDEZ.map((f) => <button key={f} aria-pressed={fluidez === f} onClick={() => useGustos.setState({ fluidez: f })}>{T.fluideces[f]}</button>)}</div><p className="nota">{T.fluidezAyuda}</p>
  </>);
}
/** Botones de los que se elige uno. */
function Uno<K extends string>({ nombre, de, valor, elegir }: { nombre: string; de: Record<K, string>; valor: K; elegir: (k: K) => void }) { return <><h2>{nombre}</h2><div className="zonas" role="group" aria-label={nombre}>{(Object.keys(de) as K[]).map((k) => <button key={k} aria-pressed={valor === k} onClick={() => elegir(k)}>{de[k]}</button>)}</div></>; }
function Foto({ sacar }: Datos) {
  const [fondo, setFondo] = useState<'con' | 'sin'>('con'), [encuadre, setEncuadre] = useState<'entera' | 'vista'>('entera'), [forma, setForma] = useState<FormaFoto>('vertical'), [tam, setTam] = useState<Tamano>('normal'), [sacando, setSacando] = useState(false), [lista, setLista] = useState<{ url: string; archivo: File; w: number; h: number } | null>(null);
  useEffect(() => () => { if (lista) URL.revokeObjectURL(lista.url); }, [lista]);
  const h = ALTOS[tam], w = Math.round((h * FORMAS[forma][0]) / FORMAS[forma][1]), medida = (a: number, b: number) => T.medida.replace('{w}', String(a)).replace('{h}', String(b));
  // Primero se pinta «Sacando…» y recién después se ocupa el equipo
  const tomar = async () => {
    setSacando(true); await new Promise((f) => setTimeout(f, 60));
    try { const c = sacar(w, h, fondo === 'con', encuadre === 'entera'), b = await new Promise<Blob | null>((f) => c.toBlob(f, 'image/png')); c.width = 0; if (!b) throw new Error('Foto vacía'); sonar('foto'); setLista({ url: URL.createObjectURL(b), archivo: new File([b], `${T.archivo}-${Date.now()}.png`, { type: 'image/png' }), w, h }); } catch (e) { console.warn(e); avisar(T.falla); } setSacando(false);
  };
  const puede = !!lista && !!navigator.canShare?.({ files: [lista.archivo] });
  return (<>
    <Uno nombre={T.fondoFoto} de={{ con: T.con, sin: T.sin }} valor={fondo} elegir={setFondo} /><Uno nombre={T.encuadre} de={{ entera: T.entera, vista: T.vista }} valor={encuadre} elegir={setEncuadre} /><Uno nombre={T.forma} de={T.formas} valor={forma} elegir={setForma} /><Uno nombre={T.tamano} de={T.tamanos} valor={tam} elegir={setTam} />
    <p className="nota">{medida(w, h)}</p><div className="botonera"><button className="ancho fuerte" disabled={sacando} onClick={() => void tomar()}>{sacando ? T.sacando : T.sacar}</button></div>
    {lista && <section className="revelada" aria-label={T.lista}><img src={lista.url} alt={T.lista} /><p className="nota">{medida(lista.w, lista.h)}</p><div className="botonera"><a className="boton ancho" href={lista.url} download={lista.archivo.name}>{T.bajar}</a>{puede && <button className="ancho" onClick={() => void navigator.share({ files: [lista.archivo] }).catch(() => undefined)}>{T.compartir}</button>}</div></section>}
  </>);
}
