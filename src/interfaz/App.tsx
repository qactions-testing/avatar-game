import { colorInicial } from '../prendas/colores.ts';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as KE, type CSSProperties, type PointerEvent as PE } from 'react';
import cuerpos from '../../contenido/cuerpos.json';
import caras from '../../contenido/caras.json';
import { Escena, FICHAS, type Avisos, type Seleccion, type Vista } from '../escena/escena.ts';
import { alAzar, caraAlAzar, DIRECTAS, POR_ID, reemplazar, semilla, type Forma } from '../cuerpo/controles.ts';
import { hayCortes, MECHONES_MAX, ponerEstilo, sinCortes, type Peinado } from '../pelo/peinado.ts';
import estilos from '../../contenido/pelos.json';
import { empezarDeCero, escucharGestos, useJuego } from '../nucleo/juego.ts';
import { MARCAS, type Personaje, type Tatuaje } from '../nucleo/estado.ts';
import { EN_SU_LUGAR, LOGOS_MAX, type Logo, type Puesta } from '../prendas/prenda.ts';
import textos from '../textos.json';
import { Barra } from './Barra.tsx';
import { Mando } from './Mando.tsx';
import { PanelForma } from './PanelForma.tsx';
import { PanelOjos } from './PanelOjos.tsx';
import { PanelPelo, useSalon } from './PanelPelo.tsx';
import { apartar, paraCortar, Peluqueria, usePeluqueria } from './Peluqueria.tsx';
import { TonosPiel } from './PanelPiel.tsx';
import { avisar, useAvisos } from './avisos.ts';
import { Color, Colores } from './Color.tsx';
import { Dialogo } from './Dialogo.tsx';
import { Gotero } from './Gotero.tsx';
import { Guardados } from './Guardados.tsx';
import { Guias, useGuia } from './Guias.tsx';
import { useGustos } from '../nucleo/gustos.ts';
import { Icono } from './Iconos.tsx';
import { arreglo, nivel, sobreElPantalon, validarPuestas } from '../prendas/vestir.ts';
import { buscarLugar, lugaresDe, TAMANO } from '../marcas/calco.ts';
import { LOGOS } from '../marcas/marcas.ts';
import { AJENAS, guardarMaterial, MATERIAL, registrar } from '../marcas/material.ts';
import type { Probador } from './Importador.tsx';
import { nombreTatuaje, PanelTatuajes } from './PanelTatuajes.tsx';
import { PanelMaquillaje } from './PanelMaquillaje.tsx';
import { TATUAJES } from '../pintura/tatuajes.ts';
import { prepararSinConexion } from '../nucleo/sinconexion.ts';
import { escucharCambios, sonar, zumbar } from '../nucleo/sonido.ts';
import { Opciones } from './Opciones.tsx';
import { Tutorial } from './Tutorial.tsx';
import { PanelEscena } from './PanelEscena.tsx';
import { Ropero } from './Ropero.tsx';
import { JOYAS, JOYAS_MAX, lugarUnico, TAM_JOYA, type Joya } from '../joyas/joyas.ts';
import { ojosAlAzar, peloAlAzar, pielAlAzar, velloAlAzar } from '../nucleo/azar.ts';
import { colorMarca } from '../render/rasgos.ts';

/** Grado, en radianes. */
/** Secciones que dejan la cámara cerca. */ const CERCA: Solapa[] = ['cara', 'piel', 'ojos', 'pelo', 'maquillaje'];
const GRADO = Math.PI / 180, TECLAS: Record<string, string> = { q: 'girarI', Q: 'girarI', e: 'girarD', E: 'girarD', '+': 'agrandar', '-': 'achicar' };
const SOLAPAS = ['cuerpo', 'cara', 'piel', 'ojos', 'pelo', 'ropa', 'maquillaje', 'tatuaje', 'escena', 'guardados'] as const; export type Solapa = (typeof SOLAPAS)[number];
declare global { interface Window { juego?: { escena: Escena; leer: () => Personaje; poner: (p: Partial<Personaje>) => void; azar: (n: number) => Forma; azarCara: (n: number) => Rasgos; peinado: (e: unknown) => Peinado } } }

/** Lo que cambia una cara completa: forma, piel, ojos y colores de vello. */
type Rasgos = Pick<Personaje, 'cuerpo' | 'piel' | 'ojos' | 'tonos'>;
/** Cara completa al azar. Respeta candados y no toca el cuerpo. */
function otraCara(a: Personaje, r: () => number = Math.random): Rasgos { const c = caraAlAzar(r, (a.cuerpo.figura ?? 0) > 0.5), k = a.candados, tonos = velloAlAzar(r, c.hondo); return { cuerpo: reemplazar(reemplazar(a.cuerpo, c.forma, k, 'cara'), c.forma, k, 'piel'), piel: k.includes('piel') ? a.piel : pielAlAzar(r, c), ojos: k.includes('ojos') ? a.ojos : ojosAlAzar(r, c.hondo), tonos }; }

interface Cara { nombre: string; valores: Record<string, number | undefined>; piel: string; ojos: Personaje['ojos']['i']; tonos: Personaje['tonos'] }
/** Cara predefinida: rasgos, piel, ojos y vello, salvo lo que tenga candado. */
function ponerCara(a: Personaje, c0: unknown): Rasgos { const c = c0 as Cara, k = a.candados, f = c.valores as Forma; return { cuerpo: reemplazar(reemplazar(a.cuerpo, f, k, 'cara'), f, k, 'piel'), piel: k.includes('piel') ? a.piel : c.piel, ojos: k.includes('ojos') ? a.ojos : { i: c.ojos, d: c.ojos }, tonos: c.tonos }; }

/** Las prendas que llegaron de la carpeta o de un paquete todavía no tienen foto para el ropero. */
async function completarFotos(e: Escena): Promise<void> { for (const m of [...MATERIAL.values()]) if (m.modelo && !m.foto && AJENAS.has(m.id)) try { const x = { ...m, foto: await e.fotoDe(m.id) }; e.soltarPieza(m.id); await registrar(x); await guardarMaterial(x); } catch (err) { console.warn(err); } await e.aplicar(actual.current); }

/** Qué cambia al arrastrar sobre una zona: «id» o «id|perfil». */
function pistaZona(z: string): string { const [id, perfil] = z.split('|'), d = [...DIRECTAS.cuerpo, ...DIRECTAS.cara].find((k) => k.id === id); if (!d) return ''; const n = (k: string) => POR_ID.get(k.replace('-', ''))!.nombre.toLowerCase(); return `${d.nombre}: ↔ ${n((perfil && d.perfil) || d.x)} · ↕ ${n(d.y)}`; }

const actual = { get current() { return useJuego.getState().p; } };
/** En pantallas chicas el mando arranca plegado al elegir desde el ropero. */
const chica = () => matchMedia('(max-height: 520px), (max-width: 700px)').matches;
export function App() {
  const lienzo = useRef<HTMLCanvasElement>(null), escena = useRef<Escena | null>(null);
  const { p, antes, despues, editar: setP, fijar, deshacer, rehacer } = useJuego(), { gotero, aviso } = useAvisos(), [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [sel, setSel] = useState<Seleccion>(null), [solapa, setSolapa] = useState<Solapa>('cuerpo'), [ayuda, setAyuda] = useState(true), [medicion, setMedicion] = useState(''), [simetria, setSimetria] = useState(true), [moldear, setMoldear] = useState(true), [alto, setAlto] = useState(0), [zona, setZona] = useState<string | null>(null), [panel, setPanel] = useState(true), [mando, setMando] = useState(true);
   const traida = useRef<{ id: string; /** Lugar en la lista, si es una joya. */ joya?: number; /** Tatuaje: su lugar, o -1 hasta que toca la piel. */ tat?: number; x: number; y: number; activa: boolean; /** Con el dedo: se mantuvo apretada y ya se puede llevar en cualquier dirección. */ lista: boolean; reloj: number } | null>(null);

  const { iman, guia, fluidez } = useGustos(), llevando = useGuia((s) => !!s.g?.llevando);
  const herramienta = useSalon((s) => s.herramienta);
  const corte = useCallback((r: Parameters<Avisos['corte']>[0]) => setP((a) => ({ ...a, pelo: { ...a.pelo, ...r } })), []), salon = usePeluqueria((s) => s.abierta) && solapa === 'pelo';
  const mechon = useCallback((raiz: [number, number, number] | null) => { if (!raiz) { avisar(textos.pelo.sinMechon); return; } const { color, radio } = useSalon.getState(), a = actual.current.pelo; setP({ pelo: { ...a, mechones: [...a.mechones, { raiz, radio, color }].slice(-MECHONES_MAX) } }); }, []);
  const puesta = useCallback((id: string, q: Puesta) => setP((a) => ({ ...a, puestas: a.puestas.map((k) => (k.id === id ? q : k)) })), []);
  const quitar = useCallback((id: string) => { setP((a) => ({ ...a, puestas: a.puestas.filter((k) => k.id !== id) })); setSel(null); }, []);
  const tatuaje = useCallback((n: number, t: Partial<Tatuaje>) => setP((a) => ({ ...a, tatuajes: a.tatuajes.map((k, i) => (i === n ? { ...k, ...t } : k)) })), []);

  const quitarTatuaje = useCallback((n: number) => { setP((a) => ({ ...a, tatuajes: a.tatuajes.filter((_, i) => i !== n) })); setSel(null); }, []);
  const joya = useCallback((n: number, j: Partial<Joya>) => setP((a) => ({ ...a, joyas: a.joyas.map((k, i) => (i === n ? { ...k, ...j } : k)) })), []);
  const quitarJoya = useCallback((n: number) => { setP((a) => ({ ...a, joyas: a.joyas.filter((_, i) => i !== n) })); setSel(null); }, []);

  const logo = useCallback((id: string, n: number, l: Partial<Logo>) => setP((a) => ({ ...a, puestas: a.puestas.map((q) => (q.id === id ? { ...q, logos: arreglo(q).logos.map((k, i) => (i === n ? { ...k, ...l } : k)) } : q)) })), []);

  const rasgos = useCallback((r: Partial<Rasgos>) => setP(r), []), forma = useCallback((cuerpo: Forma) => setP({ cuerpo }), []);
  useEffect(() => {
    let vivo = true; let e: Escena | null = null; const fallo = (err: unknown) => { console.error(err); if (vivo) setEstado('error'); };
    try { e = new Escena(lienzo.current!, { seleccion: (s) => { setSel(s); setMando(true); }, puesta, quitar, tatuaje, quitarTatuaje, joya, quitarJoya, logo, forma, zona: setZona, alto: setAlto, gesto: (g) => usePeluqueria.setState((s) => (g?.puntos.length && !s.sabidas.includes(s.herramienta) ? { gesto: g, sabidas: [...s.sabidas, s.herramienta] } : { gesto: g })), corte, sinEfecto: (q) => avisar(textos.peluqueria[({ corte: 'sinCorte', crecer: 'sinCrecer', pelo: 'sinPelo', maquina: 'sinRaiz', tapado: 'tapado', atado: 'atado', maximo: 'maximo', puntas: 'puntas', corto: 'corto', parejo: 'parejo' } as const)[q]]), pinza: apartar, suena: (q) => { if (q === 'zumba') zumbar(true); else if (q === 'calla') zumbar(false); else sonar(q); }, mechon, guia: (g) => { if (g?.enLugar && useGuia.getState().g?.enLugar === false) sonar('encastre'); useGuia.setState({ g }); } }, () => actual.current); escena.current = e; const x = e; x.cargar('/f3').then(() => x.aplicar(actual.current)).then(() => completarFotos(x)).then(() => { if (!vivo) return; if (new URLSearchParams(location.search).has('medir')) void import('../nucleo/medir.ts').then((m) => m.medir(x, setMedicion)).catch(fallo); else { setEstado('listo'); x.preparar().catch(console.warn); } }).catch(fallo); window.juego = { escena: x, leer: () => actual.current, poner: (q) => fijar(q), azarCara: (n) => otraCara({ ...actual.current, cuerpo: {}, candados: [] }, semilla(n)), azar: (n) => alAzar(semilla(n)), peinado: (x) => ponerEstilo(actual.current.pelo, x) }; } catch (err) { fallo(err); }
    return () => { vivo = false; e?.liberar(); escena.current = null; };
  }, [puesta, quitar, tatuaje, quitarTatuaje, joya, quitarJoya, logo, forma, corte, mechon]);
  const [opciones, setOpciones] = useState(false); const [recorrido, setRecorrido] = useState(() => !useGustos.getState().visto); useEffect(() => { if (estado === 'listo') void prepararSinConexion(); }, [estado]); useEffect(escucharCambios, []);
  useEffect(() => { if (estado !== 'listo') return; escena.current?.aplicar(salon ? paraCortar(p) : p).catch((e: unknown) => { console.error(e); setEstado('error'); }); }, [p, estado, salon]);
  // El lugar se baja aparte: si falla, el resto sigue
  useEffect(() => { if (estado !== 'listo') return; const e = escena.current!, tarda = window.setTimeout(() => avisar(textos.escena.trayendo), 500); e.fondo(p.fondo).catch((x: unknown) => { console.warn(x); avisar(textos.escena.fondoFalla); if (actual.current.fondo === p.fondo) fijar({ fondo: e.fondoPuesto }); }).finally(() => clearTimeout(tarda)); }, [p.fondo, estado, fijar]);
  // La pose va donde no se edita el cuerpo: ahí todo trabaja en la postura quieta
  useEffect(() => { escena.current?.posar(solapa === 'escena' || solapa === 'guardados'); }, [solapa, estado]);
  useEffect(() => { if (estado === 'listo') escena.current?.fluidez(fluidez); }, [fluidez, estado]);
  useEffect(() => escucharGestos(window), []);
  // Deshacer puede sacar lo que estaba elegido
  useEffect(() => { if (sel && (sel.tipo === 'prenda' ? !p.puestas.some((q) => q.id === sel.id) : sel.tipo === 'logo' ? !p.puestas.some((q) => q.id === sel.id && arreglo(q).logos[sel.n]) : sel.tipo === 'joya' ? !p.joyas[sel.n] : !p.tatuajes[sel.n])) setSel(null); }, [p, sel]);
  useEffect(() => { escena.current?.elegir(sel); }, [sel]);
  // Si el mando pisa al personaje, el personaje se corre al lugar libre
  useEffect(() => { const m = document.querySelector('.mando')?.getBoundingClientRect(), c = lienzo.current!.getBoundingClientRect(); escena.current?.correrVista(m && m.left < c.left + c.width / 2 + 70 ? m.left - c.left : undefined); }, [sel, mando, gotero, panel, estado]);
  useEffect(() => { if (escena.current) Object.assign(escena.current, { iman, guiar: guia }); }, [iman, guia, estado]);
  useEffect(() => { escena.current?.modelar(moldear && (solapa === 'cuerpo' || solapa === 'cara') && !sel, simetria, solapa === 'cara' ? 'cara' : 'cuerpo'); }, [moldear, solapa, simetria, sel, estado]);

  // Tijera y pincel solo mientras se está en la solapa de pelo
  useEffect(() => { escena.current?.usar(solapa === 'pelo' ? herramienta : null); if (solapa !== 'pelo') useSalon.setState({ herramienta: null }); else if (herramienta) setSel(null); }, [herramienta, solapa, estado]);

  // ---------- Ropa ----------
  /** Orden de capas: interior, calzado, exterior, accesorios. Dentro de cada una, la última va por fuera. */
  const poner = (id: string) => { const f = FICHAS.get(id)!; setP((b) => { if (b.puestas.some((q) => q.id === id)) return b; /* un corpiño reemplaza al otro */ const a = f.lugar ? { ...b, puestas: b.puestas.filter((q) => FICHAS.get(q.id)?.lugar !== f.lugar), joyas: b.joyas.filter((j) => lugarUnico(JOYAS.get(j.id)!) !== f.lugar) } : b, n = a.puestas.findIndex((q) => nivel(FICHAS.get(q.id)!) > nivel(f)), [q] = validarPuestas([{ id, ...EN_SU_LUGAR, color: colorInicial(f) }]), l = [...a.puestas]; l.splice(n < 0 ? l.length : n, 0, q); return { ...a, puestas: f.lugar === 'pies' || f.corte?.dobla === 'piernas' ? sobreElPantalon(l) : l }; }); };
  /** Suma una joya en su lugar de siempre y la deja elegida. Devuelve su lugar en la lista. */
  const ponerJoya = (id: string): number => { const e = escena.current, n = actual.current.joyas.length; if (!e) return -1; if (n >= JOYAS_MAX) { avisar(textos.joyas.lleno.replace('{n}', String(JOYAS_MAX))); return -1; } const j = e.nuevaJoya(id); const u = lugarUnico(JOYAS.get(id)!), libre = (k: Joya) => !u || lugarUnico(JOYAS.get(k.id)!) !== u, m = actual.current.joyas.filter(libre).length; /* un sombrero reemplaza al otro */ setP((a) => ({ ...a, puestas: u ? a.puestas.filter((q) => FICHAS.get(q.id)?.lugar !== u) : a.puestas, joyas: [...a.joyas.filter(libre), j] })); setSel({ tipo: 'joya', n: m }); setMando(!chica()); return m; };
  /** Suma un tatuaje donde está mirando la cámara, o en el punto indicado. Devuelve su lugar en la lista. */
  const ponerTatuaje = (id: string, en?: Tatuaje['ancla']): number => { const e = escena.current, n = actual.current.tatuajes.length; if (!e) return -1; const ancla = en ?? e.anclaALaVista(); setP((a) => ({ ...a, tatuajes: [...a.tatuajes, { id, ancla, tam: TATUAJES.get(id)?.tam ?? 0.12, giro: 0, color: '', opacidad: 0.92 }] })); setSel({ tipo: 'tatuaje', n }); setMando(!chica()); return n; };
  const tomar = (id: string) => (e: PE) => { if (e.button) return; (e.target as Element).releasePointerCapture?.(e.pointerId); const dedo = e.pointerType !== 'mouse', t = { id, x: e.clientX, y: e.clientY, activa: false, lista: !dedo, reloj: 0 }; clearTimeout(traida.current?.reloj); if (dedo) t.reloj = window.setTimeout(() => { t.lista = true; navigator.vibrate?.(15); }, 260); traida.current = t; };
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const t = traida.current, x = escena.current; if (!t || !x) return; if (!t.activa) { const dx = Math.abs(e.clientX - t.x), dy = Math.abs(e.clientY - t.y); if (Math.hypot(dx, dy) < 6) return; if (!t.lista && dy >= dx) { clearTimeout(t.reloj); traida.current = null; return; } /* vertical y sin esperar: es la lista que se desliza */ clearTimeout(t.reloj); t.activa = true; if (t.id.startsWith('tat:')) t.tat = -1; else if (JOYAS.has(t.id)) { t.joya = ponerJoya(t.id); if (t.joya < 0) { traida.current = null; return; } } else poner(t.id); if (t.joya === undefined && t.tat === undefined) setSel({ tipo: 'prenda', id: t.id }); setMando(!chica()); }
      if (t.tat !== undefined) { const ancla = x.anclaEn(e.clientX, e.clientY); if (!ancla) return; if (t.tat < 0) t.tat = ponerTatuaje(t.id.slice(4), ancla); else tatuaje(t.tat, { ancla }); return; }
      if (t.joya !== undefined) { x.llevarJoya(t.joya, e.clientX, e.clientY); return; } const q = actual.current.puestas.find((k) => k.id === t.id); if (q) x.llevar(q, e.clientX, e.clientY);
    };
    const soltar = (e: PointerEvent) => { const t = traida.current; traida.current = null; clearTimeout(t?.reloj); if (!t?.activa) return; const fin = e.type === 'pointerup' ? [e.clientX, e.clientY] : []; if (t.tat !== undefined) { if (t.tat >= 0 && fin.length) escena.current?.soltarTatuaje(t.tat, fin[0], fin[1]); return; } if (t.joya !== undefined) { escena.current?.soltarJoya(t.joya, ...fin); return; } void escena.current?.soltar(t.id, () => actual.current.puestas.find((k) => k.id === t.id), ...fin); };
    // Prenda en la mano: el panel no se desliza
    const quieto = (e: TouchEvent) => { if (traida.current?.lista && e.cancelable) e.preventDefault(); };
    window.addEventListener('touchmove', quieto, { passive: false }); window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
    return () => { window.removeEventListener('touchmove', quieto); window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar); };
  }, [puesta]);

  // ---------- Logos y material propio ----------
  const lugarDe = (id: string, l: Parameters<typeof buscarLugar>[1]) => { const z = escena.current?.prendaDe(id); return z ? buscarLugar(z, l) : null; };
  const ponerLogo = (id: string, cual: string) => { const q = actual.current.puestas.find((k) => k.id === id), f = FICHAS.get(id), d = LOGOS.get(cual); if (!q || !f || !d) return; const l = arreglo(q).logos.slice(0, LOGOS_MAX - 1), en = lugaresDe(f)[0], donde = lugarDe(id, en); if (!donde) return; puesta(id, { ...q, logos: [...l, { id: cual, ...donde, tam: d.continuo ? 0.2 : TAMANO[en], giro: 0, acabado: 'estampado', tinta: null, fondo: '#ffffff', repite: !!d.continuo }] }); setSel({ tipo: 'logo', id, n: l.length }); };
  const probador = useMemo<Probador>(() => ({
    mostrar: async (id) => { const e = escena.current; if (!e) return; e.soltarPieza(id); if (!actual.current.puestas.some((q) => q.id === id)) { const f = FICHAS.get(id)!, [q] = validarPuestas([{ id, ...EN_SU_LUGAR, color: f.colores[0] }]); fijar((a) => ({ ...a, puestas: [...a.puestas, q] })); } setSel(null); await e.aplicar(actual.current); },
    sacar: (id) => escena.current?.soltarPieza(id), cambiar: (de, a) => { useJuego.getState().reemplazarPrenda(de, a); }, foto: async (id) => (await escena.current?.fotoDe(id)) ?? '', completar: async () => { if (escena.current) await completarFotos(escena.current); },
  }), []);

  // ---------- Mando: lo mismo para prendas, logos y tatuajes ----------
  const correr = useCallback((x: number, y: number) => {
    const e = escena.current, a = actual.current; if (!e || !sel) return;
    if (sel.tipo === 'prenda') { const q = a.puestas.find((k) => k.id === sel.id); if (q) { puesta(sel.id, e.correr(q, x, y)); e.guiarRato(sel.id); } } else if (sel.tipo === 'logo') { const q = a.puestas.find((k) => k.id === sel.id), l = q && arreglo(q).logos[sel.n], c = l && e.logoEnPantalla(sel.id, l), d = c && e.telaEn(sel.id, c.x + x, c.y + y); if (d) logo(sel.id, sel.n, d); } else if (sel.tipo === 'joya') { const j = a.joyas[sel.n], c = j && e.joyaEnPantalla(j), n = c && e.joyaEn(j, c.x + x, c.y + y); if (n) joya(sel.n, { ancla: n }); } else { const t = a.tatuajes[sel.n], c = t && e.tatuajeEnPantalla(t); const n = c && e.anclaEn(c.x + x, c.y + y); if (n) tatuaje(sel.n, { ancla: n }); }
  }, [sel, puesta, tatuaje, joya, logo]);
  const accion = useCallback((k: string, f = 1) => {
    const e = escena.current, a = actual.current; if (!e || !sel) return;
    if (k === 'cerrar') { setSel(null); return; }
    if (sel.tipo === 'tatuaje') { const t = a.tatuajes[sel.n]; if (!t) return; const m = MARCAS.includes(t.id); if (k === 'quitar') quitarTatuaje(sel.n); else if (k === 'centro') tatuaje(sel.n, { giro: 0, ...(!m && { tam: TATUAJES.get(t.id)?.tam ?? 0.12 }) }); else if (k === 'girarI' || k === 'girarD') tatuaje(sel.n, { giro: t.giro + (k === 'girarI' ? 1 : -1) * f * GRADO }); else if (k === 'agrandar' || k === 'achicar') tatuaje(sel.n, { tam: Math.max(m ? 0.003 : 0.01, Math.min(m ? 0.2 : 0.6, t.tam * (k === 'agrandar' ? 1 + f * 0.02 : 1 - f * 0.02))) }); else mudar('tatuajes', sel.n, k === 'adelante' ? 1 : -1); return; }
    if (sel.tipo === 'joya') { const j = a.joyas[sel.n]; if (!j) return; if (k === 'quitar') quitarJoya(sel.n); else if (k === 'centro') joya(sel.n, { giro: 0, tam: 1, ancla: e.lugarJoya(j.id) }); else if (k === 'girarI' || k === 'girarD') joya(sel.n, { giro: j.giro + (k === 'girarI' ? f : -f) }); else if (k === 'agrandar' || k === 'achicar') joya(sel.n, { tam: Math.max(TAM_JOYA[0], Math.min(TAM_JOYA[1], j.tam * (1 + (k === 'agrandar' ? f : -f) * 0.02))) }); else { /* de la piel hacia afuera, prenda por prenda */ const l = ['*', ...a.puestas.slice(1).map((q) => q.id), ''], m = Math.max(0, Math.min(l.length - 1, (l.includes(j.debajo) ? l.indexOf(j.debajo) : j.debajo === a.puestas[0]?.id ? 0 : l.length - 1) + (k === 'adelante' ? 1 : -1))); joya(sel.n, { debajo: l[m] }); } return; }
    const i = a.puestas.findIndex((q) => q.id === sel.id), q = a.puestas[i]; if (!q) return;
    if (sel.tipo === 'logo') {
      const l = arreglo(q).logos, x = l[sel.n], n = sel.n; if (!x) return; if (k === 'quitar') { puesta(q.id, { ...q, logos: l.filter((_, j) => j !== n) }); setSel({ tipo: 'prenda', id: q.id }); } else if (k === 'centro') logo(q.id, n, { giro: 0 }); else if (k === 'girarI' || k === 'girarD') logo(q.id, n, { giro: x.giro + (k === 'girarI' ? f : -f) }); else if (k === 'agrandar' || k === 'achicar') logo(q.id, n, { tam: Math.max(0.01, Math.min(0.6, x.tam * (1 + (k === 'agrandar' ? f : -f) * 0.02))) });
      else { const m = n + (k === 'adelante' ? 1 : -1); if (m < 0 || m >= l.length) return; const o = [...l]; [o[n], o[m]] = [o[m], o[n]]; puesta(q.id, { ...q, logos: o }); setSel({ tipo: 'logo', id: q.id, n: m }); } return;
    }
    e.guiarRato(sel.id); if (k === 'quitar') quitar(sel.id); else if (k === 'centro') puesta(sel.id, { ...q, ...EN_SU_LUGAR }); else if (k === 'girarI' || k === 'girarD') puesta(sel.id, e.girarPrenda(q, k === 'girarI' ? f : -f)); else if (k === 'agrandar' || k === 'achicar') puesta(sel.id, { ...q, escala: Math.max(0.6, Math.min(1.6, q.escala + (k === 'agrandar' ? f : -f) * 0.01)) }); else mudar('puestas', i, k === 'adelante' ? 1 : -1);
    function mudar(c: 'puestas' | 'tatuajes', de: number, d: number) { const n = de + d; setP((b) => { const l = [...b[c]] as unknown[]; if (n < 0 || n >= l.length) return b; [l[de], l[n]] = [l[n], l[de]]; return { ...b, [c]: l }; }); if (c === 'tatuajes' && n >= 0 && n < a.tatuajes.length) setSel({ tipo: 'tatuaje', n }); }
  }, [sel, puesta, tatuaje, quitarTatuaje, quitar, joya, quitarJoya, logo]);
  useEffect(() => {
    const t = (e: KeyboardEvent) => { const o = e.target as HTMLElement; if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !o.matches('input:not([type=range], [type=checkbox])')) { const l = e.key.toLowerCase(); if (l === 'z' || l === 'y') { e.preventDefault(); if (l === 'y' || e.shiftKey) rehacer(); else deshacer(); return; } }
      if (!sel && o === lienzo.current && !e.ctrlKey && !e.metaKey && !e.altKey) { const g = ({ ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] } as Record<string, [number, number]>)[e.key], z = e.key === '+' ? 0.85 : e.key === '-' ? 1.18 : 0; if (g) { e.preventDefault(); escena.current?.girar(g[0], g[1]); } else if (z) { e.preventDefault(); escena.current?.acercar(z); } return; }
      if (!sel || o.matches('input')) return; const k = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (k) { e.preventDefault(); const f = e.shiftKey ? 10 : 1; correr(k[0] * f, k[1] * f); } else if (e.key in TECLAS) { e.preventDefault(); accion(TECLAS[e.key], e.shiftKey ? 5 : 1); } else if (e.key === 'Escape') setSel(null); else if (e.key === 'Delete') accion('quitar'); };
    window.addEventListener('keydown', t); return () => window.removeEventListener('keydown', t);
  }, [sel, correr, accion, deshacer, rehacer]);

  /** Cambia el orden y la selección sigue al que se movió. */
  const mudarTatuaje = (de: number, d: number) => { const n = de + d, l = [...p.tatuajes]; if (n < 0 || n >= l.length) return; const [x] = l.splice(de, 1); l.splice(n, 0, x); setP({ tatuajes: l }); setSel({ tipo: 'tatuaje', n }); };
  const otroTatuaje = (de: number, espejo: boolean) => { const e = escena.current, t = p.tatuajes[de]; if (!e || !t) return; const c = e.tatuajeEnPantalla(t), ancla = espejo ? e.anclaEspejo(t.ancla) : e.anclaEn(c.x + 24, c.y + 24) ?? t.ancla; setP((a) => ({ ...a, tatuajes: [...a.tatuajes, { ...t, ancla, ...(espejo && { giro: -t.giro, espejo: !t.espejo }) }] })); setSel({ tipo: 'tatuaje', n: p.tatuajes.length }); };
  const marca = (id: string) => MARCAS.includes(id), nombres = textos.piel.nombres as Record<string, string>;
  const agregarMarca = (id: string) => { const e = escena.current; if (!e) return; const ancla = e.anclaCara(); setP((a) => ({ ...a, tatuajes: [...a.tatuajes, { id, ancla, tam: id === 'lunar' ? 0.006 : id === 'mancha' ? 0.022 : 0.034, giro: id === 'lunar' ? 0 : 0.5, color: '', opacidad: id === 'mancha' ? 0.7 : 0.85 }] })); setSel({ tipo: 'tatuaje', n: p.tatuajes.length }); e.vista('cara'); };
  const nombreLogo = (id: string, n: number) => { const q = p.puestas.find((k) => k.id === id), l = q && arreglo(q).logos[n]; return `${textos.logos.logo}: ${(l && LOGOS.get(l.id)?.nombre) ?? textos.logos.falta}`; };
  const nombreTat = (n: number) => { const t = p.tatuajes[n]; return !t ? '' : marca(t.id) ? nombres[t.id] : nombreTatuaje(t); }, nombreSel = sel?.tipo === 'prenda' ? FICHAS.get(sel.id)?.nombre : sel?.tipo === 'logo' ? nombreLogo(sel.id, sel.n) : sel?.tipo === 'joya' ? JOYAS.get(p.joyas[sel.n]?.id)?.nombre : sel ? nombreTat(sel.n) : '';
  const alCandado = (id: string) => fijar((a) => ({ ...a, candados: a.candados.includes(id) ? a.candados.filter((k) => k !== id) : [...a.candados, id] }));
  /** Cada sección arranca con la vista que le sirve y sin el mando de lo que se editaba en otra. */
  const irA = (s: Solapa) => {
    setSolapa(s); setPanel(true); usePeluqueria.setState({ abierta: false }); if (s === solapa) return; setSel(null); const e = escena.current;
    if (s === 'cara' || s === 'ojos' || s === 'maquillaje') e?.vista('cara'); else if (s === 'pelo') e?.vista('pelo');
    else if (s === 'escena' || s === 'guardados' ? solapa !== 'escena' && solapa !== 'guardados' : s !== 'piel' && CERCA.includes(solapa)) e?.vista('frente');
  };
  useEffect(() => { document.getElementById(`solapa-${solapa}`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [solapa]);
  const flechas = (e: KE) => { const d = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0; if (!d) return; e.preventDefault(); const s = SOLAPAS[(SOLAPAS.indexOf(solapa) + d + SOLAPAS.length) % SOLAPAS.length]; irA(s); document.getElementById(`solapa-${s}`)?.focus(); };
  const imagen = useMemo(() => (gotero ? escena.current?.pixeles() ?? null : null), [gotero]);
  const comun = { forma: p.cuerpo, candados: p.candados, simetria, moldear, alto, alCambiar: forma, alCandado, alSimetria: setSimetria, alMoldear: setMoldear };
  const listaMarcas = () => p.tatuajes.map((t, n) => marca(t.id) && <section key={n}><button className="percha" aria-pressed={sel?.tipo === 'tatuaje' && sel.n === n} style={{ '--c': t.color || colorMarca(t.id, p.piel) } as CSSProperties} onClick={() => setSel({ tipo: 'tatuaje', n })}>{nombreTat(n)}</button>
    <Barra nombre={textos.tam} valor={t.tam} min={0.003} max={0.2} inicial={0.03} alCambiar={(tam) => tatuaje(n, { tam })} />
    <Colores nombre={nombreTat(n)} lista={[]} valor={t.color || colorMarca(t.id, p.piel)} alCambiar={(color) => tatuaje(n, { color })} opacidad={t.opacidad} alOpacidad={(opacidad) => tatuaje(n, { opacidad })} /></section>);

  return (
    <main data-salon={salon || undefined} data-estado={estado} data-panel={panel ? 'abierto' : 'cerrado'} data-llevando={llevando || undefined}>
      <aside inert={estado !== 'listo'}>
        <h1>{textos.titulo}</h1>
        <div className="solapas" role="tablist" aria-label={textos.panel.secciones} onKeyDown={flechas}>{SOLAPAS.map((s) => <button key={s} id={`solapa-${s}`} role="tab" aria-selected={solapa === s} aria-controls="panel" tabIndex={solapa === s ? 0 : -1} onClick={() => irA(s)}><Icono de={s} /><span>{textos.solapas[s]}</span></button>)}</div>
        <div className="panel" id="panel" key={solapa} role="tabpanel" aria-label={textos.solapas[solapa]}>
          {solapa === 'cuerpo' && <PanelForma key="cuerpo" parte="cuerpo" {...comun} azar={() => forma(reemplazar(p.cuerpo, alAzar(), p.candados, 'cuerpo'))} azarZona={(z) => forma(reemplazar(p.cuerpo, alAzar(), p.candados, z))}
            lamina={{ titulo: textos.cuerpo.laminas.cuerpo, clase: '', filas: 3, lista: cuerpos.map((c) => ({ nombre: c.nombre, poner: () => forma(reemplazar(p.cuerpo, c.valores as unknown as Forma, p.candados, 'cuerpo')) })) }} />}
          {solapa === 'cara' && <PanelForma key="cara" parte="cara" {...comun} azar={() => rasgos(otraCara(p))} azarZona={(z) => forma(reemplazar(p.cuerpo, caraAlAzar().forma, p.candados, z))}
            lamina={{ titulo: textos.cuerpo.laminas.cara, clase: 'caras', filas: 4, lista: caras.map((c) => ({ nombre: c.nombre, poner: () => rasgos(ponerCara(p, c)) })) }}><Color nombre={textos.piel.cejas} valor={p.tonos.cejas} alCambiar={(cejas) => rasgos({ tonos: { ...p.tonos, cejas } })} /></PanelForma>}
          {solapa === 'piel' && <PanelForma key="piel" parte="piel" {...comun} azar={() => { const c = caraAlAzar(Math.random, (p.cuerpo.figura ?? 0) > 0.5); rasgos({ piel: p.candados.includes('piel') ? p.piel : pielAlAzar(Math.random, c), cuerpo: reemplazar(p.cuerpo, c.forma, p.candados, 'piel') }); }} azarZona={(z) => forma(reemplazar(p.cuerpo, caraAlAzar(Math.random, z === 'vello').forma, p.candados, z))}>
            <TonosPiel piel={p.piel} candado={p.candados.includes('piel')} alCandado={() => alCandado('piel')} alCambiar={(piel) => rasgos({ piel })} />
            <Color nombre={textos.piel.vello} valor={p.tonos.vello} alCambiar={(vello) => rasgos({ tonos: { ...p.tonos, vello } })} />
            <h2>{textos.piel.marcas}</h2><p>{textos.piel.marcasAyuda}</p><div className="zonas" role="group" aria-label={textos.piel.marcas}>{MARCAS.map((m) => <button key={m} onClick={() => agregarMarca(m)}>{nombres[m]}</button>)}</div>{listaMarcas()}</PanelForma>}
          {solapa === 'ojos' && <PanelOjos ojos={p.ojos} candado={p.candados.includes('ojos')} alCandado={() => alCandado('ojos')} alCambiar={(ojos) => rasgos({ ojos })} azar={() => rasgos({ ojos: ojosAlAzar(Math.random, Math.random(), true) })} />}
          {solapa === 'ropa' && <Ropero joyas={p.joyas} joya={sel?.tipo === 'joya' ? sel.n : null} elegirJoya={(n) => setSel({ tipo: 'joya', n })} sumarJoya={ponerJoya} cambiarJoya={joya} quitarJoya={quitarJoya} puestas={p.puestas} elegida={sel?.tipo === 'prenda' || sel?.tipo === 'logo' ? sel.id : null} probador={probador} ponerLogo={ponerLogo} logos={{ elegido: sel?.tipo === 'logo' ? sel.n : null, elegir: (n) => setSel((s) => (s?.tipo === 'prenda' || s?.tipo === 'logo' ? (n === null ? { tipo: 'prenda', id: s.id } : { tipo: 'logo', id: s.id, n }) : s)), lugar: lugarDe }} tomar={tomar} adelantar={(id) => escena.current?.adelantar(id)} tocar={(id) => { if (JOYAS.has(id)) { const n = p.joyas.findIndex((j) => j.id === id); if (n < 0) ponerJoya(id); else { setSel({ tipo: 'joya', n }); setMando(!chica()); } return; } if (!p.puestas.some((k) => k.id === id)) poner(id); setSel({ tipo: 'prenda', id }); setMando(!chica()); }}
            cambiar={(id, x) => { const q = p.puestas.find((k) => k.id === id); if (q) puesta(id, { ...q, ...x }); }} mudar={(id, paso) => setP((b) => { const l = [...b.puestas], de = l.findIndex((k) => k.id === id), n = de + paso; if (de < 0 || n < 0 || n >= l.length) return b; [l[de], l[n]] = [l[n], l[de]]; return { ...b, puestas: l }; })} quitar={quitar} sacarTodo={() => { setP({ puestas: [], joyas: [] }); setSel(null); }} cerrar={() => setSel(null)} />}
          {solapa === 'pelo' && <PanelPelo pelo={p.pelo} alCambiar={(f) => setP((a) => ({ ...a, pelo: f(a.pelo) }))} azar={() => setP({ pelo: peloAlAzar(Math.random, estilos) })} />}
          {solapa === 'escena' && <PanelEscena p={p} cambiar={setP} sinAire={() => !!escena.current?.sinAire} sacar={(...a) => escena.current!.foto(...a)} />}
          {solapa === 'guardados' && <Guardados foto={() => escena.current?.miniatura(120, 200) ?? ''} />}
          {solapa === 'maquillaje' && <PanelMaquillaje p={p} cara={(maquillaje) => setP({ maquillaje })} unas={(unas) => setP({ unas })} mirar={(q, dedo) => { if (q === 'cara') escena.current?.vista('cara'); else escena.current?.mirarUnas(q, dedo); }} tapadas={(l) => !!escena.current?.unasTapadas(l)} />}
          {solapa === 'tatuaje' && <PanelTatuajes lista={p.tatuajes} esMarca={marca} elegido={sel?.tipo === 'tatuaje' ? sel.n : null} elegir={(n) => { setSel(n === null ? null : { tipo: 'tatuaje', n }); setMando(!chica()); }} sumar={ponerTatuaje} tomar={tomar} cambiar={tatuaje} mudar={mudarTatuaje} quitar={quitarTatuaje} otro={otroTatuaje} sacarTodo={() => { setP((a) => ({ ...a, tatuajes: a.tatuajes.filter((t) => marca(t.id)) })); setSel(null); }} />}
        </div>
      </aside>
      <div className="lienzo" onPointerDown={() => setAyuda(false)}>
        <canvas ref={lienzo} role="application" tabIndex={0} aria-label={textos.personajeTeclas} />
        <nav aria-label={textos.panel.vistas}>{(Object.keys(textos.vistas) as Exclude<Vista, 'pelo'>[]).map((v) => <button key={v} onClick={() => escena.current?.vista(v)}>{textos.vistas[v]}</button>)}</nav>
        {estado !== 'listo' ? <p className="aviso" role="status">{(estado === 'cargando' && medicion) || textos[estado]}</p> : herramienta && solapa === 'pelo' ? <p className="pista">{textos.pelo.pintarAyuda}</p> : zona ? <p className="pista">{pistaZona(zona)}</p> : !sel && ayuda && <p className="pista">{solapa === 'cuerpo' && moldear ? textos.cuerpo.ayuda : solapa === 'cara' && moldear ? textos.cuerpo.ayudaCara : solapa === 'tatuaje' ? textos.tatuajes.pista : solapa === 'maquillaje' ? textos.maquillaje.pista : solapa === 'escena' ? textos.escena.pista : textos.ayuda}</p>}
        <div className="pasos" role="group" aria-label={textos.panel.herramientas}>{([['panel', () => setPanel(!panel), true, panel ? textos.panel.ocultar : textos.panel.mostrar], ['deshacer', deshacer, antes.length > 0, textos.cuerpo.deshacer], ['rehacer', rehacer, despues.length > 0, textos.cuerpo.rehacer]] as const).map(([k, f, si, n]) => <button key={k} className={`redondo b-${k}`} aria-label={n} title={n} disabled={!si || estado !== 'listo'} onClick={f}><Icono de={k} /></button>)}<button className="redondo b-opciones" aria-label={textos.opciones.abrir} title={textos.opciones.abrir} onClick={() => setOpciones(true)}><Icono de="opciones" /></button></div>
        <Guias />
        {recorrido && estado === 'listo' && !gotero && <Tutorial irA={irA} cerrar={() => setRecorrido(false)} />}
        {salon && estado === 'listo' && <Peluqueria escena={escena} pasos={{ deshacer, rehacer, antes: antes.length > 0, despues: despues.length > 0 }} hayCortes={hayCortes(p.pelo)} sinCortes={() => setP((a) => ({ ...a, pelo: sinCortes(a.pelo) }))} />}
        {gotero && imagen && <Gotero imagen={imagen} responder={gotero} />}
        {sel && estado === 'listo' && !gotero && (mando ? <Mando nombre={nombreSel ?? ''} ayudas={sel.tipo === 'prenda'} correr={correr} accion={accion} foto={() => { const { puestas, joyas, tatuajes } = actual.current; return () => setP({ puestas, joyas, tatuajes }); }} /> : <button className="abrir-mando" onClick={() => setMando(true)}><Icono de="moldear" />{textos.mando.abrir}</button>)}
      </div>
      <Dialogo />{opciones && <Opciones cerrar={() => setOpciones(false)} recorrer={() => { setOpciones(false); setSel(null); setRecorrido(true); }} reiniciar={() => { empezarDeCero(); setOpciones(false); setSel(null); escena.current?.vista('frente'); avisar(textos.opciones.reiniciado); }} />}<p className="globo" role="status">{aviso}</p>
    </main>
  );
}
