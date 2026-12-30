import { useEffect, useRef, type RefObject } from 'react';
import { create } from 'zustand';
import { FICHAS, type Escena, type GestoPelo, type Salon, type VistaPelo } from '../escena/escena.ts';
import { PINZAS, type Pinza } from '../pelo/pelo.ts';
import type { Personaje } from '../nucleo/estado.ts';
import { JOYAS } from '../joyas/joyas.ts';
import { useGustos } from '../nucleo/gustos.ts';
import { sonar, zumbar } from '../nucleo/sonido.ts';
import textos from '../textos.json';
import { Icono } from './Iconos.tsx';

const T = textos.peluqueria, TAMANOS = { chico: 0.012, mediano: 0.022, grande: 0.04 } as const;
/** Peines de la máquina, en metros. Para una zona entera hay también largos de tijera. */
const PEINES = [0, 0.0015, 0.003, 0.006, 0.009, 0.013, 0.019, 0.025], LARGOS = [0.05, 0.1, 0.15, 0.2, 0.3];
const medida = (m: number) => (!m ? T.pelada : m < 0.05 ? `${(m * 1000).toLocaleString('es-AR')} mm` : `${Math.round(m * 100)} cm`);
const PISOS = [0, 0.0015, 0.003, 0.006], ALTURAS = { bajo: 0.03, medio: 0.055, alto: 0.085 } as const, FUERZAS = { poco: 0.2, medio: 0.4, mucho: 0.75 } as const;
interface Estado extends Salon { abierta: boolean; gesto: GestoPelo | null; /** Herramientas ya usadas: no repiten su explicación. */ sabidas: readonly Salon['herramienta'][] }
/** Lo que se está usando en la peluquería. No es parte del personaje. */
export const usePeluqueria = create<Estado>()(() => ({ abierta: false, herramienta: 'tijera', radio: TAMANOS.mediano, peine: 0.006, espejo: false, todo: false, zona: false, fuerza: FUERZAS.medio, piso: 0.0015, vuelta: true, difumina: false, apartadas: [], gesto: null, sabidas: [] }));
const usar = (s: Partial<Estado>) => usePeluqueria.setState(s);
export const abrirPeluqueria = () => usar({ abierta: true, herramienta: 'tijera', apartadas: [], gesto: null });
export const apartar = (z: Pinza) => usePeluqueria.setState((s) => ({ apartadas: s.apartadas.includes(z) ? s.apartadas.filter((k) => k !== z) : [...s.apartadas, z] }));
/** Para cortar se saca lo que aprieta el pelo o lo tapa; al terminar vuelve. */
export const paraCortar = (p: Personaje): Personaje => ({ ...p, puestas: p.puestas.filter((q) => !FICHAS.get(q.id)?.sombrero), joyas: p.joyas.filter((j) => { const f = JOYAS.get(j.id); return !f?.aprieta && !f?.conPelo; }) });

/** Trazo de la tijera, pincel y lupa. */
function Trazo({ escena }: { escena: RefObject<Escena | null> }) {
  const g = usePeluqueria((s) => s.gesto), lupa = useRef<HTMLCanvasElement>(null); useEffect(() => { const e = escena.current; if (e) e.lupa = lupa.current; return () => { if (e) e.lupa = null; }; }, [escena]);
  const L = 116, alto = !g || g.y > L + 80; // arriba del dedo; si no entra, al costado
  return (<>
    {g && <svg className="tijera" aria-hidden="true">{g.puntos.length > 1 && <polyline points={g.puntos.map((p) => p.join()).join(' ')} />}{g.r > 0 && <circle cx={g.x} cy={g.y} r={g.r} />}{g.colas.map(([x, y], i) => <path key={i} d={`M${x - 14} ${y}h28`} />)}</svg>}
    <canvas ref={lupa} className="lupa" width={L * 2} height={L * 2} aria-hidden="true" hidden={!g?.dedo} style={g ? { left: alto ? g.x - L / 2 : g.x > L + 60 ? g.x - L - 50 : g.x + 50, top: alto ? g.y - L - 56 : Math.max(4, g.y - L / 2) } : undefined} />
  </>);
}

export function Peluqueria({ escena, pasos, sinCortes, hayCortes }: { escena: RefObject<Escena | null>; pasos: { deshacer: () => void; rehacer: () => void; antes: boolean; despues: boolean }; sinCortes: () => void; hayCortes: boolean }) {
  const sonido = useGustos((k) => k.sonido), s = usePeluqueria(), { herramienta: h, radio, peine, espejo, todo, zona, fuerza, piso, vuelta, difumina, apartadas, sabidas } = s, arriba = useRef<HTMLDivElement>(null), abajo = useRef<HTMLDivElement>(null), dedo = matchMedia('(pointer: coarse)').matches;
  useEffect(() => { escena.current?.peluqueria({ herramienta: h, radio, peine, espejo, todo, zona, fuerza, piso, vuelta, difumina, apartadas }, [arriba.current!.offsetHeight + 8, abajo.current!.offsetHeight + 8]); }, [escena, h, radio, peine, espejo, todo, zona, fuerza, piso, vuelta, difumina, apartadas]);
  useEffect(() => { const e = escena.current; document.getElementById('util-tijera')?.focus({ preventScroll: true }); return () => { zumbar(false); e?.peluqueria(null); requestAnimationFrame(() => document.getElementById('abrir-peluqueria')?.focus({ preventScroll: true })); }; }, [escena]);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === 'Escape') usar({ abierta: false }); }; window.addEventListener('keydown', t); return () => window.removeEventListener('keydown', t); }, []);
  const tamanos = <div className="grupo" role="group" aria-label={T.tamano}>{(Object.keys(TAMANOS) as (keyof typeof TAMANOS)[]).map((k, i) => <button key={k} className="redondo" aria-pressed={radio === TAMANOS[k]} aria-label={T.tamanos[k]} title={T.tamanos[k]} onClick={() => usar({ radio: TAMANOS[k] })}><i className="punto" style={{ width: 10 + i * 8, height: 10 + i * 8 }} /></button>)}</div>;
  const cambiarZona = () => usar({ zona: !zona, peine: PEINES.includes(peine) ? peine : 0.025 }), fuerzas = <div className="grupo" role="group" aria-label={T.fuerza}>{(Object.keys(FUERZAS) as (keyof typeof FUERZAS)[]).map((k) => <button key={k} aria-pressed={fuerza === FUERZAS[k]} onClick={() => usar({ fuerza: FUERZAS[k] })}>{T.fuerzas[k]}</button>)}</div>;
  const alterno = (nombre: string, si: boolean, f: () => void) => <button aria-pressed={si} onClick={f}>{nombre}</button>;
  return (<>
    <Trazo escena={escena} />
    <section className="salon" aria-label={T.titulo}>
      <div className="salon-arriba" ref={arriba}>
        <button className="fuerte" onClick={() => usar({ abierta: false })}>{T.listo}</button>
        {([['deshacer', pasos.deshacer, pasos.antes, textos.cuerpo.deshacer], ['rehacer', pasos.rehacer, pasos.despues, textos.cuerpo.rehacer]] as const).map(([k, f, si, n]) => <button key={k} className="redondo" aria-label={n} title={n} disabled={!si} onClick={f}><Icono de={k} /></button>)}
        <button className="redondo" aria-pressed={sonido} aria-label={T.sonido} title={T.sonido} onClick={() => { useGustos.setState({ sonido: !sonido }); sonar('tijera'); }}><Icono de={sonido ? 'sonido' : 'mudo'} /></button>
        <div className="grupo desliza" role="group" aria-label={textos.panel.vistas}>{(Object.keys(T.vistas) as VistaPelo[]).map((v) => <button key={v} onClick={() => escena.current?.mirarPelo(v)}>{T.vistas[v]}</button>)}</div>
      </div>
      <div className="salon-abajo" ref={abajo}>
        {!sabidas.includes(h) && <p className="salon-pista" role="status">{T.pistas[h === 'degrade' && difumina ? 'difumina' : h]} {h !== 'girar' && (dedo ? T.dosDedos : T.raton)}</p>}
        <div className="salon-ajustes desliza" key={h}>
          {h === 'tijera' && <>{alterno(T.adelante, !todo, () => usar({ todo: false }))}{alterno(T.atravesar, todo, () => usar({ todo: true }))}</>}
          {h === 'maquina' && <>{alterno(T.zonaEntera, zona, cambiarZona)}{!zona && tamanos}<div className="grupo" role="group" aria-label={T.peine}>{[...PEINES, ...(zona ? LARGOS : [])].map((m) => <button key={m} aria-pressed={peine === m} onClick={() => usar({ peine: m })}>{medida(m)}</button>)}</div></>}
          {h === 'degrade' && <>{alterno(T.difuminar, difumina, () => usar({ difumina: !difumina }))}{difumina ? tamanos : <><div className="grupo" role="group" aria-label={T.alturas}>{(Object.keys(ALTURAS) as (keyof typeof ALTURAS)[]).map((k) => <button key={k} onClick={() => { escena.current?.degradar(ALTURAS[k]); if (!sabidas.includes(h)) usar({ sabidas: [...sabidas, h] }); }}>{T[k]}</button>)}</div>{alterno(T.todaLaVuelta, vuelta, () => usar({ vuelta: !vuelta }))}<div className="grupo" role="group" aria-label={T.pisos}>{PISOS.map((m) => <button key={m} aria-pressed={piso === m} onClick={() => usar({ piso: m })}>{medida(m)}</button>)}</div></>}</>}
          {(h === 'entresacar' || h === 'navaja') && <>{alterno(T.zonaEntera, zona, cambiarZona)}{!zona && tamanos}{fuerzas}</>}
          {h === 'crecer' && <>{tamanos}<button disabled={!hayCortes} onClick={sinCortes}>{T.sinCortes}</button></>}
          {h === 'pinza' && <div className="grupo" role="group" aria-label={T.zonas}>{(Object.keys(PINZAS) as Pinza[]).map((z) => <button key={z} aria-pressed={apartadas.includes(z)} onClick={() => apartar(z)}>{T.nombresZonas[z]}</button>)}<button disabled={!apartadas.length} onClick={() => usar({ apartadas: [] })}>{T.soltar}</button></div>}
          {h === 'girar' && <span>{T.pistas.girar}</span>}
        </div>
        <div className="salon-utiles" role="group" aria-label={T.herramientas}>
          {(Object.keys(T.utiles) as Salon['herramienta'][]).map((k) => <button key={k} id={`util-${k}`} aria-pressed={h === k} onClick={() => usar({ herramienta: k })}><Icono de={`util_${k}`} /><span>{T.utiles[k]}</span></button>)}
          <button aria-pressed={espejo} onClick={() => usar({ espejo: !espejo })}><Icono de="espejo" /><span>{T.espejo}</span></button>
        </div>
      </div>
    </section>
  </>);
}
