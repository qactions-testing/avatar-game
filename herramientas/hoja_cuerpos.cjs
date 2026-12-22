/* Capturas de cuerpos para miniaturas y revisión. Necesita la versión compilada en 4173.
   node herramientas/hoja_cuerpos.cjs <carpeta> predefinidos|azar|control [giro] [ropa] */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const [O, modo, giro = '20', ropa = ''] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const J = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, '../contenido', n), 'utf8'));
  let L = modo === 'predefinidos' ? J('cuerpos.json').map((c) => c.valores) : modo === 'azar' ? Array.from({ length: 30 }, (_, i) => ({ semilla: 37 + i * 5 })) : J('cuerpo.json').controles.flatMap((c) => [...(c.menos ? [{ [c.id]: -1 }] : []), { [c.id]: 1 }]);
  const n = 3, tanda = async (k) => {
    const g = await b.newPage({ viewport: { width: 640, height: 560 } }); await g.goto('http://localhost:4173/'); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 });
    await g.addStyleTag({ content: 'aside,nav,.pista{display:none!important} canvas{background:#fbf7ee!important}' }); await g.waitForTimeout(400);
    for (let i = k; i < L.length; i += n) {
      await g.evaluate(async ([v, giro, ropa]) => { const e = window.juego.escena, S = { dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1], escala: 1 }; e.piso.visible = false; const f = v.semilla ? await window.juego.azar(v.semilla) : v; window.juego.poner({ cuerpo: f, puestas: ropa ? ropa.split(',').map((id, i) => ({ id, ...S, color: ['#3b6ea8', '#c2255c', '#222'][i % 3] })) : [] }); await new Promise((r) => setTimeout(r, 650)); Object.assign(e.meta, { giro, alto: 0, y: 0.98, dist: 5.9 }); e.asentar(); await new Promise((r) => setTimeout(r, 350)); }, [L[i], Number(giro), ropa]);
      const c = await g.locator('canvas').boundingBox(); await g.screenshot({ path: `${O}/${modo}_${String(i).padStart(3, '0')}.png`, clip: { x: c.x + c.width / 2 - 140, y: c.y, width: 280, height: 560 } });
    }
  };
  await Promise.all(Array.from({ length: n }, (_, k) => tanda(k))); await b.close(); console.log(L.length, 'capturas');
})().catch((e) => { console.error(e.message); process.exit(1); });
