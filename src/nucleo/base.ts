/** Base del navegador, compartida por el álbum y el material propio. */
export type Almacen = 'guardados' | 'material';
let base: Promise<IDBDatabase> | null = null;
const abrir = () => (base ??= new Promise<IDBDatabase>((si, no) => { const r = indexedDB.open('avatar-game', 2); r.onupgradeneeded = () => { for (const n of ['guardados', 'material']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; si(r.result); }; r.onerror = () => { base = null; no(r.error); }; }));
export async function con<T>(donde: Almacen, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await abrir(); return new Promise((si, no) => { const t = db.transaction(donde, modo), r = f(t.objectStore(donde)); t.oncomplete = () => si(r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error); });
}
