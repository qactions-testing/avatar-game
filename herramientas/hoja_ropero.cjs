/* Miniaturas de las prendas, las joyas y los accesorios para el ropero: cada una sola, en su primer color. Necesita la versión compilada en 4173.
   node herramientas/hoja_ropero.cjs [id,id]   escribe public/f3/ropero_<id>.webp */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const C = JSON.parse(fs.readFileSync(path.join(__dirname, '../contenido/prendas.json'), 'utf8')), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 900, height: 700 } });
  await g.goto('http://localhost:4173/'); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 });
  const J = JSON.parse(fs.readFileSync(path.join(__dirname, '../contenido/joyas.json'), 'utf8')); C.push(...J);
  const solo = process.argv[2]?.split(','); for (const f of C.filter((x) => !solo || solo.includes(x.id))) {
    const u = await g.evaluate(async (f) => { const e = window.juego.escena; if (f.modo) { window.juego.poner({ cuerpo: {}, puestas: [], joyas: [e.nuevaJoya(f.id)] }); await new Promise((r) => setTimeout(r, 500)); return e.miniatura(200, 220, f.id); } window.juego.poner({ cuerpo: {}, joyas: [], puestas: [{ id: f.id, dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1], escala: 1, color: f.colores[0] }] }); await new Promise((r) => setTimeout(r, 1500)); return window.juego.escena.miniatura(200, 220, f.id); }, f);
    fs.writeFileSync(path.join(__dirname, `../public/f3/ropero_${f.id}.webp`), Buffer.from(u.split(',')[1], 'base64')); console.log(f.id, u.length);
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
