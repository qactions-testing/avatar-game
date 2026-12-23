import { create } from 'zustand';
interface Parte { todo: number; queda: number; fin?: boolean; mal?: number }
interface Instalador extends Event { prompt(): Promise<unknown> }
interface Estado { /** El navegador puede guardar el juego. */ puede: boolean; todo: number; queda: number; guardando: boolean; fallo: boolean; instalador: Instalador | null }
export const useSinConexion = create<Estado>()(() => ({ puede: false, todo: 0, queda: 0, guardando: false, fallo: false, instalador: null }));
const pedir = (que: 'cuanto' | 'guardar', alAvanzar: (p: Parte) => void): Promise<void> => new Promise((f) => { const t = navigator.serviceWorker.controller; if (!t) { f(); return; } const c = new MessageChannel(); c.port1.onmessage = (e: MessageEvent<Parte>) => { alAvanzar(e.data); if (e.data.fin) { c.port1.close(); f(); } }; t.postMessage({ que }, [c.port2]); });
const anotar = (p: Parte) => useSinConexion.setState({ puede: true, todo: p.todo, queda: p.queda, fallo: !!p.mal });
/** Con el juego ya en pantalla: guarda lo que se usó, para que la próxima vez abra sin señal. */
export async function prepararSinConexion(): Promise<void> {
  if (!import.meta.env.PROD || import.meta.env.MODE === 'privado' || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); if (!navigator.serviceWorker.controller) await new Promise<void>((f) => navigator.serviceWorker.addEventListener('controllerchange', () => f(), { once: true }));
    navigator.serviceWorker.controller?.postMessage({ que: 'usado', rutas: performance.getEntriesByType('resource').map((r) => new URL(r.name)).filter((u) => u.origin === location.origin).map((u) => u.pathname) }); await pedir('cuanto', anotar);
  } catch (e) { console.warn('No se puede guardar el juego en este equipo', e); }
}
export async function guardarTodo(): Promise<void> { if (useSinConexion.getState().guardando) return; useSinConexion.setState({ guardando: true, fallo: false }); void navigator.storage?.persist?.(); await pedir('guardar', anotar); useSinConexion.setState({ guardando: false }); }
export const cuantoFalta = (): Promise<void> => (useSinConexion.getState().puede && !useSinConexion.getState().guardando ? pedir('cuanto', anotar) : Promise.resolve());
export async function instalar(): Promise<void> { const i = useSinConexion.getState().instalador; if (!i) return; useSinConexion.setState({ instalador: null }); await i.prompt(); }
if (typeof window !== 'undefined') { window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); useSinConexion.setState({ instalador: e as Instalador }); }); window.addEventListener('appinstalled', () => useSinConexion.setState({ instalador: null })); }
