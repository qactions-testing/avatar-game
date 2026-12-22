import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Estampa, Parte, Puesta } from '../prendas/prenda.ts';
import { arreglo, bajoOtras, conTela, ESTAMPAS, estampaDe, PRENDAS, TELAS, transparencia, type FichaPrenda } from '../prendas/vestir.ts';
import { muestra } from '../render/estampas.ts';
import textos from '../textos.json';
import { Barra } from './Barra.tsx';
import { Colores } from './Color.tsx';
import { LogosPrenda, type AyudaLogos } from './LogosPrenda.tsx';

const E = textos.editor; type Solapa = keyof typeof E.solapas; type Lugar = 'cuerpo' | 'mangas' | 'detalle';
const GRUPOS = Object.keys(E.grupos) as (keyof typeof E.grupos)[], pct = (v: number) => `${Math.round(v * 100)} %`;
interface Datos { f: FichaPrenda; q: Puesta; puestas: Puesta[]; alCambiar: (x: Partial<Puesta>) => void; logos: AyudaLogos }
/** Todo lo que se puede cambiar de la prenda elegida, por partes. La interior no tiene calce; el calzado cambia de color y lleva logos. */
export function EditorPrenda({ f, q, puestas, alCambiar, logos }: Datos) {
  const [solapa, setSolapa] = useState<Solapa>(logos.elegido === null ? 'color' : 'logos'), [lugar, setLugar] = useState<Lugar>('cuerpo'), [grupo, setGrupo] = useState<(typeof GRUPOS)[number]>('lineas');
  const a = arreglo(q), corte = f.corte, cuerpo: Parte = { color: q.color, tela: a.tela, estampa: a.estampa }, lugares: [Lugar, string][] = [['cuerpo', E.cuerpo], ...(corte?.dobla === 'mangas' || f.tercero ? [['mangas', f.tercero?.nombre ?? E.mangas] as [Lugar, string]] : []), ...(f.detalle ? [['detalle', f.detalle] as [Lugar, string]] : [])];
  const propia = lugar === 'cuerpo' ? cuerpo : a[lugar], parte: Parte = propia ?? (lugar === 'detalle' ? { ...cuerpo, color: f.color2 } : cuerpo), nombre = lugar === 'cuerpo' ? f.nombre : `${f.nombre}, ${lugar === 'mangas' ? f.tercero?.nombre ?? E.mangas : f.detalle}`;
  const poner = (x: Partial<Parte>) => alCambiar(lugar === 'cuerpo' ? x : { [lugar]: { ...parte, ...x } }), est = parte.estampa, estampar = (x: Partial<Estampa>) => est && poner({ estampa: { ...est, ...x } });
  const chicas = useMemo(() => (solapa === 'estampado' ? [...ESTAMPAS.values()].filter((e) => e.grupo === grupo).map((e) => ({ e, foto: muestra(e.id, parte.color, est?.id === e.id ? est.tintas : e.tintas) })) : []), [solapa, grupo, parte.color, est]);
  const color = <Colores nombre={nombre} lista={f.colores} valor={parte.color} alCambiar={(c) => poner({ color: c })} />; const ct = conTela(f);
  useEffect(() => { if (logos.elegido !== null) setSolapa('logos'); }, [logos.elegido]);
  const capa = puestas.findIndex((k) => k.id === q.id), tope = bajoOtras(puestas, capa).tope, porParte = solapa === 'color' || solapa === 'tela' || solapa === 'estampado', ve = transparencia(a), brillo = a.brillo ?? TELAS.get(a.tela)!.satinado;
  return (<div className="editor">
    <div className="zonas tira" role="group" aria-label={E.titulo}>{(Object.keys(E.solapas) as Solapa[]).filter((k) => (ct ? corte || k !== 'calce' : k === 'color' || k === 'logos')).map((k) => <button key={k} aria-pressed={solapa === k} onClick={() => { setSolapa(k); if (k !== 'logos') logos.elegir(null); }}>{E.solapas[k]}</button>)}</div>
    {porParte && lugares.length > 1 && <div className="zonas partes" role="group" aria-label={E.partes}>{lugares.map(([k, n]) => <button key={k} aria-pressed={lugar === k} onClick={() => setLugar(k)}>{n}</button>)}{lugar !== 'cuerpo' && propia && <button className="suave" onClick={() => alCambiar({ [lugar]: null })}>{lugar === 'mangas' && !f.tercero ? E.igual : E.original}</button>}</div>}
    {solapa === 'color' && color}
    {solapa === 'logos' && <LogosPrenda f={f} logos={a.logos} ayuda={logos} alCambiar={(l) => alCambiar({ logos: l })} />}
    {solapa === 'tela' && <div className="zonas telas" role="group" aria-label={E.telas}>{[...TELAS.values()].map((t) => <button key={t.id} aria-pressed={parte.tela === t.id} onClick={() => poner({ tela: t.id })}>{t.nombre}</button>)}</div>}
    {solapa === 'estampado' && <>
      <div className="zonas tira" role="group" aria-label={E.estampados}><button aria-pressed={!est} onClick={() => poner({ estampa: null })}>{E.sin}</button>{GRUPOS.map((g) => <button key={g} aria-expanded={grupo === g} className={grupo === g ? 'abierto' : ''} onClick={() => setGrupo(g)}>{E.grupos[g]}</button>)}</div>
      <div className="estampas" role="group" aria-label={E.grupos[grupo]}>{chicas.map(({ e, foto }) => <button key={e.id} aria-pressed={est?.id === e.id} aria-label={e.nombre} title={e.nombre} onClick={() => { const n = estampaDe(e.id); poner({ estampa: est ? { ...est, id: n.id, tintas: n.tintas } : n }); }}><img src={foto} alt="" draggable={false} /></button>)}</div>
      {est && <>{ESTAMPAS.get(est.id)!.tintas.map((c, i) => <div key={est.id + i} className="tinta"><small>{E.tinta} {i + 1}</small><Colores nombre={`${E.tinta} ${i + 1}`} lista={[...new Set([c, '#ffffff', '#1f1b22'])]} valor={est.tintas[i]} alCambiar={(v) => estampar({ tintas: est.tintas.map((t, j) => (j === i ? v : t)) as Estampa['tintas'] })} /></div>)}
        <Barra nombre={E.escala} valor={Math.log2(est.escala)} min={-2} max={2} inicial={0} paso={0.05} muestra={pct(est.escala)} alCambiar={(v) => estampar({ escala: 2 ** v })} />
        <Barra nombre={E.giro} valor={est.giro} min={-180} max={180} inicial={0} paso={1} muestra={`${Math.round(est.giro)}°`} alCambiar={(giro) => estampar({ giro })} />
        <Barra nombre={E.x} valor={est.x} min={-1} max={1} inicial={0} alCambiar={(x) => estampar({ x })} /><Barra nombre={E.y} valor={est.y} min={-1} max={1} inicial={0} alCambiar={(y) => estampar({ y })} /></>}
    </>}
    {solapa === 'calce' && corte && <><Barra nombre={E.calce} valor={a.calce} min={-1} max={1} inicial={0} paso={0.05} muestra={Math.abs(a.calce) < 0.05 ? E.normal : `${a.calce < 0 ? E.ajustado : E.suelto} ${Math.round(Math.abs(a.calce) * 100)}`} alCambiar={(calce) => alCambiar({ calce })} />{a.calce > tope && <p className="nota">{E.tapada}</p>}
      {corte.dobla && <Barra nombre={corte.dobla === 'mangas' ? E.mangasDobla : E.piernasDobla} valor={a.arremangue} min={0} max={1} inicial={0} paso={0.02} alCambiar={(arremangue) => alCambiar({ arremangue })} />}</>}
    {solapa === 'acabado' && <><Barra nombre={E.transparencia} valor={ve} min={0} max={1} inicial={TELAS.get(a.tela)!.transparencia} paso={0.01} muestra={pct(ve)} alCambiar={(transparencia) => alCambiar({ transparencia })} /><Barra nombre={E.brillo} valor={brillo} min={0} max={1} inicial={TELAS.get(a.tela)!.satinado} paso={0.01} alCambiar={(v) => alCambiar({ brillo: v })} />
      <Barra nombre={E.desgaste} valor={a.desgaste} min={0} max={1} inicial={0} paso={0.01} alCambiar={(desgaste) => alCambiar({ desgaste })} />{corte && <Barra nombre={E.roturas} valor={a.roturas} min={0} max={1} inicial={0} paso={0.01} alCambiar={(roturas) => alCambiar({ roturas })} />}<Barra nombre={E.arrugas} valor={a.arrugas} min={0} max={1} inicial={0.3} paso={0.01} alCambiar={(arrugas) => alCambiar({ arrugas })} />
      {(a.transparencia !== null || a.brillo !== null) && <button className="suave" onClick={() => alCambiar({ transparencia: null, brillo: null })}>{E.deTela}</button>}</>}
  </div>);
}
/** Orden de lo puesto: arriba de la lista, lo que va por fuera. */
export function Capas({ puestas, tocar, mudar }: { puestas: Puesta[]; tocar: (id: string) => void; mudar: (id: string, paso: number) => void }) {
  if (puestas.length < 2) return null;
  return <section className="capas" aria-label={E.capas}><h2>{E.capas}</h2><ol>{[...puestas].reverse().map((q, i, l) => { const n = PRENDAS.get(q.id)!.nombre; return <li key={q.id}><button className="nombre" onClick={() => tocar(q.id)}><i style={{ background: q.color } as CSSProperties} />{n}</button><button aria-label={`${E.afuera}: ${n}`} title={E.afuera} disabled={!i} onClick={() => mudar(q.id, 1)}>↑</button><button aria-label={`${E.adentro}: ${n}`} title={E.adentro} disabled={i === l.length - 1} onClick={() => mudar(q.id, -1)}>↓</button></li>; })}</ol></section>;
}
