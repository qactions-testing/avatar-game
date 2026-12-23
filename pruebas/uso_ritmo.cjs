/* La meta es 30 cuadros por segundo: a ese ritmo no se resigna imagen; bastante más lento, sí.
   npm run build && npm run preview, después node pruebas/uso_ritmo.cjs */
const { chromium } = require('playwright'), assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 1000, height: 600 } }); await g.addInitScript(() => localStorage.setItem('avatar-gustos', '{"visto":true}'));
  await g.goto(process.env.URL_JUEGO || 'http://localhost:4173/'); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 }); await g.waitForFunction(() => window.juego.escena.quieta());
  /** Nivel de calidad (0 es el mejor) después de 60 cuadros a ese ritmo, con el reloj simulado. */
  const nivel = (ms, pausa = false) => g.evaluate(([ms, pausa]) => { const e = window.juego.escena, reloj = performance.now, pedir = e.pedir; let t = reloj.call(performance); e.pedir = () => {}; e.nivel = 0; e.quieto = false; e.respirando = false; e.cadencia.length = 0; performance.now = () => t; for (let k = 0; k < 60; k++) { e.pedidoEn = pausa ? t + ms - 16 : t; t += ms; e.calidad(false); } performance.now = reloj; e.pedir = pedir; return e.nivel; }, [ms, pausa]);
  assert.equal(await nivel(16.7), 0, 'a 60'); assert.equal(await nivel(33.4), 0, 'a 30 baja la imagen sin necesidad'); assert.ok((await nivel(50)) >= 1, 'a 20 debería aliviar'); assert.equal(await nivel(1000), 3, 'a 1 por segundo tiene que aliviar todo lo posible'); assert.equal(await nivel(1000, true), 0, 'una pausa sin nada que dibujar no es lentitud'); console.log('ritmo: ok'); await b.close();
})().catch((e) => { console.error('FALLA', e.message); process.exit(1); });
