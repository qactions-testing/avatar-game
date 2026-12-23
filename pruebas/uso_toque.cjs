/* Un toque corto es un grado aunque el aviso de que soltó llegue tarde (equipo ocupado); mantener apretado sigue acelerando.
   npm run build && npm run preview, después node pruebas/uso_toque.cjs */
const { chromium } = require('playwright'), assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 1366, height: 768 } }); await g.addInitScript(() => localStorage.setItem('avatar-gustos', '{"visto":true}'));
  await g.goto(process.env.URL_JUEGO || 'http://localhost:4173/'); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 }); await g.getByRole('tab', { name: 'Ropa' }).click(); await g.locator('.prenda .percha').first().click(); await g.waitForFunction(() => window.juego.escena.quieta()); await g.waitForTimeout(500);
  const G = () => g.evaluate(() => (2 * Math.acos(Math.min(1, window.juego.leer().puestas[0].giro[3])) * 180) / Math.PI);
  /** Aprieta y suelta con la hora del dedo que se pide, y entrega el aviso de soltar más tarde. */
  const tocar = (dedo, llega) => g.evaluate(async ([dedo, llega]) => { const o = document.querySelector('.mando [aria-label="Girar a la derecha"]'), t0 = performance.now(), ev = (k, t) => { const e = new PointerEvent(k, { bubbles: true, cancelable: true, button: 0, pointerId: 1 }); Object.defineProperty(e, 'timeStamp', { value: t }); o.dispatchEvent(e); }; ev('pointerdown', t0); await new Promise((f) => setTimeout(f, llega)); ev('pointerup', t0 + dedo); await new Promise((f) => setTimeout(f, 300)); }, [dedo, llega]);
  await tocar(80, 80); assert.ok(Math.abs((await G()) - 1) < 0.05, `toque normal: ${await G()}°`); await tocar(80, 700); assert.ok(Math.abs((await G()) - 2) < 0.05, `toque con aviso tardío: ${(await G()) - 1}° en vez de 1°`); await tocar(1300, 1300); assert.ok((await G()) > 8, `mantener: ${await G()}°`); console.log('toque: ok'); await b.close();
})().catch((e) => { console.error('FALLA', e.message); process.exit(1); });
