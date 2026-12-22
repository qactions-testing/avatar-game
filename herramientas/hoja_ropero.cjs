/* Miniaturas de las prendas, las joyas y los accesorios para el ropero: cada una sola, en su primer color. Necesita la versión compilada en 4173.
   PARTE=1/4 node herramientas/hoja_ropero.cjs [id,id | faltan]   escribe public/f3/ropero_<id>.webp */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const lee = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, `../contenido/${n}.json`), 'utf8')), en = (id) => path.join(__dirname, `../public/f3/ropero_${id}.webp`), C = [...lee('prendas'), ...lee('ropa'), ...lee('calzado'), ...lee('joyas')];
  const pide = process.argv[2], solo = pide === 'faltan' ? C.filter((f) => !fs.existsSync(en(f.id))).map((f) => f.id) : pide?.split(','), [k, n] = (process.env.PARTE || '1/1').split('/').map(Number);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 420, height: 320 } }); g.on('pageerror', (e) => console.log('ERROR', e.message));
  await g.goto(`http://localhost:${process.env.PUERTO || 4173}/`); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 }); let peso = 0, hechas = 0;
  for (const f of C.filter((x) => !solo || solo.includes(x.id)).filter((_, i) => i % n === k - 1)) {
    const u = await g.evaluate(async (f) => {
      const e = window.juego.escena, cuadro = () => new Promise((r) => requestAnimationFrame(() => r())); window.juego.poner({ cuerpo: {}, puestas: f.modo ? [] : [{ id: f.id, dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1], escala: 1, color: f.colores[0] }], joyas: f.modo ? [e.nuevaJoya(f.id)] : [] });
      if (f.modo) await new Promise((r) => setTimeout(r, 400)); else for (let i = 0; i < 400 && !e.piezas.get(f.id)?.malla.visible; i++) await new Promise((r) => setTimeout(r, 15)); for (let i = 0; i < 3; i++) await cuadro(); await e.aplicar(window.juego.leer()); await cuadro(); return e.miniatura(160, 176, f.id);
    }, f);
    const d = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(en(f.id), d); peso += d.length; hechas++;
  }
  console.log(`parte ${k}/${n}: ${hechas} miniaturas, ${(peso / 1024).toFixed(0)} KB`); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
