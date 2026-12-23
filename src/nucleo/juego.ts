import { create } from 'zustand';
import { guardar, INICIAL, recuperar, type Personaje } from './estado.ts';

/** Más pasos de los que alguien va a dar en una sentada. Cada paso comparte lo que no cambió, así que pesa poco. */
const TOPE = 1000, PAUSA = 700;
type Cambio = Partial<Personaje> | ((p: Personaje) => Personaje);
interface Juego {
  p: Personaje; antes: Personaje[]; despues: Personaje[];
  /** Personaje de la biblioteca que se está editando. */ abierto: string | null;
  /** Cambia algo del personaje y lo anota para poder deshacerlo. */ editar: (c: Cambio) => void;
  /** Cambia sin anotar: candados, carga inicial y pruebas. */ fijar: (c: Cambio) => void;
  deshacer: () => void; rehacer: () => void; /** Cambia una prenda por otra, o la saca, también de los pasos ya anotados. */ reemplazarPrenda: (de: string, a: string | null) => void; abrir: (id: string | null) => void;
}
// Un gesto es un paso: todo lo que cambia con el dedo apoyado, o una seguidilla de teclas
const gesto = { n: 0, apoyado: false, ultimo: -1, t: -1e9 };
export function nuevoPaso(): void { gesto.n++; }
export function escucharGestos(w: Window): () => void {
  const baja = () => { gesto.n++; gesto.apoyado = true; }, sube = () => { gesto.apoyado = false; gesto.t = performance.now(); };
  const tecla = (e: KeyboardEvent) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) gesto.n++; };
  w.addEventListener('keydown', tecla, true); w.addEventListener('pointerdown', baja, true); w.addEventListener('pointerup', sube, true); w.addEventListener('pointercancel', sube, true);
  return () => { w.removeEventListener('keydown', tecla, true); w.removeEventListener('pointerdown', baja, true); w.removeEventListener('pointerup', sube, true); w.removeEventListener('pointercancel', sube, true); };
}
const resolver = (p: Personaje, c: Cambio): Personaje => (typeof c === 'function' ? c(p) : { ...p, ...c });

export const useJuego = create<Juego>()((set, get) => {
  // Los candados no son parte del aspecto: deshacer no los toca
  const ir = (de: 'antes' | 'despues') => { const s = get(), v = s[de].at(-1); if (!v) return; const a = de === 'antes' ? 'despues' : 'antes'; gesto.ultimo = -1; set({ p: { ...v, candados: s.p.candados }, [de]: s[de].slice(0, -1), [a]: [...s[a], s.p] }); };
  return {
    p: INICIAL, antes: [], despues: [], abierto: null,
    editar: (c) => { const s = get(), p = resolver(s.p, c); if ((Object.keys(p) as (keyof Personaje)[]).every((k) => p[k] === s.p[k])) return; /* un cambio que no cambia nada no es un paso */ const t = performance.now(), sigue = gesto.ultimo === gesto.n && (gesto.apoyado || t - gesto.t < PAUSA) && s.antes.length > 0; gesto.ultimo = gesto.n; gesto.t = t; set({ p, despues: [], ...(sigue ? {} : { antes: [...s.antes.slice(-TOPE + 1), s.p] }) }); },
    fijar: (c) => set({ p: resolver(get().p, c) }), deshacer: () => ir('antes'), rehacer: () => ir('despues'), reemplazarPrenda: (de, a) => { const f = (p: Personaje): Personaje => (p.puestas.some((q) => q.id === de) ? { ...p, puestas: p.puestas.flatMap((q) => (q.id !== de ? [q] : a ? [{ ...q, id: a }] : [])) } : p), s = get(); set({ p: f(s.p), antes: s.antes.map(f), despues: s.despues.map(f) }); }, abrir: (abierto) => set({ abierto }),
  };
});

/** Recupera lo último y guarda solo: al rato de cada cambio y al salir. */
export function autoguardar(): () => void {
  const p = recuperar(); if (p) useJuego.setState({ p, abierto: localStorage.getItem('avatar-abierto') }); let r = 0, { p: hecho, abierto: cual } = useJuego.getState();
  const ya = () => { clearTimeout(r); const { p: q, abierto } = useJuego.getState(); if (q !== hecho || abierto !== cual) { hecho = q; cual = abierto; try { guardar(q); localStorage.setItem('avatar-abierto', abierto ?? ''); } catch (e) { console.warn('No se pudo guardar', e); } } };
  const baja = useJuego.subscribe(() => { clearTimeout(r); r = window.setTimeout(ya, 250); }); window.addEventListener('pagehide', ya);
  return () => { ya(); baja(); window.removeEventListener('pagehide', ya); };
}

/** Deja el personaje como la primera vez: sin nada puesto y con el cuerpo y la cara de partida. El álbum no se toca y se puede deshacer. */
export function empezarDeCero(): void { nuevoPaso(); const { editar, fijar, abrir } = useJuego.getState(); editar(() => INICIAL); fijar({ candados: [] }); abrir(null); }
