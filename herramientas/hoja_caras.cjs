/* Miniaturas de las 40 caras predefinidas. Necesita la versión compilada en 4173.
   node herramientas/hoja_caras.cjs <salida.png>   y después cwebp o Pillow a public/f3/caras.webp */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const C = JSON.parse(fs.readFileSync(path.join(__dirname, '../contenido/caras.json'), 'utf8')), L = 120, F = [], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    const g = await b.newPage({ viewport: { width: 700, height: L * 2 } }); await g.goto('http://localhost:4173/'); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 });
    await g.addStyleTag({ content: `aside,nav,.pista{display:none!important}.lienzo{position:fixed!important;inset:0 auto auto 0;width:${L * 2}px!important;height:${L * 2}px!important}` });
    for (let i = k; i < C.length; i += 4) {
      await g.evaluate(async (c) => { const e = window.juego.escena; e.piso.visible = false; window.juego.poner({ cuerpo: c.valores, piel: c.piel, ojos: { i: c.ojos, d: c.ojos }, tonos: c.tonos }); await new Promise((r) => setTimeout(r, 650)); let y = 0; for (let i = 1; i < 13380 * 3; i += 3) y = Math.max(y, e.cuerpo.pos[i]); Object.assign(e.meta, { giro: 12, alto: 0, dist: 0.72, y: y - 0.13 }); e.asentar(); await new Promise((r) => setTimeout(r, 300)); }, C[i]);
      F[i] = (await g.screenshot({ clip: { x: 0, y: 0, width: L * 2, height: L * 2 } })).toString('base64');
    }
  }));
  const g = await b.newPage({ viewport: { width: L * 10, height: L * 4 } }); await g.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(10,${L}px)">` + F.map((f) => `<img style="display:block" width=${L} src="data:image/png;base64,${f}">`).join('')); await g.waitForTimeout(400); await g.screenshot({ path: process.argv[2] }); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
