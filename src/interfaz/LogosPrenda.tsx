import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { lugaresDe, type Lugar } from '../marcas/calco.ts';
import { FICTICIAS, LOGOS } from '../marcas/marcas.ts';
import { escuchar, versionMaterial } from '../marcas/material.ts';
import { ACABADOS, LOGOS_MAX, type Logo } from '../prendas/prenda.ts';
import type { FichaPrenda } from '../prendas/vestir.ts';
import { fotoLogo } from '../render/logos.ts';
import textos from '../textos.json';
import { Barra } from './Barra.tsx';
import { Color, Colores } from './Color.tsx';

const T = textos.logos, TAM: Record<Lugar, number> = { pecho: 0.2, pechoIzq: 0.075, espalda: 0.26, manga: 0.075, cintura: 0.06, muslo: 0.11, bolsillo: 0.08, costado: 0.055 };
export interface AyudaLogos { elegido: number | null; elegir: (n: number | null) => void; lugar: (id: string, l: Lugar) => Pick<Logo, 'tri' | 'a' | 'b'> | null; cargar: () => void }
const foto = new Map<string, string>(), fotoDe = (id: string) => { const d = LOGOS.get(id); if (!d) return ''; let f = foto.get(id); if (!f) foto.set(id, (f = fotoLogo(d))); return f; };
/** Logos y texturas de una prenda: elegirlos, ubicarlos y darles terminación. */
export function LogosPrenda({ f, logos, ayuda, alCambiar }: { f: FichaPrenda; logos: Logo[]; ayuda: AyudaLogos; alCambiar: (l: Logo[]) => void }) {
  const v = useSyncExternalStore(escuchar, versionMaterial), [todas, setTodas] = useState(false), n = ayuda.elegido, l = n === null ? undefined : logos[n], lugares = lugaresDe(f.tipo, f.corte), cambiar = (x: Partial<Logo>) => alCambiar(logos.map((k, i) => (i === n ? { ...k, ...x } : k)));
  const { propios, suyo, otros } = useMemo(() => { const a = [...LOGOS.values()], s = f.marca && FICTICIAS.has(f.marca) ? `fic:${f.marca}` : ''; return { propios: a.filter((k) => !k.id.startsWith('fic:') || k.id === s).sort((x, y) => Number(y.id === s) - Number(x.id === s)), suyo: s, otros: a.filter((k) => k.id.startsWith('fic:') && k.id !== s) }; }, [v, f.marca]);
  useEffect(() => { if (n === null && logos.length) ayuda.elegir(logos.length - 1); }, []);
  const agregar = (id: string) => { const d = LOGOS.get(id)!; if (l) { cambiar({ id, repite: !!d.continuo }); return; } if (logos.length >= LOGOS_MAX) return; const g = lugares[Math.min(logos.length, lugares.length - 1)], donde = ayuda.lugar(f.id, g); if (!donde) return; alCambiar([...logos, { id, ...donde, tam: d.continuo ? 0.2 : TAM[g], giro: 0, acabado: 'estampado', tinta: null, fondo: '#ffffff', repite: !!d.continuo }]); ayuda.elegir(logos.length); };
  const boton = (id: string) => { const d = LOGOS.get(id)!; return <button key={id} aria-pressed={l?.id === id} aria-label={d.nombre} title={d.nombre} onClick={() => agregar(id)}><img src={fotoDe(id)} alt="" draggable={false} /></button>; };
  return (<>
    <div className="fila logos-puestos" role="group" aria-label={T.puestos}>{logos.map((k, i) => { const d = LOGOS.get(k.id); return <button key={i} aria-pressed={i === n} aria-label={`${T.logo} ${i + 1}: ${d?.nombre ?? T.falta}`} onClick={() => ayuda.elegir(i)}>{d ? <img src={fotoDe(k.id)} alt="" /> : '?'}</button>; })}
      {logos.length < LOGOS_MAX && <button aria-pressed={n === null} onClick={() => ayuda.elegir(null)}>{T.otro}</button>}</div>
    {l && !LOGOS.has(l.id) && <p className="nota">{T.faltaAyuda}</p>}
    <p>{l ? T.cambiar : T.elegir}</p>
    <div className="estampas logos" role="group" aria-label={T.disponibles}>{propios.map((k) => boton(k.id))}{(todas || !suyo) && otros.map((k) => boton(k.id))}</div>
    <div className="zonas">{suyo && <button aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? T.menos : T.mas}</button>}<button onClick={ayuda.cargar}>{T.cargar}</button></div>
    {l && <>
      {!l.repite && <><h3>{T.lugar}</h3><div className="zonas" role="group" aria-label={T.lugar}>{lugares.map((k) => <button key={k} onClick={() => { const d = ayuda.lugar(f.id, k); if (d) cambiar({ ...d, tam: TAM[k], giro: 0 }); }}>{T.lugares[k]}</button>)}</div></>}
      <h3>{T.acabado}</h3><div className="zonas" role="group" aria-label={T.acabado}>{ACABADOS.map((k) => <button key={k} aria-pressed={l.acabado === k} onClick={() => cambiar({ acabado: k })}>{T.acabados[k]}</button>)}</div>
      <Barra nombre={textos.tam} valor={Math.log2(l.tam)} min={Math.log2(0.015)} max={Math.log2(0.6)} inicial={Math.log2(0.1)} paso={0.02} muestra={`${(l.tam * 100).toFixed(l.tam < 0.1 ? 1 : 0).replace('.', ',')} cm`} alCambiar={(t) => cambiar({ tam: 2 ** t })} />
      <Barra nombre={textos.editor.giro} valor={((((l.giro + 180) % 360) + 360) % 360) - 180} min={-180} max={180} inicial={0} paso={1} muestra={`${Math.round((((l.giro + 180) % 360) + 360) % 360) - 180}°`} alCambiar={(giro) => cambiar({ giro })} />
      <label className="marca"><input type="checkbox" checked={l.repite} onChange={(e) => cambiar({ repite: e.target.checked })} />{T.repite}</label>
      {l.acabado !== 'relieve' && <><label className="marca"><input type="checkbox" checked={!!l.tinta} onChange={(e) => cambiar({ tinta: e.target.checked ? '#ffffff' : null })} />{T.unColor}</label>{l.tinta && <Colores nombre={textos.editor.tinta} lista={['#ffffff', '#1f1b22', '#c9a24a', '#b8bcc4', '#c2255c']} valor={l.tinta} alCambiar={(tinta) => cambiar({ tinta })} />}</>}
      {l.acabado === 'parche' && <Color nombre={T.fondo} valor={l.fondo} alCambiar={(fondo) => cambiar({ fondo })} />}
      <div className="botonera"><button className="ancho" onClick={() => { alCambiar(logos.filter((_, i) => i !== n)); ayuda.elegir(null); }}>{T.quitar}</button></div>
    </>}
  </>);
}
