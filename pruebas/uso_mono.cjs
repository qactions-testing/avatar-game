/* Aprieta botones, mueve barras y arrastra al azar buscando errores. Con la misma semilla repite lo mismo.
   npm run build && npm run preview, después node pruebas/uso_mono.cjs [pc|celular] [semilla] [segundos] */
const { chromium, devices } = require('playwright'), URL_ = process.env.URL_JUEGO || 'http://localhost:4173/', [, , modo = 'pc', sem = '1', dura = '45'] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext(modo === 'celular' ? devices['Pixel 5'] : { viewport: { width: 1366, height: 768 } }), g = await c.newPage(), hechos = [], errores = [];
  await c.addInitScript(() => { if (!localStorage.getItem('avatar-gustos')) localStorage.setItem('avatar-gustos', '{"visto":true}'); });
  g.on('pageerror', (e) => errores.push('error: ' + e.stack?.slice(0, 400))); g.on('console', (m) => { if (m.type() === 'error') errores.push('consola: ' + m.text().slice(0, 300)); }); g.on('filechooser', () => {}); g.on('download', (d) => void d.cancel().catch(() => {})); g.setDefaultTimeout(4000);
  let s = +sem * 7919 + 1; const R = () => ((s = (s * 48271) % 2147483647) / 2147483647), de = (l) => l[Math.floor(R() * l.length)], vivo = () => g.evaluate(() => document.querySelector('main')?.dataset.estado);
  await g.goto(URL_); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 }); const fin = Date.now() + dura * 1000; let n = 0;
  while (Date.now() < fin && !errores.length) {
    n++; const x = R(); try {
      if (x < 0.12) { const t = await g.getByRole('tab').all(); const e = t[Math.floor(R() * t.length)]; if (e) { hechos.push('solapa ' + (await e.textContent())); await e.click({ timeout: 1500 }); } }
      else if (x < 0.22) { const r = await g.locator('canvas').boundingBox(), p = () => [r.x + r.width * (0.2 + 0.6 * R()), r.y + r.height * (0.15 + 0.6 * R())], a = p(), z = p(); hechos.push('arrastre ' + [...a, ...z].map(Math.round)); await g.mouse.move(...a); await g.mouse.down(); await g.mouse.move(...z, { steps: 4 }); await g.mouse.up(); }
      else if (x < 0.3) { const l = await g.locator('input[type=range]:visible').all(), e = l[Math.floor(R() * l.length)]; if (e) { const v = R(); hechos.push('barra ' + (await e.getAttribute('aria-label')) + ' ' + v.toFixed(2)); await e.evaluate((o, v) => { const m = +o.min, M = +o.max; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(o, m + v * (M - m)); o.dispatchEvent(new Event('input', { bubbles: true })); }, v); } }
      else if (x < 0.36) { const k = de(['ArrowLeft', 'ArrowUp', 'q', 'e', '+', '-', 'Delete', 'Escape', 'Control+z', 'Control+y']); hechos.push('tecla ' + k); await g.keyboard.press(k); }
      else { const e = await g.evaluateHandle((v) => { const d = [...document.querySelectorAll('dialog[open]')].at(-1), l = [...(d ?? document).querySelectorAll('button:not([disabled]), summary')].filter((o) => { const r = o.getBoundingClientRect(); return r.width && r.height && !o.matches('[role=tab]'); }); return l[Math.floor(v * l.length)] ?? null; }, R()), o = e.asElement(); if (o) { hechos.push('botón ' + (((await o.getAttribute('aria-label')) || (await o.textContent()) || '').slice(0, 50))); await o.click({ timeout: 1500 }); } }
    } catch (e) { if (!/Timeout|detached|not attached|outside|closed/.test(e.message)) errores.push('prueba: ' + e.message.slice(0, 200)); }
    if ((await vivo()) !== 'listo') errores.push('el juego quedó en: ' + (await vivo()));
  }
  if (!errores.length) { // lo que quedó se guarda y vuelve igual
    await g.waitForTimeout(800); const orden = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, orden(x[k])])) : Array.isArray(x) ? x.map(orden) : x), L = async () => JSON.stringify(orden(await g.evaluate(() => window.juego.leer()))), a = await L(); await g.reload(); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 }).catch(() => errores.push('no abre después de recargar')); await g.waitForTimeout(300); const z = await L(); if (a !== z) errores.push('al recargar cambió: ' + Object.entries(JSON.parse(a)).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(JSON.parse(z)[k])).map(([k, v]) => k + ' ' + JSON.stringify(v).slice(0, 250) + ' → ' + JSON.stringify(JSON.parse(z)[k]).slice(0, 250)));
  }
  console.log(`${modo} semilla ${sem}: ${n} acciones, ${errores.length ? 'FALLA' : 'ok'}`); if (errores.length) { console.log(errores.slice(0, 3).join('\n')); console.log('antes: ' + hechos.slice(-12).join(' | ')); } await b.close(); process.exit(errores.length ? 1 : 0);
})().catch((e) => { console.error('FALLA', e.message); process.exit(1); });
