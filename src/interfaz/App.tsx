import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react';
import catalogo from '../../contenido/prendas.json';
import { Escena, FICHAS, type Seleccion, type Vista } from '../escena/escena.ts';
import { alAzar, DIRECTAS, POR_ID, semilla, type Forma } from '../cuerpo/controles.ts';
import { useHistorial } from '../nucleo/historial.ts';
import { guardar, INICIAL, recuperar, type Personaje, type Tatuaje } from '../nucleo/estado.ts';
import { SECTORES, type Mecha } from '../pelo/pelo.ts';
import { EN_SU_LUGAR, type Puesta } from '../prendas/prenda.ts';
import textos from '../textos.json';
import { Barra } from './Barra.tsx';
import { Mando } from './Mando.tsx';
import { PanelCuerpo } from './PanelCuerpo.tsx';

const PIELES = ['#5a3524', '#8f5a3c', '#b9794f', '#d8a47c', '#efc3a0'], PELOS = ['#17151a', '#3a2a30', '#7a2a1c', '#c79a55', '#c2477f'], TINTAS = ['#1d2430', '#8c2230', '#1f5a4a'];
const SOLAPAS = ['cuerpo', 'ropa', 'pelo', 'tatuaje'] as const; type Solapa = (typeof SOLAPAS)[number];
declare global { interface Window { juego?: { escena: Escena; leer: () => Personaje; poner: (p: Partial<Personaje>) => void; azar: (n: number) => Forma } } }

function Colores({ nombre, lista, valor, alCambiar }: { nombre: string; lista: string[]; valor: string; alCambiar: (c: string) => void }) {
  return (
    <div className="fila" role="group" aria-label={nombre}>
      {lista.map((c, i) => <button key={c} className="color" style={{ background: c }} aria-label={`${nombre} ${i + 1}`} aria-pressed={valor === c} onClick={() => alCambiar(c)} />)}
      <input type="color" aria-label={`${nombre}: otro`} value={valor} onChange={(e) => alCambiar(e.target.value)} />
    </div>
  );
}

/** Qué cambia al arrastrar sobre una zona: «id» o «id|perfil». */
function pistaZona(z: string): string { const [id, perfil] = z.split('|'), d = DIRECTAS.find((k) => k.id === id); if (!d) return ''; const n = (k: string) => POR_ID.get(k.replace('-', ''))!.nombre.toLowerCase(); return `${d.nombre}: ↔ ${n((perfil && d.perfil) || d.x)} · ↕ ${n(d.y)}`; }

export function App() {
  const lienzo = useRef<HTMLCanvasElement>(null), escena = useRef<Escena | null>(null);
  const [p, setP] = useState<Personaje>(() => recuperar() ?? INICIAL), [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [sel, setSel] = useState<Seleccion>(null), [solapa, setSolapa] = useState<Solapa>('cuerpo'), [iman, setIman] = useState(false), [ayuda, setAyuda] = useState(true), [medicion, setMedicion] = useState(''), [simetria, setSimetria] = useState(true), [moldear, setMoldear] = useState(true), [alto, setAlto] = useState(0), [zona, setZona] = useState<string | null>(null);
  const actual = useRef(p); actual.current = p; const traida = useRef<{ id: string; x: number; y: number; activa: boolean } | null>(null);

  const puesta = useCallback((id: string, q: Puesta) => setP((a) => ({ ...a, puestas: a.puestas.map((k) => (k.id === id ? q : k)) })), []);
  const quitar = useCallback((id: string) => { setP((a) => ({ ...a, puestas: a.puestas.filter((k) => k.id !== id) })); setSel(null); }, []);
  const tatuaje = useCallback((n: number, t: Partial<Tatuaje>) => setP((a) => ({ ...a, tatuajes: a.tatuajes.map((k, i) => (i === n ? { ...k, ...t } : k)) })), []);

  const leerForma = useCallback(() => actual.current.cuerpo, []), ponerForma = useCallback((cuerpo: Forma) => setP((a) => ({ ...a, cuerpo })), []);
  const historial = useHistorial<Forma>(leerForma, ponerForma), forma = historial.cambiar;
  useEffect(() => {
    let vivo = true; let e: Escena | null = null; const fallo = (err: unknown) => { console.error(err); if (vivo) setEstado('error'); };
    try { e = new Escena(lienzo.current!, { seleccion: setSel, puesta, quitar, tatuaje, forma, zona: setZona, alto: setAlto }); escena.current = e; const x = e; x.cargar('/f3').then(() => x.aplicar(actual.current)).then(() => { if (!vivo) return; if (new URLSearchParams(location.search).has('medir')) void import('../nucleo/medir.ts').then((m) => m.medir(x, setMedicion)).catch(fallo); else setEstado('listo'); }).catch(fallo); window.juego = { escena: x, leer: () => actual.current, poner: (q) => setP((a) => ({ ...a, ...q })), azar: (n) => alAzar(semilla(n)) }; } catch (err) { fallo(err); }
    return () => { vivo = false; e?.liberar(); escena.current = null; };
  }, [puesta, quitar, tatuaje, forma]);
  useEffect(() => { if (estado !== 'listo') return; escena.current?.aplicar(p).catch((e: unknown) => { console.error(e); setEstado('error'); }); const t = setTimeout(() => guardar(p), 250); return () => clearTimeout(t); }, [p, estado]);
  useEffect(() => { escena.current?.elegir(sel); }, [sel]);
  useEffect(() => { if (escena.current) escena.current.iman = iman; }, [iman]);
  useEffect(() => { escena.current?.modelar(moldear && solapa === 'cuerpo' && !sel, simetria); }, [moldear, solapa, simetria, sel, estado]);

  // ---------- Ropa ----------
  /** Orden de capas: interior, calzado, exterior. Dentro de cada una, la última va por fuera. */
  const poner = (id: string) => { const f = FICHAS.get(id)!; setP((a) => { if (a.puestas.some((q) => q.id === id)) return a; const o = (x: string) => ['interior', 'calzado', 'exterior'].indexOf(FICHAS.get(x)!.capa), n = a.puestas.findIndex((q) => o(q.id) > o(id)), q: Puesta = { id, ...EN_SU_LUGAR, color: f.colores[0] }, l = [...a.puestas]; l.splice(n < 0 ? l.length : n, 0, q); return { ...a, puestas: l }; }); };
  const tomar = (id: string) => (e: PE) => { if (e.button) return; (e.target as Element).releasePointerCapture?.(e.pointerId); traida.current = { id, x: e.clientX, y: e.clientY, activa: false }; };
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const t = traida.current, x = escena.current; if (!t || !x) return; if (!t.activa) { if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6) return; t.activa = true; poner(t.id); setSel({ tipo: 'prenda', id: t.id }); }
      const q = actual.current.puestas.find((k) => k.id === t.id), c = x.enPantalla(t.id); if (q && c) puesta(t.id, x.correr(q, e.clientX - c.x, e.clientY - c.y));
    };
    const soltar = () => { const t = traida.current; traida.current = null; if (!t?.activa) return; const q = actual.current.puestas.find((k) => k.id === t.id); if (q) escena.current?.soltar(q); };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
    return () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar); };
  }, [puesta]);

  // ---------- Mando: lo mismo para prendas y tatuajes ----------
  const correr = useCallback((x: number, y: number) => {
    const e = escena.current, a = actual.current; if (!e || !sel) return;
    if (sel.tipo === 'prenda') { const q = a.puestas.find((k) => k.id === sel.id); if (q) puesta(sel.id, e.correr(q, x, y)); } else { const t = a.tatuajes[sel.n], c = t && e.tatuajeEnPantalla(t); const n = c && e.anclaEn(c.x + x, c.y + y); if (n) tatuaje(sel.n, { ancla: n }); }
  }, [sel, puesta, tatuaje]);
  const accion = useCallback((k: string) => {
    const e = escena.current, a = actual.current; if (!e || !sel) return;
    if (k === 'cerrar') { setSel(null); return; }
    if (sel.tipo === 'tatuaje') { const t = a.tatuajes[sel.n]; if (!t) return; if (k === 'quitar') { setP({ ...a, tatuajes: a.tatuajes.filter((_, i) => i !== sel.n) }); setSel(null); } else if (k === 'centro') tatuaje(sel.n, { giro: 0, tam: 0.12 }); else if (k === 'girarI' || k === 'girarD') tatuaje(sel.n, { giro: t.giro + (k === 'girarI' ? 1 : -1) * 0.0524 }); else if (k === 'agrandar' || k === 'achicar') tatuaje(sel.n, { tam: Math.max(0.03, Math.min(0.4, t.tam * (k === 'agrandar' ? 1.04 : 0.96))) }); else mudar('tatuajes', sel.n, k === 'adelante' ? 1 : -1); return; }
    const i = a.puestas.findIndex((q) => q.id === sel.id), q = a.puestas[i]; if (!q) return;
    if (k === 'quitar') quitar(sel.id); else if (k === 'centro') puesta(sel.id, { ...q, ...EN_SU_LUGAR }); else if (k === 'girarI' || k === 'girarD') puesta(sel.id, e.girarPrenda(q, k === 'girarI' ? 3 : -3)); else if (k === 'agrandar' || k === 'achicar') puesta(sel.id, { ...q, escala: Math.max(0.6, Math.min(1.6, q.escala * (k === 'agrandar' ? 1.02 : 0.98))) }); else mudar('puestas', i, k === 'adelante' ? 1 : -1);
    function mudar(c: 'puestas' | 'tatuajes', de: number, d: number) { const n = de + d; setP((b) => { const l = [...b[c]] as unknown[]; if (n < 0 || n >= l.length) return b; [l[de], l[n]] = [l[n], l[de]]; return { ...b, [c]: l }; }); if (c === 'tatuajes' && n >= 0 && n < a.tatuajes.length) setSel({ tipo: 'tatuaje', n }); }
  }, [sel, puesta, tatuaje, quitar]);
  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (!sel || (e.target as HTMLElement).matches('input')) return; const k = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (k) { e.preventDefault(); const f = e.shiftKey ? 10 : 1; correr(k[0] * f, k[1] * f); } else if (e.key === 'Escape') setSel(null); else if (e.key === 'Delete') accion('quitar'); };
    window.addEventListener('keydown', t); return () => window.removeEventListener('keydown', t);
  }, [sel, correr, accion]);

  const mecha = (s: (typeof SECTORES)[number], m: Partial<Mecha>) => setP((a) => ({ ...a, pelo: { ...a.pelo, [s]: { ...a.pelo[s], ...m } } }));
  const agregarTatuaje = () => { const e = escena.current; if (!e) return; const ancla = e.anclaInicial(); setP((a) => ({ ...a, tatuajes: [...a.tatuajes, { id: 'flor', ancla, tam: 0.12, giro: 0, color: TINTAS[0], opacidad: 0.9 }] })); setSel({ tipo: 'tatuaje', n: p.tatuajes.length }); };
  const nombreSel = sel?.tipo === 'prenda' ? FICHAS.get(sel.id)?.nombre : sel ? `${textos.tatuajeN} ${sel.n + 1}` : '';

  return (
    <main data-estado={estado}>
      <aside inert={estado !== 'listo'}>
        <h1>{textos.titulo}</h1>
        <div className="solapas" role="tablist">{SOLAPAS.map((s) => <button key={s} role="tab" aria-selected={solapa === s} onClick={() => setSolapa(s)}>{textos.solapas[s]}</button>)}</div>
        <div className="panel" role="tabpanel" aria-label={textos.solapas[solapa]}>
          {solapa === 'cuerpo' && <>
            <Colores nombre={textos.piel} lista={PIELES} valor={p.piel} alCambiar={(piel) => setP({ ...p, piel })} />
            <PanelCuerpo forma={p.cuerpo} candados={p.candados} simetria={simetria} moldear={moldear} alto={alto} puedeDeshacer={historial.puedeDeshacer} puedeRehacer={historial.puedeRehacer} deshacer={historial.deshacer} rehacer={historial.rehacer}
              alCambiar={forma} alCandado={(id) => setP((a) => ({ ...a, candados: a.candados.includes(id) ? a.candados.filter((k) => k !== id) : [...a.candados, id] }))} alSimetria={setSimetria} alMoldear={setMoldear} />
          </>}
          {solapa === 'ropa' && <>
            <p>{textos.ropaAyuda}</p>
            {(['exterior', 'interior', 'calzado'] as const).map((capa) => <section key={capa}><h2>{textos.capas[capa]}</h2>
              {catalogo.filter((f) => f.capa === capa).map((f) => { const q = p.puestas.find((k) => k.id === f.id); return (
                <div key={f.id} className="prenda" data-id={f.id}>
                  <button className="percha" aria-pressed={!!q} style={{ '--c': q?.color ?? f.colores[0] } as CSSProperties} onPointerDown={q ? undefined : tomar(f.id)} onClick={() => { if (!p.puestas.some((k) => k.id === f.id)) poner(f.id); setSel({ tipo: 'prenda', id: f.id }); }}>{f.nombre}{q && <small>{textos.puesta}</small>}</button>
                  {q && <Colores nombre={f.nombre} lista={f.colores} valor={q.color} alCambiar={(color) => puesta(f.id, { ...q, color })} />}
                </div>); })}</section>)}
            <label className="marca"><input type="checkbox" checked={iman} onChange={(e) => setIman(e.target.checked)} />{textos.iman}</label>
          </>}
          {solapa === 'pelo' && SECTORES.map((s) => <section key={s}><h2>{textos.sectores[s]}</h2>
            <Barra nombre={textos.mecha.largo} valor={p.pelo[s].largo} min={0.01} max={s === 'flequillo' ? 0.5 : 1.1} inicial={INICIAL.pelo[s].largo} alCambiar={(largo) => mecha(s, { largo })} />
            <Barra nombre={textos.mecha.volumen} valor={p.pelo[s].volumen} min={0} max={1} inicial={INICIAL.pelo[s].volumen} alCambiar={(volumen) => mecha(s, { volumen })} />
            <Barra nombre={textos.mecha.onda} valor={p.pelo[s].onda} min={0} max={1} inicial={INICIAL.pelo[s].onda} alCambiar={(onda) => mecha(s, { onda })} />
            <Colores nombre={`${textos.mecha.color}, ${textos.sectores[s]}`} lista={PELOS} valor={p.pelo[s].color} alCambiar={(color) => mecha(s, { color })} /></section>)}
          {solapa === 'tatuaje' && <>
            <p>{textos.tatuajeAyuda}</p><button onClick={agregarTatuaje}>{textos.agregar}</button>
            {p.tatuajes.map((t, n) => <section key={n}><button className="percha" aria-pressed={sel?.tipo === 'tatuaje' && sel.n === n} style={{ '--c': t.color } as CSSProperties} onClick={() => setSel({ tipo: 'tatuaje', n })}>{textos.tatuajeN} {n + 1}</button>
              <Barra nombre={textos.tam} valor={t.tam} min={0.03} max={0.4} inicial={0.12} alCambiar={(tam) => tatuaje(n, { tam })} /><Barra nombre={textos.opacidad} valor={t.opacidad} min={0} max={1} inicial={0.9} alCambiar={(opacidad) => tatuaje(n, { opacidad })} />
              <Colores nombre={`${textos.tatuajeN} ${n + 1}`} lista={TINTAS} valor={t.color} alCambiar={(color) => tatuaje(n, { color })} /></section>)}
          </>}
          <p className="creditos">{textos.creditos}</p>
        </div>
      </aside>
      <div className="lienzo" onPointerDown={() => setAyuda(false)}>
        <canvas ref={lienzo} role="img" aria-label={textos.personaje} />
        <nav aria-label="Vistas">{(Object.keys(textos.vistas) as Vista[]).map((v) => <button key={v} onClick={() => escena.current?.vista(v)}>{textos.vistas[v]}</button>)}</nav>
        {estado !== 'listo' ? <p className="aviso" role="status">{(estado === 'cargando' && medicion) || textos[estado]}</p> : zona ? <p className="pista">{pistaZona(zona)}</p> : !sel && ayuda && <p className="pista">{solapa === 'cuerpo' && moldear ? textos.cuerpo.ayuda : textos.ayuda}</p>}
        {sel && estado === 'listo' && <Mando nombre={nombreSel ?? ''} correr={correr} accion={accion} />}
      </div>
    </main>
  );
}
