import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as KE, type PointerEvent as PE, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { aHsl, aHsv, aRgb, deHsl, deHsv, deRgb, leerHex, type Terna } from '../nucleo/color.ts';
import { useGustos } from '../nucleo/gustos.ts';
import textos from '../textos.json';
import { avisar, pedirColor } from './avisos.ts';
import { Barra } from './Barra.tsx';
import { Icono } from './Iconos.tsx';

const T = textos.color, LADO = 104, ZOOM = 5;
/** Lupa corrida respecto del dedo para que no la tape. Nunca sale de la pantalla. */
export function Lupa({ x, y, color, children }: { x: number; y: number; color: string; children?: ReactNode }) {
  const m = LADO / 2 + 6, arriba = y - 96 > m, cx = arriba ? x : x + (x > innerWidth / 2 ? -1 : 1) * 104, cy = arriba ? y - 96 : y;
  return createPortal(<div className="lupa" aria-hidden="true" style={{ left: Math.max(m, Math.min(innerWidth - m, cx)), top: Math.max(m, Math.min(innerHeight - m - 20, cy)) }}><div className="vidrio" style={{ background: color }}>{children}<i style={{ background: color }} /></div><b>{color}</b></div>, document.body);
}

type Dato = { nombre: string; valor: string; alCambiar: (c: string) => void; opacidad?: number; alOpacidad?: (o: number) => void };
type Modo = 'HEX' | 'RGB' | 'HSL';
/** El único selector de color del juego: anillo de tono, cuadrado de pureza y brillo, campos, favoritos, recientes y cuentagotas. */
export function Selector({ nombre, valor, alCambiar, opacidad, alOpacidad }: Dato) {
  const [hsv, setHsv] = useState<Terna>(() => aHsv(valor)), [texto, setTexto] = useState(valor), [modo, setModo] = useState<Modo>('HEX'), [toque, setToque] = useState<{ x: number; y: number; fx: number; fy: number; ancho: number } | null>(null);
  const propio = useRef(valor), caja = useRef<HTMLDivElement>(null), parte = useRef<'anillo' | 'cuadro'>('anillo'), { recientes, favoritos, usar, favorito } = useGustos();
  useEffect(() => { setTexto(valor); if (valor !== propio.current) { propio.current = valor; const n = aHsv(valor); setHsv((h) => [n[1] ? n[0] : h[0], n[2] ? n[1] : h[1], n[2]]); } }, [valor]);
  // Pasa a recientes cuando se deja quieto, no en cada paso del dedo
  const primero = useRef(true); useEffect(() => { if (primero.current) { primero.current = false; return; } const t = setTimeout(() => usar(valor), 700); return () => clearTimeout(t); }, [valor, usar]);
  useEffect(() => { caja.current?.scrollIntoView({ block: 'nearest' }); }, []);
  const poner = (x: Terna) => { setHsv(x); const c = deHsv(x); propio.current = c; alCambiar(c); };
  const mover = (e: PE) => {
    const b = caja.current!.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height, lim = (k: number) => Math.max(0, Math.min(1, (k - 0.24) / 0.52)); let x: Terna, fx = u, fy = v;
    if (parte.current === 'anillo') { const h = (Math.atan2(0.5 - v, u - 0.5) / (2 * Math.PI) + 1) % 1; x = [h, hsv[1] < 0.02 ? 1 : hsv[1], hsv[2] < 0.05 ? 0.8 : hsv[2]]; fx = 0.5 + Math.cos(h * 2 * Math.PI) * 0.44; fy = 0.5 - Math.sin(h * 2 * Math.PI) * 0.44; } else { x = [hsv[0], lim(u), 1 - lim(v)]; fx = 0.24 + x[1] * 0.52; fy = 0.76 - x[2] * 0.52; }
    poner(x); setToque({ x: e.clientX, y: e.clientY, fx, fy, ancho: b.width });
  };
  const flechas = (a: 'anillo' | 'cuadro') => (e: KE) => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]; if (!d) return; e.preventDefault(); const f = e.shiftKey ? 5 : 1, l = (k: number) => Math.max(0, Math.min(1, k)); poner(a === 'anillo' ? [(hsv[0] + ((d[0] + d[1]) * f) / 180 + 1) % 1, hsv[1], hsv[2]] : [hsv[0], l(hsv[1] + d[0] * 0.01 * f), l(hsv[2] + d[1] * 0.01 * f)]); };
  const puro = deHsv([hsv[0], 1, 1]), ang = hsv[0] * 2 * Math.PI, dibujo = <><div className="anillo" /><div className="cuadro" style={{ '--puro': puro } as CSSProperties} /></>;
  const campos: [string, number, number][] = modo === 'RGB' ? aRgb(valor).map((v, i) => ['RVA'[i], v, 255]) : aHsl(valor).map((v, i) => [T.hsl[i], Math.round(v * (i ? 100 : 360)), i ? 100 : 360]);
  const campo = (i: number, v: number) => { const n = campos.map((c) => c[1]); n[i] = Math.max(0, Math.min(campos[i][2], v || 0)); alCambiar(modo === 'RGB' ? deRgb(n as Terna) : deHsl([(n[0] % 360) / 360, n[1] / 100, n[2] / 100])); };
  const muestras = (t: string, l: string[]) => l.length > 0 && <div className="fila" role="group" aria-label={t}><small>{t}</small>{l.map((c) => <button key={c} className="color" style={{ background: c }} aria-label={`${t}: ${c}`} aria-pressed={c === valor} onClick={() => alCambiar(c)} />)}</div>;
  const esFavorito = favoritos.includes(valor);
  return (
    <div className="selector" role="group" aria-label={nombre}>
      <div className="disco" ref={caja} onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(), r = Math.hypot((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5); if (r > 0.52) return; parte.current = r > 0.375 ? 'anillo' : 'cuadro'; e.currentTarget.setPointerCapture(e.pointerId); mover(e); }} onPointerMove={(e) => { if (toque) mover(e); }} onPointerUp={() => setToque(null)} onPointerCancel={() => setToque(null)}>
        {dibujo}
        <i className="marca-color" role="slider" tabIndex={0} aria-label={`${nombre}: ${T.tono}`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(hsv[0] * 360)} onKeyDown={flechas('anillo')} style={{ left: `${50 + Math.cos(ang) * 44}%`, top: `${50 - Math.sin(ang) * 44}%`, background: puro }} />
        <i className="marca-color" role="slider" tabIndex={0} aria-label={`${nombre}: ${T.brillo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hsv[2] * 100)} aria-valuetext={`${Math.round(hsv[1] * 100)} %, ${Math.round(hsv[2] * 100)} %`} onKeyDown={flechas('cuadro')} style={{ left: `${24 + hsv[1] * 52}%`, top: `${76 - hsv[2] * 52}%`, background: valor }} />
      </div>
      {toque && <Lupa x={toque.x} y={toque.y} color={valor}><div className="aumento" style={{ width: toque.ancho * ZOOM, height: toque.ancho * ZOOM, left: LADO / 2 - 4 - toque.fx * toque.ancho * ZOOM, top: LADO / 2 - 4 - toque.fy * toque.ancho * ZOOM }}>{dibujo}</div></Lupa>}
      <div className="datos"><div className="fila modos"><span role="group" aria-label={T.modo}>{(['HEX', 'RGB', 'HSL'] as const).map((m) => <button key={m} aria-pressed={modo === m} onClick={() => setModo(m)}>{m}</button>)}</span></div>
      <div className="fila campos">{modo === 'HEX' ? <input type="text" inputMode="text" spellCheck={false} aria-label={`${nombre}: ${T.codigo}`} maxLength={7} value={texto} onChange={(e) => { setTexto(e.target.value); const c = e.target.value.replace('#', '').length === 6 && leerHex(e.target.value); if (c) alCambiar(c); }} onBlur={() => { const c = leerHex(texto); if (c && c !== valor) alCambiar(c); setTexto(c ?? valor); }} />
        : campos.map(([n, v, max], i) => <label key={modo + n}>{n}<input type="number" inputMode="numeric" min={0} max={max} aria-label={`${nombre}: ${n}`} value={v} onChange={(e) => campo(i, Number(e.target.value))} /></label>)}</div>
      <div className="fila"><button className="redondo" aria-label={T.favorito} title={T.favorito} aria-pressed={esFavorito} onClick={() => favorito(valor)}><Icono de="estrella" lleno={esFavorito} /></button><button className="con-icono" onClick={() => { avisar(T.goteroAyuda); void pedirColor().then((c) => { if (c) alCambiar(c); }); }}><Icono de="gotero" />{T.gotero}</button></div></div>
      {alOpacidad && <Barra nombre={T.opacidad} valor={opacidad ?? 1} min={0} max={1} paso={0.01} inicial={1} alCambiar={alOpacidad} />}
      {muestras(T.favoritos, favoritos)}{muestras(T.recientes, recientes)}
    </div>);
}
/** Selector plegado detrás del color actual. */
export function Color(d: Dato) { const [abierto, setAbierto] = useState(false); return <details className="color-plegado" open={abierto} onToggle={(e) => setAbierto(e.currentTarget.open)}><summary style={{ '--c': d.valor } as CSSProperties}>{d.nombre}</summary>{abierto && <Selector {...d} />}</details>; }
/** Muestras rápidas y, detrás de la última, el selector completo. */
export function Colores({ lista, ...d }: Dato & { lista: string[] }) {
  const [abierto, setAbierto] = useState(false);
  return (<>
    <div className="fila" role="group" aria-label={`${d.nombre}: ${T.rapidos}`}>{lista.map((c, i) => <button key={c} className="color" style={{ background: c }} aria-label={`${d.nombre} ${i + 1}`} aria-pressed={d.valor === c} onClick={() => d.alCambiar(c)} />)}<button className="color otro" aria-expanded={abierto} aria-label={`${d.nombre}: ${T.otro}`} title={T.otro} onClick={() => setAbierto(!abierto)}><span style={{ background: d.valor }} /></button></div>
    {abierto && <Selector {...d} />}
  </>);
}
