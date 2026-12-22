/* Uso real en navegador: npm run build && npm run preview, después node pruebas/uso.cjs [pc|celular|medir|cara|cara-celular] */
const { chromium, devices } = require('playwright'); const assert = require('node:assert/strict');
const URL_ = process.env.URL_JUEGO || 'http://localhost:4173/', modo = process.argv[2] || 'pc';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errores = [];
  const c = await b.newContext(modo.endsWith('celular') ? { ...devices['Pixel 5'] } : { viewport: { width: 1366, height: 768 } }), g = await c.newPage();
  g.on('pageerror', (e) => errores.push(e.message)); g.on('console', (m) => { if (m.type() === 'error') errores.push(m.text().slice(0, 200)); });
  const listo = () => g.waitForSelector('main[data-estado=listo]', { timeout: 40000 }), leer = () => g.evaluate(() => window.juego.leer()), pausa = (t) => g.waitForTimeout(t);
  const centro = (id) => g.evaluate((i) => window.juego.escena.enPantalla(i), id), ok = (t) => console.log('ok  ' + t);
  await g.goto(URL_); await listo(); const caja = await g.locator('canvas').boundingBox();
  if (modo === 'medir') {
    await g.evaluate(() => { const S = { dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1], escala: 1, color: '#c2255c' }; window.juego.poner({ puestas: ['corpino', 'faja', 'zapatillas', 'jean', 'remera'].map((id) => ({ id, ...S })) }); }); await pausa(3000);
    const s = await c.newCDPSession(g);
    for (const freno of [1, 4]) {
      await s.send('Emulation.setCPUThrottlingRate', { rate: freno });
      const r = await g.evaluate(async () => {
        const e = window.juego.escena, cuadro = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))), M = { cuerpo: [], ropa: [], arrastre: [], borrador: [], final: [] };
        // Se cuenta aparte el borrador (barra en movimiento) del cálculo completo (al soltar)
        for (let i = 0; i < 10; i++) { const n = e.tiempos.cuadros; window.juego.poner({ cuerpo: { cadera: i / 10 } }); while (e.tiempos.cuadros === n) await new Promise((f) => setTimeout(f, 2)); M[e.borrador ? 'borrador' : 'final'].push(e.tiempos.cuerpo + e.tiempos.ropa + (e.borrador ? 0 : e.tiempos.pelo)); M.cuerpo.push(e.tiempos.cuerpo); M.ropa.push(e.tiempos.ropa); }
        for (let i = 0; i < 10; i++) { const p = window.juego.leer().puestas.map((q) => (q.id === 'remera' ? { ...q, dx: i / 1000 } : q)); window.juego.poner({ puestas: p }); await cuadro(); await cuadro(); M.arrastre.push(e.tiempos.ropa); }
        return Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v.sort((a, b) => a - b)[v.length >> 1]?.toFixed(1)]));
      });
      console.log(`procesador ${freno}x más lento, mediana en ms:`, JSON.stringify(r));
    }
    await b.close(); return;
  }
  if (modo.startsWith('cara')) {
    const tab = (n) => g.getByRole('tab', { name: n, exact: true }).click(), boton = (n) => g.getByRole('button', { name: n, exact: true }), grupo = (n) => g.getByRole('group', { name: n, exact: true });
    const rueda = async (nombre, dx, dy) => { const d = g.getByRole('slider', { name: `${nombre}: rueda de color` }); await d.scrollIntoViewIfNeeded(); const r = await d.boundingBox(); await g.mouse.click(r.x + r.width * (0.5 + dx / 2), r.y + r.height * (0.5 + dy / 2)); await pausa(200); };
    // Cara: arrastre directo con zona encendida, deshacer, lados, candados
    await tab('Cara'); await pausa(1500);
    // Un solo barrido de la mitad derecha: puntos de pantalla de cada zona, y de cada una el más céntrico
    const mapa = await g.evaluate(() => { const e = window.juego.escena, c = document.querySelector('canvas').getBoundingClientRect(), M = {}, R = {}, paso = Math.max(4, Math.round(c.height / 110)); for (let y = c.top + 60; y < c.bottom - 70; y += paso) for (let x = c.left + c.width / 2; x < c.left + c.width / 2 + c.height * 0.3 && x < c.right - 5; x += paso) { const z = e.zonaEn(x, y); if (z) (M[e.nombreZona(z.z)] ??= []).push([x, y]); } for (const [k, P] of Object.entries(M)) { const m = [0, 1].map((i) => P.reduce((s, p) => s + p[i], 0) / P.length); P.sort((a, b) => Math.hypot(a[0] - m[0], a[1] - m[1]) - Math.hypot(b[0] - m[0], b[1] - m[1])); R[k] = { x: P[0][0], y: P[0][1], n: P.length }; } return R; }), punto = (id) => mapa[id];
    const arrastrar = async (a, dx, dy) => { await g.mouse.move(a.x, a.y); await pausa(200); await g.mouse.down(); for (let i = 1; i <= 6; i++) { await g.mouse.move(a.x + (dx * i) / 6, a.y + (dy * i) / 6); await pausa(40); } const s = await g.locator('.pista').textContent({ timeout: 500 }).catch(() => ''); await g.mouse.up(); await pausa(500); return s; };
    const faltan = []; for (const id of ['zFrente', 'zCejas', 'zOjos', 'zNariz', 'zPunta', 'zPomulos', 'zMejillas', 'zLabioSup', 'zLabioInf', 'zMenton', 'zMandibula', 'zOrejas']) if (!punto(id)) faltan.push(id); console.log('    zonas que no se alcanzan de frente:', faltan.join(', ') || 'ninguna'); assert.ok(faltan.length <= 2, faltan.join());
    const z = punto('zPunta'), aviso = await arrastrar(z, 45, 0); let f = (await leer()).cuerpo; assert.ok(f.anchoNariz > 0.1, JSON.stringify(f)); assert.match(aviso, /nariz/i); await boton('Deshacer').click(); await pausa(300); assert.deepEqual((await leer()).cuerpo, {}); ok('arrastrar la nariz la ensancha, avisa qué cambia y se deshace');
    const zonas = grupo('Zonas de la cara'); await g.getByLabel('Simetría: los dos lados iguales').uncheck(); await zonas.getByRole('button', { name: 'Cejas', exact: true }).click(); await g.getByLabel('Altura de cejas, izquierda', { exact: true }).fill('0.8'); await pausa(300); f = (await leer()).cuerpo; assert.equal(f['alturaCeja.i'], 0.8); assert.ok(!f['alturaCeja.d'] && !f.alturaCeja); await g.getByLabel('Simetría: los dos lados iguales').check(); ok('una sola ceja, sin simetría');
    await zonas.getByRole('button', { name: 'Nariz', exact: true }).click(); await g.getByLabel('Aguileña', { exact: true }).fill('0.7'); await boton('Conservar: Aguileña').click(); await g.evaluate(() => window.juego.poner({ cuerpo: { ...window.juego.leer().cuerpo, cadera: 0.4 } }));
    for (let i = 0; i < 4; i++) { await boton('Aleatorio').click(); await pausa(300); f = (await leer()).cuerpo; assert.equal(f.aguilena, 0.7); assert.equal(f.cadera, 0.4); } ok('cara al azar: respeta el candado y no toca el cuerpo');
    await boton('Caras').click(); assert.equal(await g.locator('.caras button').count(), 40); await boton('Naomi').click(); await pausa(400); const naomi = await leer(); assert.equal(naomi.cuerpo.aguilena, 0.7); assert.equal(naomi.cuerpo.cadera, 0.4); await boton('Caras').click(); ok('40 caras predefinidas');
    // Piel
    await tab('Piel'); await grupo('Tonos: Oliva').getByRole('button').nth(12).click(); await pausa(200); const oliva = (await leer()).piel; assert.notEqual(oliva, naomi.piel); await g.getByText('Cualquier color').click(); await rueda('Cualquier color', 0.9, 0); const roja = (await leer()).piel; assert.ok(parseInt(roja.slice(1, 3), 16) > parseInt(roja.slice(5, 7), 16) * 3, roja); await g.getByLabel('Cualquier color: Código').fill('#7ab8c0'); await pausa(200); assert.equal((await leer()).piel, '#7ab8c0'); await boton('Deshacer').click(); await pausa(200); assert.notEqual((await leer()).piel, '#7ab8c0'); ok('piel: 120 tonos, rueda, código escrito y deshacer');
    await boton('Conservar: Tono de piel').click(); const fija = (await leer()).piel; await boton('Aleatorio').click(); await pausa(200); assert.equal((await leer()).piel, fija); await boton('Conservar: Tono de piel').click(); ok('el candado de piel se respeta');
    await boton('Lunar').click(); await pausa(500); let m = (await leer()).tatuajes; assert.equal(m.length, 1); assert.equal(m[0].id, 'lunar'); await g.getByRole('button', { name: 'Derecha', exact: true }).click(); await pausa(300); const m2 = (await leer()).tatuajes; assert.notDeepEqual(m2[0].ancla, m[0].ancla); await boton('Terminar').click(); ok('marca de piel: se agrega y se mueve de a un píxel');
    // Ojos
    await tab('Ojos'); await pausa(1200); await boton('Izquierdo').click(); await grupo('Colores naturales').getByRole('button').nth(2).click(); await boton('Derecho').click(); await grupo('Colores naturales').getByRole('button').nth(50).click(); await g.getByLabel('Opacidad del velo', { exact: true }).fill('1'); await pausa(300);
    let o = (await leer()).ojos; assert.notEqual(o.i.centro, o.d.centro); assert.equal(o.d.velo, 1); assert.equal(o.i.velo, 0); await boton('Izquierdo').click(); await g.getByLabel('Cuánto ocupa', { exact: true }).fill('0.3'); await pausa(200); o = (await leer()).ojos; assert.equal(o.i.sectorAncho, 0.3); assert.equal(o.d.sectorAncho, 0); ok('ojos: distinto color, ojo ciego en uno solo y dos colores en un ojo');
    await boton('Los dos').click(); await g.getByText('Blanco del ojo').click(); await g.getByLabel('Blanco del ojo: Código').fill('#ffe0a0'); await pausa(300); o = (await leer()).ojos; assert.equal(o.i.esclera, '#ffe0a0'); assert.equal(o.d.esclera, '#ffe0a0'); assert.notEqual(o.i.centro, o.d.centro); ok('editar los dos cambia solo lo tocado');
    for (const t of ['Cara', 'Piel', 'Ojos']) { await tab(t); await pausa(200); const chicos = await g.$$eval('button', (l, dedo) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.width && (dedo || !x.closest('.tonos')) && (r.width < 43.5 || r.height < 43.5); }).map((x) => x.textContent || x.ariaLabel), modo.endsWith('celular')); assert.deepEqual(chicos.slice(0, 5), [], t); } ok('botones de 44 px o más' + (modo.endsWith('celular') ? ', muestras de color incluidas' : ''));
    const v = await leer(); await pausa(700); await g.reload(); await listo(); await pausa(500); assert.deepEqual(await leer(), v); ok('guardar y recargar: idéntico'); if (process.env.FOTO) { await tab('Cara'); await pausa(1200); await g.screenshot({ path: process.env.FOTO }); }
    assert.deepEqual(errores, []); ok('sin errores en la consola'); await b.close(); return;
  }
  await g.getByRole('tab', { name: 'Ropa' }).click();
  // 1. Arrastrar desde el ropero: queda donde se suelta
  const item = g.locator('[data-id=remera] .percha'); await item.scrollIntoViewIfNeeded(); const o = await item.boundingBox(), X = caja.x + caja.width * 0.5 + 25, Y = caja.y + caja.height * 0.42;
  await g.mouse.move(o.x + 30, o.y + 15); await g.mouse.down(); await g.mouse.move(o.x + 45, o.y + 15); await pausa(1500);
  for (let i = 1; i <= 8; i++) { await g.mouse.move(o.x + 45 + ((X - o.x - 45) * i) / 8, o.y + 15 + ((Y - o.y - 15) * i) / 8); await pausa(60); }
  await pausa(300); await g.mouse.move(X, Y - 1); await pausa(200); await g.mouse.move(X, Y); await pausa(500); let q = await centro('remera'); assert.ok(q && Math.hypot(q.x - X, q.y - Y) < 1.5, 'soltar: ' + JSON.stringify([q, X, Y])); await g.mouse.up(); await pausa(400);
  q = await centro('remera'); assert.ok(Math.hypot(q.x - X, q.y - Y) < 1.5); ok('arrastrar del ropero: queda a menos de 1,5 px del puntero');
  // 2. Un toque en la cruceta: un píxel exacto
  await g.getByRole('button', { name: 'Derecha', exact: true }).click(); await pausa(300); let r = await centro('remera'); assert.ok(Math.abs(r.x - q.x - 1) < 0.1 && Math.abs(r.y - q.y) < 0.1, JSON.stringify([q, r])); ok('cruceta: 1 toque = 1 px');
  if (modo === 'pc') { await g.locator('canvas').evaluate(() => document.activeElement.blur()); await g.keyboard.press('Shift+ArrowUp'); await pausa(300); const t = await centro('remera'); assert.ok(Math.abs(t.y - r.y + 10) < 0.2, JSON.stringify([r, t])); ok('teclado: Mayús + flecha = 10 px'); }
  // 3. Centro: vuelve a su lugar; girar, agrandar
  await g.getByRole('button', { name: 'Volver a su lugar' }).click(); await pausa(200); let p = (await leer()).puestas[0]; assert.deepEqual([p.dx, p.dy, p.dz, p.escala], [0, 0, 0, 1]); ok('centro: vuelve a su lugar');
  await g.getByRole('button', { name: 'Girar a la derecha' }).click(); await g.getByRole('button', { name: 'Agrandar' }).click(); await pausa(200); p = (await leer()).puestas[0]; assert.ok(p.giro[3] < 1 && p.escala > 1); ok('girar y agrandar');
  await g.getByRole('button', { name: 'Volver a su lugar' }).click(); await g.getByRole('button', { name: 'Terminar' }).click();
  // 4. Capas
  await g.locator('[data-id=jean] .percha').click(); await pausa(1500); assert.deepEqual((await leer()).puestas.map((k) => k.id), ['remera', 'jean']); await g.getByRole('button', { name: 'Mandar atrás' }).click(); await pausa(200); assert.deepEqual((await leer()).puestas.map((k) => k.id), ['jean', 'remera']); ok('mandar atrás cambia el orden de capas');
  await g.getByRole('button', { name: 'Terminar' }).click();
  // 5. Girar la plataforma: sin selección, arrastrar no mueve la ropa
  const antes = JSON.stringify((await leer()).puestas), giro = () => g.evaluate(() => window.juego.escena.meta.giro), g0 = await giro(); await g.mouse.move(X - 25, Y); await g.mouse.down(); await g.mouse.move(X + 60, Y, { steps: 6 }); await g.mouse.up(); await pausa(500);
  assert.notEqual(await giro(), g0); assert.equal(JSON.stringify((await leer()).puestas), antes); ok('arrastrar sin selección gira y no mueve la ropa');
  // 6. Tocar elige; arrastrar lo elegido lo mueve
  await g.getByRole('button', { name: 'Frente' }).click(); await pausa(1500); const m = await centro('remera'); await g.mouse.click(m.x, m.y); await pausa(400); await g.locator('.mando').waitFor({ timeout: 3000 }); await g.mouse.move(m.x, m.y); await g.mouse.down(); await g.mouse.move(m.x + 5, m.y); await g.mouse.move(m.x + 30, m.y - 12, { steps: 5 }); await pausa(500); const n = await centro('remera'); assert.ok(Math.hypot(n.x - m.x - 30, n.y - m.y + 12) < 1.5, JSON.stringify([m, n])); await g.mouse.up(); ok('tocar elige y arrastrar mueve con el puntero');
  // 7. Lejos del cuerpo vuelve al ropero
  await pausa(300); await g.mouse.move(n.x, n.y); await g.mouse.down(); await g.mouse.move(caja.x + 12, caja.y + 75, { steps: 6 }); await pausa(500); await g.mouse.up(); await pausa(300); const quedan = (await leer()).puestas.map((k) => k.id); if (modo === 'pc') { assert.deepEqual(quedan, ['jean']); ok('soltar lejos devuelve la prenda al ropero'); }
  // 8. Tatuaje, cuerpo, guardar y recargar
  await g.getByRole('tab', { name: 'Tatuaje' }).click(); await g.getByRole('button', { name: 'Agregar tatuaje' }).click(); await pausa(500); await g.getByRole('tab', { name: 'Cuerpo' }).click(); await g.getByRole('group', { name: 'Zonas del cuerpo' }).getByRole('button', { name: 'Cadera y muslos' }).click(); await g.getByLabel('Ancho de cadera', { exact: true }).fill('0.5'); await pausa(900); const v = await leer(); assert.equal(v.tatuajes.length, 1); assert.equal(v.cuerpo.cadera, 0.5);
  await g.reload(); await listo(); await pausa(500); assert.deepEqual(await leer(), v); ok('guardar y recargar: idéntico');
  // 9. Cuerpo: moldear arrastrando, lados, candados, azar y deshacer
  await g.getByRole('tab', { name: 'Cuerpo' }).click(); await g.getByRole('button', { name: 'Frente' }).click(); await pausa(1200);
  const zonas = g.getByRole('group', { name: 'Zonas del cuerpo' }), cuerpo = async () => (await leer()).cuerpo;
  const punto = (id) => g.evaluate((id) => { const e = window.juego.escena, c = document.querySelector('canvas').getBoundingClientRect(); let s = null, n = 0; for (let y = c.top + 60; y < c.bottom - 10; y += 5) for (let x = c.left + c.width / 2 + 2; x < c.right - 60; x += 5) { if (document.elementFromPoint(x, y)?.tagName !== 'CANVAS') continue; const z = e.zonaEn(x, y); if (z && e.nombreZona(z.z) === id && ++n && (!s || n % 3 === 0)) s = { x, y }; } return s; }, id);
  const arrastrar = async (a, dx, dy) => { await g.mouse.move(a.x, a.y); await pausa(200); await g.mouse.down(); for (let i = 1; i <= 6; i++) { await g.mouse.move(a.x + (dx * i) / 6, a.y + (dy * i) / 6); await pausa(40); } const texto = await g.locator('.pista').textContent({ timeout: 500 }).catch(() => ''); await g.mouse.up(); await pausa(500); return texto; };
  await g.evaluate(() => window.juego.poner({ cuerpo: {}, puestas: [], candados: [] })); await pausa(900);
  let z = await punto('muslos'); const pista = await arrastrar(z, 54, 0); let f = await cuerpo(); assert.ok(Math.abs(f.muslos - 0.3) < 0.03, JSON.stringify(f)); assert.match(pista, /Muslo/); ok('moldear: arrastrar el muslo 54 px lo ensancha 30 % y avisa qué cambia');
  await g.getByRole('button', { name: 'Deshacer' }).click(); await pausa(300); assert.deepEqual(await cuerpo(), {}); await g.getByRole('button', { name: 'Rehacer' }).click(); await pausa(300); assert.deepEqual(await cuerpo(), f); ok('deshacer y rehacer: un arrastre cuenta como un paso');
  await g.getByLabel('Simetría: los dos lados iguales').uncheck(); await zonas.getByRole('button', { name: 'Brazos y manos' }).click(); await g.getByLabel('Grosor del brazo, izquierda', { exact: true }).fill('0.8'); await pausa(300);
  f = await cuerpo(); const uno = Object.keys(f).find((k) => k.endsWith('.i')); assert.ok(uno && f[uno] === 0.8 && !f[uno.replace('.i', '.d')], JSON.stringify(f)); await g.getByLabel('Simetría: los dos lados iguales').check(); ok('sin simetría se edita un solo lado');
  await zonas.getByRole('button', { name: 'General' }).click(); await g.getByLabel('Altura', { exact: true }).fill('0.4'); await g.getByRole('button', { name: 'Conservar: Altura' }).click(); assert.ok(await g.getByLabel('Altura', { exact: true }).isDisabled());
  for (let i = 0; i < 4; i++) { await g.getByRole('button', { name: 'Aleatorio' }).click(); await pausa(250); assert.equal((await cuerpo()).altura, 0.4); } await pausa(700); ok('aleatorio respeta el candado');
  await g.getByRole('button', { name: 'Cuerpos', exact: true }).click(); assert.equal(await g.locator('.cuerpos button').count(), 30); await g.getByRole('button', { name: 'Nadadora' }).click(); await pausa(300); f = await cuerpo(); assert.equal(f.hombros, 0.8); assert.equal(f.altura, 0.4); await g.getByRole('button', { name: 'Cuerpos', exact: true }).click(); ok('30 cuerpos predefinidos');
  await g.getByLabel('Moldear arrastrando sobre el cuerpo').uncheck(); f = await cuerpo(); await arrastrar({ x: z.x, y: z.y }, 40, 0); assert.deepEqual(await cuerpo(), f); await g.getByLabel('Moldear arrastrando sobre el cuerpo').check(); ok('con el moldeado apagado, arrastrar gira');
  // 10. Botones de al menos 44 px
  const chicos = await g.$$eval('button', (l) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.width < 43.5 || r.height < 43.5); }).map((x) => x.textContent)); assert.deepEqual(chicos, []); ok('todos los botones miden 44 px o más');
  assert.deepEqual(errores, []); ok('sin errores en la consola'); await b.close();
})().catch((e) => { console.error('FALLA', e.message); process.exit(1); });
