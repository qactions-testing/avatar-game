/* Guarda el juego en el equipo. La lista se completa al armar la versión publicada: ruta → [huella, bytes]. */
const LISTA = /*LISTA*/{}, CAJA = 'avatar-juego', clave = (p) => `${p}?h=${LISTA[p][0]}`;
/** Un archivo guardado vale mientras su huella sea la de esta versión. */
async function traer(p) {
  const c = await caches.open(CAJA), ya = await c.match(clave(p)); if (ya) return ya;
  const r = await fetch(p, { cache: 'no-cache' }); if (r.status === 200) await c.put(clave(p), r.clone()).catch(() => {}); /* sin lugar: se usa igual, sin guardar */ return r;
}
const falta = async () => { const c = await caches.open(CAJA), hay = new Set((await c.keys()).map((r) => { const u = new URL(r.url); return u.pathname + u.search; })); return Object.keys(LISTA).filter((p) => !hay.has(clave(p))); };
self.addEventListener('install', (e) => e.waitUntil(Promise.all(['/', ...Object.keys(LISTA).filter((p) => /^\/assets\/.*\.(js|css)$/.test(p))].map(async (p) => { if (!(await traer(p)).ok) throw new Error(p); })).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => { const c = await caches.open(CAJA), sirve = new Set(Object.keys(LISTA).map(clave)); for (const r of await c.keys()) { const u = new URL(r.url); if (!sirve.has(u.pathname + u.search)) await c.delete(r); } await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // La página se pide siempre a la red, por si hay versión nueva; sin señal, o si tarda, va la guardada
  if (e.request.mode === 'navigate') { e.respondWith((async () => { const red = fetch(e.request), espera = new Promise((f) => setTimeout(f, 4000)); try { const r = await Promise.race([red, espera]); if (r) return r; } catch { /* sin red */ } red.catch(() => {}); return (await (await caches.open(CAJA)).match(clave('/'))) ?? red; })()); return; }
  if (u.pathname in LISTA) e.respondWith(traer(u.pathname));
});
self.addEventListener('message', (e) => {
  const { que, rutas } = e.data, decir = (m) => e.ports[0]?.postMessage(m), todo = Object.values(LISTA).reduce((s, x) => s + x[1], 0);
  e.waitUntil((async () => {
    if (que === 'usado') { for (const p of rutas) if (p in LISTA) await traer(p).catch(() => {}); return; }
    const l = await falta(); let queda = l.reduce((s, p) => s + LISTA[p][1], 0); decir({ todo, queda, fin: que === 'cuanto' }); if (que !== 'guardar') return;
    let mal = 0; await Promise.all(Array.from({ length: 4 }, async () => { for (let p; (p = l.shift()); ) { try { if ((await traer(p)).ok) queda -= LISTA[p][1]; else mal++; } catch { mal++; } decir({ todo, queda }); } }));
    const f = await falta(); decir({ todo, queda: f.reduce((s, p) => s + LISTA[p][1], 0), fin: true, mal: mal + f.length });
  })());
});
