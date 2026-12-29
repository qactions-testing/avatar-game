import { useState } from 'react';
import { create } from 'zustand';
import estilos from '../../contenido/pelos.json';
import { ATADO, ATADOS_MAX, DIBUJOS, editarSectores, hayCortes, sinCortes, FORMAS, FORMAS_ATADO, LADOS, LARGO_MAX, maximo, PATRONES, PEINADO, ponerEstilo, SECTORES, TECNICAS, TEJIDOS, TOMAS, ZONAS_HILERAS, type Atado, type Mecha, type Peinado, type Sector, type Tinte } from '../pelo/peinado.ts';
import textos from '../textos.json';
import { confirmar } from './avisos.ts';
import { Barra } from './Barra.tsx';
import { Color, Colores } from './Color.tsx';
import { Icono } from './Iconos.tsx';
import { abrirPeluqueria } from './Peluqueria.tsx';

const T = textos.pelo, COLORES = ['#17151a', '#3a2a30', '#5a3524', '#7a2a1c', '#a8743f', '#c79a55', '#c2477f'], SOLAPAS = Object.keys(T.solapas) as (keyof typeof T.solapas)[];
const GRUPOS: Record<keyof typeof T.grupos, readonly Sector[]> = { todo: SECTORES, flequillo: ['flequilloI', 'flequilloC', 'flequilloD'], costados: ['ladoI', 'ladoD'], atras: ['coronilla', 'nuca', 'inferior'] };
/** Lo que se está usando en la peluquería: no es parte del personaje. */
interface Salon { partes: readonly Sector[]; herramienta: 'pintar' | null; color: string; radio: number }
export const useSalon = create<Salon>()(() => ({ partes: SECTORES, herramienta: null, color: '#c79a55', radio: 0.014 }));

const HITOS = [[0.0005, 'pelado'], [0.006, 'rapado'], [0.09, 'corto'], [0.16, 'menton'], [0.26, 'hombro'], [0.42, 'pecho'], [0.62, 'cintura'], [0.85, 'cadera'], [1.25, 'rodilla'], [9, 'piso']] as const;
const cm = (v: number) => `${(v * 100).toLocaleString('es-AR', { maximumFractionDigits: v < 0.02 ? 1 : 0 })} cm`, hito = (v: number, s: Sector) => (s.startsWith('flequillo') && v > 0.09 ? cm(v) : `${cm(v)} · ${T.largos[HITOS.find(([h]) => v < h)![1]]}`);

export function PanelPelo({ pelo: p, alCambiar, azar }: { pelo: Peinado; alCambiar: (f: (p: Peinado) => Peinado) => void; azar: () => void }) {
  const [cual, setCual] = useState(0), [ver, setVer] = useState<(typeof SOLAPAS)[number]>('estilos'), [tipo, setTipo] = useState('todo'), salon = useSalon(), { partes, herramienta } = salon, usar = (s: Partial<Salon>) => useSalon.setState(s);
  const poner = (q: Partial<Peinado>) => alCambiar((a) => ({ ...a, ...q })), sector = (q: Partial<Mecha>) => alCambiar((a) => editarSectores(a, partes, q)), fleco = (s: Sector) => s.startsWith('flequillo'), s0 = partes.find((s) => !fleco(s)) ?? partes[0], m = p.sectores[s0];
  // Con flequillo y otras partes elegidas a la vez, alargar taparía la cara: el flequillo solo acompaña en los cortos
  const alargar = (l: number) => alCambiar((a) => editarSectores(a, l > 0.09 && !fleco(s0) ? partes.filter((s) => !fleco(s)) : partes, { largo: l }));
  const opciones = <K extends string>(nombre: string, lista: readonly K[], nombres: Record<K, string>, valor: K | null, elegir: (k: K) => void) => <div className="zonas" role="group" aria-label={nombre}>{lista.map((k) => <button key={k} aria-pressed={valor === k} onClick={() => elegir(k)}>{nombres[k]}</button>)}</div>;
  const barra = (nombre: string, valor: number, min: number, inicial: number, f: (v: number) => void) => <Barra key={nombre} nombre={nombre} valor={valor} min={min} max={1} paso={0.01} inicial={inicial} alCambiar={f} />;
  // El largo avanza de a poco cuando es corto y rápido cuando es largo
  const largo = (nombre: string, valor: number, max: number, inicial: number, texto: string, f: (v: number) => void) => <Barra nombre={nombre} valor={Math.sqrt(valor / max)} min={0} max={1} paso={0.005} inicial={Math.sqrt(inicial / max)} muestra={texto} alCambiar={(v) => f(v * v * max)} />;
  const patrones = (nombre: string, valor: number | null, elegir: (n: number | null) => void, vacio?: string) => <div className="zonas patrones" role="group" aria-label={nombre}>{vacio && <button className="ancho" aria-pressed={valor === null} onClick={() => elegir(null)}>{vacio}</button>}{PATRONES.map((n, i) => <button key={n} aria-pressed={valor === i} onClick={() => elegir(i)}>{n}</button>)}</div>;
  const tintes = (t: Tinte, f: (t: Tinte) => void, clave: string) => (['raiz', 'medios', 'puntas'] as const).map((k) => <Color key={clave + k} nombre={T[k]} valor={t[k]} alCambiar={(c) => f({ ...t, [k]: c })} />), parejo = (c: string): Tinte => ({ raiz: c, medios: c, puntas: c });
  const elegirPartes = <div className="zonas sectores" role="group" aria-label={T.partes}>{SECTORES.map((s) => <button key={s} aria-pressed={partes.includes(s)} onClick={() => { const l = SECTORES.filter((k) => (k === s ? !partes.includes(k) : partes.includes(k))); if (l.length) usar({ partes: l }); }}>{T.sectores[s]}</button>)}</div>;
  const grupos = <div className="zonas" role="group" aria-label={T.partes}>{(Object.keys(GRUPOS) as (keyof typeof GRUPOS)[]).map((k) => <button key={k} aria-pressed={GRUPOS[k].join() === partes.join()} onClick={() => usar({ partes: GRUPOS[k] })}>{T.grupos[k]}</button>)}</div>;
  const e = p.extensiones, ext = (q: Partial<Peinado['extensiones']>) => alCambiar((a) => ({ ...a, extensiones: { ...a.extensiones, ...q } })), t = p.tecnica, r = p.remolino, n = p.nacimiento;
  const ia = Math.min(cual, p.atados.length - 1), at = p.atados[ia] as Atado | undefined, hi = p.hileras, atado = (q: Partial<Atado>) => alCambiar((a) => ({ ...a, atados: a.atados.map((x, i) => (i === ia ? { ...x, ...q } : x)) }));
  return (<>
    <div className="botonera"><button className="ancho" id="abrir-peluqueria" onClick={() => { usar({ herramienta: null }); abrirPeluqueria(); }}><span className="con-icono"><Icono de="util_tijera" />{textos.peluqueria.abrir}</span></button><button className="ancho" onClick={azar}>{T.azar}</button></div>
    <div className="zonas tira" role="group" aria-label={T.secciones}>{SOLAPAS.map((k) => <button key={k} aria-pressed={ver === k} onClick={() => { setVer(k); usar({ herramienta: null }); }}>{T.solapas[k]}</button>)}</div>
    {ver === 'estilos' && <>
      <div className="zonas" role="group" aria-label={T.filtros}>{Object.entries(T.tipos).map(([k, nombre]) => <button key={k} aria-pressed={tipo === k} onClick={() => setTipo(k)}>{nombre}</button>)}</div>
      <div className="cuerpos pelos" role="group" aria-label={T.solapas.estilos}>{estilos.filter((x) => tipo === 'todo' || x.tipo === tipo).map((x) => <button key={x.id} onClick={() => alCambiar((a) => ponerEstilo(a, x.peinado))}><img src={`/f3/pelo_${x.id}.webp`} alt="" loading="lazy" draggable={false} />{x.nombre}</button>)}</div><p>{T.conserva}</p></>}
    {ver === 'partes' && <>
      {grupos}{elegirPartes}<p>{T.partesAyuda}</p>
      {largo(T.largo, m.largo, maximo(s0), PEINADO.sectores[s0].largo, hito(m.largo, s0), alargar)}
      {barra(T.volumen, m.volumen, 0, PEINADO.sectores[s0].volumen, (volumen) => sector({ volumen }))}
      <h2>{T.forma}</h2>{opciones(T.forma, FORMAS, T.formas, m.forma, (forma) => sector({ forma }))}
      <h2>{T.textura}</h2>{patrones(T.textura, m.patron, (patron) => sector({ patron }), T.comoTodo)}
      <label className="marca"><input type="checkbox" checked={!!m.tinte} onChange={(x) => sector({ tinte: x.target.checked ? { ...p.tinte } : null })} />{T.colorPropio}</label>
      {m.tinte && tintes(m.tinte, (tinte) => sector({ tinte }), s0)}</>}
    {ver === 'recogido' && <>
      <h2>{T.atados}</h2><p>{p.atados.length ? T.atadosAyuda : T.sinAtados}</p>
      {p.atados.length > 0 && <div className="zonas" role="group" aria-label={T.atados}>{p.atados.map((x, i) => <button key={i} aria-pressed={i === ia} onClick={() => setCual(i)}>{`${i + 1}. ${T.formasAtado[x.forma]}`}</button>)}</div>}
      <div className="botonera"><button disabled={p.atados.length >= ATADOS_MAX} onClick={() => { setCual(p.atados.length); poner({ atados: [...p.atados, { ...ATADO, giro: p.atados.length ? 90 : 180 }] }); }}>{T.agregarAtado}</button><button disabled={!at} onClick={() => { setCual(Math.max(0, ia - 1)); poner({ atados: p.atados.filter((_, i) => i !== ia) }); }}>{T.quitarAtado}</button></div>
      {at && <>
        <h2>{T.queTerminado}</h2>{opciones(T.queTerminado, FORMAS_ATADO, T.formasAtado, at.forma, (forma) => atado({ forma }))}
        <h2>{T.toma}</h2>{opciones(T.toma, TOMAS, T.tomas, at.toma, (toma) => atado({ toma }))}
        <label className="marca"><input type="checkbox" checked={at.flequillo} onChange={(x) => atado({ flequillo: x.target.checked })} />{T.conFlequillo}</label>
        {at.forma !== 'corona' && <><label className="marca"><input type="checkbox" checked={at.par} onChange={(x) => atado({ par: x.target.checked })} />{T.par}</label>
          <Barra nombre={T.giroAtado} valor={at.giro} min={-180} max={180} paso={1} inicial={180} muestra={`${Math.round(at.giro)}°`} alCambiar={(giro) => atado({ giro })} /></>}
        <Barra nombre={T.altoAtado} valor={at.alto} min={-45} max={90} paso={1} inicial={20} muestra={`${Math.round(at.alto)}°`} alCambiar={(alto) => atado({ alto })} />
        {(['cola', 'trenza', 'espiga', 'cuerda'] as string[]).includes(at.forma) && largo(`${T.largo}: ${T.formasAtado[at.forma].toLowerCase()}`, at.largo, LARGO_MAX, ATADO.largo, cm(at.largo), (v) => atado({ largo: Math.max(0.05, v) }))}
        {barra(T.tamAtado, at.tam, 0, ATADO.tam, (tam) => atado({ tam }))}{barra(T.volumenAtado, at.volumen, 0, ATADO.volumen, (volumen) => atado({ volumen }))}{barra(T.despeinado, at.despeinado, 0, ATADO.despeinado, (despeinado) => atado({ despeinado }))}
        {barra(T.sueltos, p.sueltos, 0, 0, (sueltos) => poner({ sueltos }))}</>}
      <h2>{T.hileras}</h2>{opciones(T.hileras, DIBUJOS, T.dibujos, hi.dibujo, (dibujo) => poner({ hileras: { ...hi, dibujo } }))}
      {hi.dibujo !== 'no' && <>{opciones(T.zona, ZONAS_HILERAS, T.zonas, hi.zona, (zona) => poner({ hileras: { ...hi, zona } }))}
        <Barra nombre={T.cantidadHileras} valor={hi.cantidad} min={2} max={14} paso={1} inicial={8} muestra={String(hi.cantidad)} alCambiar={(cantidad) => poner({ hileras: { ...hi, cantidad: Math.round(cantidad) } })} />{largo(T.largoHileras, hi.largo, LARGO_MAX, 0.3, cm(hi.largo), (v) => poner({ hileras: { ...hi, largo: v } }))}</>}
      <h2>{T.cresta}</h2><label className="marca"><input type="checkbox" checked={p.cresta > 0} onChange={(x) => poner({ cresta: x.target.checked ? 0.025 : 0 })} />{T.crestaSi}</label>
      {p.cresta > 0 && <Barra nombre={T.crestaAncho} valor={p.cresta} min={0.01} max={0.06} paso={0.001} inicial={0.025} muestra={cm(p.cresta * 2)} alCambiar={(cresta) => poner({ cresta })} />}
      <div className="botonera"><button className="ancho" disabled={!p.atados.length && hi.dibujo === 'no' && !p.cresta} onClick={() => poner({ atados: [], hileras: { ...hi, dibujo: 'no' }, sueltos: 0, cresta: 0 })}>{T.soltar}</button></div></>}
    {ver === 'textura' && <>
      <h2>{T.patron}</h2><p>{T.patronAyuda}</p>{patrones(T.patron, p.fibra.patron, (k) => alCambiar((a) => ({ ...editarSectores(a, SECTORES, { patron: null }), fibra: { ...a.fibra, patron: k! } })))}
      <h2>{T.tejido}</h2>{opciones(T.tejido, TEJIDOS, T.tejidos, p.tejido, (tejido) => poner({ tejido }))}
      {(['grosor', 'densidad', 'frizz', 'brillo'] as const).map((k) => barra(T.fibra[k], p.fibra[k], 0, PEINADO.fibra[k], (v) => alCambiar((a) => ({ ...a, fibra: { ...a.fibra, [k]: v } }))))}
      <h2>{T.raya}</h2>{barra(T.rayaPos, p.raya, -1, 0, (raya) => poner({ raya }))}
      <h2>{T.remolino}</h2>{barra(T.remolinoX, r.x, -1, 0, (x) => poner({ remolino: { ...r, x } }))}{barra(T.remolinoZ, r.z, -1, 0, (z) => poner({ remolino: { ...r, z } }))}{barra(T.giro, r.giro, -1, 0, (giro) => poner({ remolino: { ...r, giro } }))}
      <h2>{T.nacimiento}</h2>{barra(T.alto, n.alto, -1, 0, (alto) => poner({ nacimiento: { ...n, alto } }))}{barra(T.pico, n.pico, 0, 0, (pico) => poner({ nacimiento: { ...n, pico } }))}{barra(T.entradas, n.entradas, 0, 0, (entradas) => poner({ nacimiento: { ...n, entradas } }))}</>}
    {ver === 'color' && <>
      <h2>{T.parejo}</h2><Colores nombre={T.parejo} lista={COLORES} valor={p.tinte.medios} alCambiar={(c) => poner({ tinte: parejo(c) })} />
      {tintes(p.tinte, (tinte) => poner({ tinte }), 'g')}
      <h2>{T.tecnica}</h2>{opciones(T.tecnica, TECNICAS, T.tecnicas, t.tipo, (k) => poner({ tecnica: { ...t, tipo: k } }))}
      {t.tipo !== 'ninguna' && <><Color nombre={T.tecnicaColor} valor={t.color} alCambiar={(color) => poner({ tecnica: { ...t, color } })} />{t.tipo !== 'mitades' && barra(T.cantidad, t.cantidad, 0, 0.4, (cantidad) => poner({ tecnica: { ...t, cantidad } }))}</>}
      <h2>{T.pintar}</h2><div className="botonera"><button className="ancho" aria-pressed={herramienta === 'pintar'} onClick={() => usar({ herramienta: herramienta === 'pintar' ? null : 'pintar' })}>{T.pintar}</button></div><p>{T.pintarAyuda}</p>
      <Color nombre={T.pincelColor} valor={salon.color} alCambiar={(color) => usar({ color })} /><Barra nombre={T.pincel} valor={salon.radio} min={0.005} max={0.05} inicial={0.014} alCambiar={(radio) => usar({ radio })} />
      <div className="botonera"><button className="ancho" disabled={!p.mechones.length} onClick={() => poner({ mechones: [] })}>{T.quitarMechones}</button></div></>}
    {ver === 'corte' && <>
      <p>{textos.peluqueria.abrirAyuda}</p>
      <div className="botonera"><button className="ancho" disabled={!hayCortes(p)} onClick={() => alCambiar(sinCortes)}>{T.quitarCortes}</button></div>
      {barra(T.capas, p.capas, 0, PEINADO.capas, (capas) => poner({ capas }))}{barra(T.degrade, p.degrade, 0, 0, (degrade) => poner({ degrade }))}
      <h2>{T.puntas}</h2>{barra(T.curva, p.puntas.curva, -1, 0, (curva) => poner({ puntas: { ...p.puntas, curva } }))}{barra(T.desfilado, p.puntas.desfilado, 0, 0.5, (desfilado) => poner({ puntas: { ...p.puntas, desfilado } }))}
      <h2>{T.extensiones}</h2>{opciones(T.extensiones, LADOS, T.extLados, e.lado, (lado) => ext({ lado }))}
      {e.lado !== 'no' && <>{largo(`${T.largo}: ${T.extensiones.toLowerCase()}`, e.largo, LARGO_MAX, 0.6, hito(e.largo, 'nuca'), (v) => ext({ largo: Math.max(0.1, v) }))}{barra(T.extCantidad, e.cantidad, 0, 0.5, (cantidad) => ext({ cantidad }))}<Color nombre={T.extColor} valor={(e.tinte ?? p.tinte).medios} alCambiar={(c) => ext({ tinte: parejo(c) })} /></>}</>}
    <div className="botonera"><button className="ancho" onClick={() => void confirmar(T.restablecerP, textos.cuerpo.reiniciar).then((ok) => { if (ok) alCambiar(() => PEINADO); })}>{T.restablecer}</button></div>
  </>);
}
