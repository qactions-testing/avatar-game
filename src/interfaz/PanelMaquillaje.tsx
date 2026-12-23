import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ACABADOS, buscarLooks, capaNueva, FORMAS, formaDe, LOOKS, PINTADAS, ponerCapa, TIPOS, VARIAS, type Capa, type TipoCapa } from '../maquillaje/maquillaje.ts';
import type { Personaje } from '../nucleo/estado.ts';
import { colorDe, pintadas } from '../render/maquillaje.ts';
import { labiosDe } from '../render/rasgos.ts';
import { coloresUna, fotoHecha, fotoUna } from '../render/unas.ts';
import textos from '../textos.json';
import { DISENOS, disenoUna, FORMAS_UNA, UNA, UNAS, type Una, type Unas } from '../unas/unas.ts';
import { Barra } from './Barra.tsx';
import { Colores } from './Color.tsx';
import { Icono } from './Iconos.tsx';

const T = textos.maquillaje, U = textos.unas, ETIQUETAS = [...new Set(LOOKS.flatMap((l) => l.etiquetas))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), MUESTRAS: Partial<Record<TipoCapa, string[]>> = { labial: ['#c1121f', '#7d1026', '#e8287e', '#a56a55', '#d99a88'], sombra: ['#8a5c43', '#17161b', '#1f7be0', '#b58cf0', '#e6b13c'], delineado: ['#120d0f', '#4a2a1c', '#1b3bdc', '#ffffff', '#ff5a1f'], rubor: ['#e08a7c', '#e0457b', '#b8485c', '#c9826c'], pestanas: ['#120d0f', '#4a2a1c', '#1746b8', '#7a2a6a'], delineador: ['#4d2119', '#7a2a30', '#8e0f1c', '#b0185a'] };
const lineas = (q: number[][]) => q.map(([x, y]) => `${x},${-y}`).join(' ');
/** Una cara dibujada con las mismas formas que van a la piel. */
const Carita = memo(function Carita({ capas, piel, cejas }: { capas: Capa[]; piel: string; cejas: string }) {
  const p = { piel, tonos: { cejas, vello: cejas } }, labial = capas.find((c) => c.tipo === 'labial'), borde = capas.find((c) => c.tipo === 'delineador'), ceja = capas.find((c) => c.tipo === 'cejas');
  const mitad = (s: number) => <g key={s} transform={`scale(${s} 1)`}>
    {pintadas(capas).map((c, i) => { const f = formaDe(c), k = colorDe(c, p); return <g key={i} opacity={c.intensidad} style={{ filter: `blur(${((f.suave![0] + (f.suave![1] - f.suave![0]) * c.difuso) * 0.45).toFixed(1)}px)` }}>{f.partes!.map((q, j) => ('zona' in q ? <polygon key={j} points={lineas(q.zona)} fill={k} /> : <polyline key={j} points={lineas(q.trazo)} fill="none" stroke={k} strokeWidth={Math.max(0.6, (q.trazo.reduce((t, x) => t + x[2], 0) / q.trazo.length) * 2)} strokeLinecap="round" strokeLinejoin="round" />))}</g>; })}
    <path d="M15.5 -1658C22 -1665 35 -1665 41.5 -1658.500C35 -1652.5 22 -1652.5 15.5 -1658Z" fill="#f7f2ee" /><circle cx="28.5" cy="-1658.5" r="5" fill="#4c2c18" /><path d="M15 -1658.500C22 -1665.5 35 -1665.5 43 -1659.5" fill="none" stroke={capas.find((c) => c.tipo === 'pestanas')?.color || '#1c1512'} strokeWidth={capas.some((c) => c.tipo === 'pestanas') ? 2 : 1} />
    <path d="M12 -1675C24 -1681 38 -1684 52 -1676" fill="none" stroke={cejas} strokeWidth={3.6 * (1 + (ceja ? formaDe(ceja).grosor! * 0.6 : 0))} strokeLinecap="round" opacity={ceja && formaDe(ceja).borra ? 0.25 : 0.85} /></g>;
  return <svg viewBox="-66 -1714 132 142" aria-hidden="true"><rect x="-70" y="-1760" width="140" height="240" fill={piel} />{[1, -1].map(mitad)}<path d="M-8 -1622Q0 -1615 8 -1622" fill="none" stroke="#0003" strokeWidth="2" />
    <path d="M-24 -1597C-14 -1606 -5 -1609 0 -1606C5 -1609 14 -1606 24 -1597C14 -1583 -14 -1583 -24 -1597Z" fill={labial ? colorDe(labial, p) : labiosDe(piel)} fillOpacity={labial ? 0.4 + labial.intensidad * 0.6 : 1} stroke={borde ? colorDe(borde, p) : 'none'} strokeWidth="1.8" /><path d="M-23 -1597Q0 -1593 23 -1597" fill="none" stroke="#0004" strokeWidth="1" /></svg>;
});
/** Se dibuja recién cuando entra en pantalla: todas juntas frenan una computadora lenta. */
const FotoUna = memo(function FotoUna({ diseno, piel }: { diseno: string; piel: string }) {
  const u = useMemo<Una>(() => ({ ...UNA, forma: 'almendra', largo: 0.35, diseno }), [diseno]), ref = useRef<HTMLImageElement>(null), [, pintar] = useState(0), src = fotoHecha(u, piel);
  useEffect(() => { if (src || !ref.current) return; const o = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { o.disconnect(); fotoUna(u, piel); pintar((n) => n + 1); } }, { rootMargin: '80px' }); o.observe(ref.current); return () => o.disconnect(); }, [src, u, piel]);
  return <img ref={ref} src={src} alt="" width={84} height={140} />;
});
interface Datos { p: Personaje; cara: (l: Capa[]) => void; unas: (u: Unas) => void; mirar: (que: 'cara' | number, dedo?: number) => void; tapadas: (l: number[]) => boolean }
export function PanelMaquillaje(d: Datos) {
  const [parte, setParte] = useState<'cara' | 'unas'>('cara');
  return (<><div className="zonas dos" role="group" aria-label={T.que}>{(['cara', 'unas'] as const).map((k) => <button key={k} aria-pressed={parte === k} onClick={() => { setParte(k); d.mirar(k === 'cara' ? 'cara' : 1); }}>{T.partes[k]}</button>)}</div>{parte === 'cara' ? <Cara {...d} /> : <PanelUnas {...d} />}</>);
}
function Cara({ p, cara }: Datos) {
  const [busca, setBusca] = useState(''), [etiqueta, setEtiqueta] = useState(''), [tipo, setTipo] = useState<TipoCapa>('labial'), [forma, setForma] = useState(''), l = p.maquillaje, looks = buscarLooks(busca, etiqueta), igual = JSON.stringify(l);
  const varias = VARIAS.includes(tipo), puestas = l.filter((c) => c.tipo === tipo), c = puestas.find((x) => x.forma === forma) ?? puestas.at(-1), cambiar = (x: Partial<Capa>) => { if (c) cara(l.map((q) => (q === c ? { ...c, ...x } : q))); };
  const tocar = (f: string) => { const ya = puestas.find((x) => x.forma === f); setForma(f); if (ya && (!varias || ya === c)) { cara(l.filter((x) => x !== ya)); return; } if (ya) return; cara(ponerCapa(l, puestas.length ? { ...(varias ? capaNueva(tipo, f) : c!), forma: f, color: c!.color } : capaNueva(tipo, f))); };
  const auto = c && capaNueva(tipo).color === '', pinta = PINTADAS.includes(tipo), boca = tipo === 'labial';
  return (<>
    <p>{T.ayuda}</p><input type="search" aria-label={T.buscar} placeholder={T.buscar} value={busca} onChange={(e) => setBusca(e.target.value)} />
    <div className="zonas tira" role="group" aria-label={T.estilos}>{['', ...ETIQUETAS].map((e) => <button key={e} aria-pressed={etiqueta === e} onClick={() => setEtiqueta(e)}>{e ? T.etiquetas[e as '80'] : T.todos}</button>)}</div>
    <div className="looks" role="group" aria-label={T.looks}>{looks.map((x) => <button key={x.id} aria-pressed={JSON.stringify(x.capas) === igual} onClick={() => cara(x.capas)}><Carita capas={x.capas} piel={p.piel} cejas={p.tonos.cejas} /><span>{x.nombre}</span></button>)}</div>
    {!looks.length && <p className="vacio">{T.nada}</p>}
    <div className="botonera"><button className="ancho" disabled={!l.length} onClick={() => cara([])}>{T.sacarTodo}</button></div>
    <h2>{T.porPartes}</h2>
    <div className="zonas" role="group" aria-label={T.porPartes}>{TIPOS.map((t) => <button key={t} aria-pressed={tipo === t} className={l.some((x) => x.tipo === t) ? 'usada' : ''} onClick={() => { setTipo(t); setForma(''); }}>{T.tipos[t]}</button>)}</div>
    <h3>{T.tipos[tipo]}</h3>{varias && <p>{T.varias}</p>}
    <div className="zonas" role="group" aria-label={`${T.tipos[tipo]}: ${T.forma}`}>{FORMAS[tipo].map((f) => { const puesta = puestas.some((x) => x.forma === f.id); return <button key={f.id} aria-pressed={puesta} className={varias && puesta && c?.forma === f.id && puestas.length > 1 ? 'editando' : ''} onClick={() => tocar(f.id)}>{f.nombre}</button>; })}</div>
    {!c ? <p className="nota">{T.elegi}</p> : <section className="ajustes" aria-label={formaDe(c).nombre}>
      {varias && puestas.length > 1 && <p className="nota">{T.editando.replace('{x}', formaDe(c).nombre)}</p>}
      <Colores key={tipo + c.forma} nombre={T.color} lista={auto ? [colorDe({ tipo, color: '' }, p)] : MUESTRAS[tipo] ?? []} valor={colorDe(c, p)} alCambiar={(color) => cambiar({ color })} />
      {auto && c.color && <button className="suave limpiar" onClick={() => cambiar({ color: '' })}>{T.deLaPiel}</button>}
      <Barra nombre={textos.opacidad} valor={c.intensidad} min={0} max={1} paso={0.01} inicial={0.75} alCambiar={(intensidad) => cambiar({ intensidad })} />
      {(pinta || boca) && <Barra nombre={T.difuso} valor={c.difuso} min={0} max={1} paso={0.01} inicial={0.35} alCambiar={(difuso) => cambiar({ difuso })} />}
      {(pinta || boca) && <><h3>{T.acabado}</h3><div className="zonas" role="group" aria-label={T.acabado}>{ACABADOS.map((a) => <button key={a} aria-pressed={c.acabado === a} onClick={() => cambiar({ acabado: a })}>{T.acabados[a]}</button>)}</div></>}
      {pinta && tipo !== 'base' && <><h3>{T.lado}</h3><div className="zonas" role="group" aria-label={T.lado}>{(['', 'i', 'd'] as const).map((k) => <button key={k} aria-pressed={(c.lado ?? '') === k} onClick={() => cambiar({ lado: k || undefined })}>{T.lados[k || 'los2']}</button>)}</div></>}
      <div className="botonera"><button className="ancho con-icono centrado" style={{ '--c': '#000' } as CSSProperties} onClick={() => cara(l.filter((x) => x !== c))}><Icono de="borrar" />{T.quitar.replace('{x}', formaDe(c).nombre)}</button></div></section>}
  </>);
}
const GRUPOS = { todas: [0, 1, 2, 3], manos: [0, 1], pies: [2, 3], mi: [0], md: [1], pi: [2], pd: [3] } as const; type Grupo = keyof typeof GRUPOS;
function PanelUnas({ p, unas, mirar, tapadas }: Datos) {
  const [grupo, setGrupo] = useState<Grupo>('manos'), [dedo, setDedo] = useState(-1), [color, setColor] = useState(0), [etiqueta, setEtiqueta] = useState(''), G = GRUPOS[grupo], uno = G.length === 1;
  const cuales = dedo >= 0 ? [G[0] * 5 + dedo] : G.flatMap((g) => [0, 1, 2, 3, 4].map((i) => g * 5 + i)), u = p.unas[cuales[0]], d = disenoUna(u.diseno), poner = (x: Partial<Una>) => unas(p.unas.map((q, i) => (cuales.includes(i) ? { ...q, ...x } : q))), todas = (f: (q: Una) => boolean) => cuales.every((i) => f(p.unas[i]));
  const ver = (g: Grupo, k: number) => { setGrupo(g); setDedo(k); const n = GRUPOS[g].length === 2 ? GRUPOS[g][1]! : GRUPOS[g][0]; mirar(g === 'todas' ? 1 : n, k < 0 ? -1 : n * 5 + k); }, etiquetas = useMemo(() => [...new Set(DISENOS.flatMap((x) => x.etiquetas))].sort((a, b) => a.localeCompare(b, 'es')), []), elegido = Math.min(color, d.colores.length - 1), base = coloresUna(u, p.piel);
  return (<>
    <h2>{U.cuales}</h2><div className="zonas" role="group" aria-label={U.cuales}>{(Object.keys(GRUPOS) as Grupo[]).map((g) => <button key={g} aria-pressed={grupo === g} onClick={() => ver(g, -1)}>{U.grupos[g]}</button>)}</div>
    {uno && <div className="zonas dedos" role="group" aria-label={U.dedo}>{[-1, 0, 1, 2, 3, 4].map((k) => <button key={k} aria-pressed={dedo === k} onClick={() => ver(grupo, k)}>{k < 0 ? U.cinco : (G[0] > 1 ? U.dedosPie : U.dedosMano)[k]}</button>)}</div>}
    {tapadas(cuales) && <p className="nota">{U.tapadas}</p>}
    <h2>{U.diseno}</h2><div className="zonas tira" role="group" aria-label={U.estilos}>{['', ...etiquetas].map((e) => <button key={e} aria-pressed={etiqueta === e} onClick={() => setEtiqueta(e)}>{e ? e[0].toUpperCase() + e.slice(1) : T.todos}</button>)}</div>
    <div className="unas" role="group" aria-label={U.diseno}>{DISENOS.filter((x) => !etiqueta || x.etiquetas.includes(etiqueta)).map((x) => <button key={x.id} aria-pressed={todas((q) => q.diseno === x.id)} onClick={() => { setColor(0); poner({ diseno: x.id, colores: [], acabado: '' }); }}><FotoUna diseno={x.id} piel={p.piel} /><span>{x.nombre}</span></button>)}</div>
    {d.colores.length > 1 && <div className="zonas partes" role="group" aria-label={U.colores}>{d.colores.map((_, k) => <button key={k} className="con-icono" aria-pressed={elegido === k} onClick={() => setColor(k)}><i className="punto" style={{ background: base[k] }} />{k ? `${U.dibujo} ${k}` : U.fondo}</button>)}</div>}
    <Colores key={`${u.diseno}${elegido}`} nombre={elegido ? `${U.dibujo} ${elegido}` : U.fondo} lista={['#b3122b', '#f3cfc4', '#17151a', '#ffffff', '#7f4fc9']} valor={base[elegido]} alCambiar={(c) => poner({ colores: d.colores.map((_, k) => (k === elegido ? c : u.colores[k] ?? '')) })} />
    {u.colores.some(Boolean) && <button className="suave limpiar" onClick={() => poner({ colores: [] })}>{U.original}</button>}
    <h2>{U.forma}</h2><div className="unas formas" role="group" aria-label={U.forma}>{FORMAS_UNA.map((f) => <button key={f.id} aria-pressed={todas((q) => q.forma === f.id)} onClick={() => poner({ forma: f.id })}><img src={fotoUna({ ...UNA, forma: f.id, largo: 0.5, diseno: 'liso', colores: ['#d98a9c'] }, p.piel)} alt="" /><span>{f.nombre}</span></button>)}</div>
    <Barra nombre={U.largo} valor={u.largo} min={0} max={1} paso={0.01} inicial={UNA.largo} alCambiar={(largo) => poner({ largo })} />
    <h2>{T.acabado}</h2><div className="zonas" role="group" aria-label={T.acabado}>{ACABADOS.map((a) => <button key={a} aria-pressed={(u.acabado || d.acabado) === a} onClick={() => poner({ acabado: a })}>{T.acabados[a]}</button>)}</div>
    <div className="botonera"><button className="ancho" onClick={() => unas(p.unas.map((q, i) => (cuales.includes(i) ? UNAS[i] : q)))}>{U.natural}</button></div>
  </>);
}
