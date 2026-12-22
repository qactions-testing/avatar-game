import { validar, validarPuestas, type Personaje } from './estado.ts';
import type { Puesta } from '../prendas/prenda.ts';

interface Base { id: string; nombre: string; foto: string; fecha: number }
export type Guardado = Base & ({ tipo: 'personaje'; datos: Personaje } | { tipo: 'look'; datos: { puestas: Puesta[] } });
const FORMATO = 'avatar-game', VERSION = 1;
export const nuevoId = (): string => crypto.randomUUID();

/** Solo se acepta lo que el juego entiende; el resto devuelve null. */
export function revisar(x: unknown): Guardado | null {
  const g = x as Partial<Guardado> | null; if (!g || typeof g !== 'object') return null;
  const b: Base = { id: nuevoId(), nombre: String(g.nombre ?? '').trim().slice(0, 40) || '—', foto: typeof g.foto === 'string' && /^data:image\/(webp|png|jpeg);base64,[a-z0-9+/=]*$/i.test(g.foto) && g.foto.length < 4e5 ? g.foto : '', fecha: Number.isFinite(g.fecha) ? g.fecha! : Date.now() };
  if (g.tipo === 'personaje') { const datos = validar(g.datos); return datos && { ...b, tipo: 'personaje', datos }; }
  if (g.tipo === 'look') { const q = (g.datos as { puestas?: unknown } | undefined)?.puestas; return Array.isArray(q) ? { ...b, tipo: 'look', datos: { puestas: validarPuestas(q) } } : null; }
  return null;
}
export const exportar = (l: Guardado[]): string => JSON.stringify({ formato: FORMATO, version: VERSION, guardados: l });
export function importar(texto: string): { buenos: Guardado[]; malos: number } {
  let x: { formato?: unknown; version?: unknown; guardados?: unknown }; try { x = JSON.parse(texto) as typeof x; } catch { return { buenos: [], malos: 1 }; }
  if (x?.formato !== FORMATO || typeof x.version !== 'number' || x.version > VERSION || !Array.isArray(x.guardados)) return { buenos: [], malos: 1 };
  const l = x.guardados.map(revisar), buenos = l.filter((g) => !!g); return { buenos, malos: l.length - buenos.length };
}

// ---------- IndexedDB: sin límite fijo de guardados ----------
let base: Promise<IDBDatabase> | null = null;
const abrir = () => (base ??= new Promise<IDBDatabase>((si, no) => { const r = indexedDB.open('avatar-game', 1); r.onupgradeneeded = () => r.result.createObjectStore('guardados', { keyPath: 'id' }); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; si(r.result); }; r.onerror = () => { base = null; no(r.error); }; }));
async function con<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await abrir(); return new Promise((si, no) => { const t = db.transaction('guardados', modo), r = f(t.objectStore('guardados')); t.oncomplete = () => si(r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error); });
}
export const listar = async (): Promise<Guardado[]> => ((await con('readonly', (s) => s.getAll())) as Guardado[]).sort((a, b) => b.fecha - a.fecha);
export const anotar = async (l: Guardado[]): Promise<void> => { await con('readwrite', (s) => { for (const g of l) s.put(g); }); void navigator.storage?.persist?.().catch(() => false); };
export const borrar = async (id: string): Promise<void> => { await con('readwrite', (s) => { s.delete(id); }); };
