// Miniaturas de los fondos y las poses, sacadas del propio juego. Necesita el juego construido y servido: npm run build && npm run preview.
const { chromium } = require('playwright'), { writeFileSync } = require('node:fs'), { join } = require('node:path');
const FONDOS = require('../contenido/fondos.json'), POSES = require('../contenido/poses.json').poses, sal = join(__dirname, '../public/fondos');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage({ viewport: { width: 700, height: 600 } }); await g.goto(process.env.URL ?? 'http://localhost:4173/'); await g.waitForSelector('main[data-estado=listo]', { timeout: 60000 });
  const r = await g.evaluate(async ([F, P]) => {
    const e = juego.escena, lamina = (cols, filas, w, h) => { const c = document.createElement('canvas'); c.width = cols * w; c.height = filas * h; return [c, c.getContext('2d')]; }, dos = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    juego.poner({ puestas: ['remera', 'jean', 'zapatillas'].map((id, i) => ({ id, dx: 0, dy: 0, dz: 0, escala: 1, giro: [0, 0, 0, 1], color: ['#e8557f', '#3b5f8a', '#ffffff'][i] })), aire: false }); await new Promise((f) => setTimeout(f, 900));
    const [cp, xp] = lamina(5, 4, 108, 156); e.posar(true); for (let i = 0; i < P.length; i++) { juego.poner({ pose: P[i] }); await dos(); await dos(); const m = new Image(); m.src = e.miniatura(216, 312); await m.decode(); xp.drawImage(m, (i % 5) * 108, Math.floor(i / 5) * 156, 108, 156); } e.posar(false); await dos();
    const [cf, xf] = lamina(7, 5, 128, 160); for (let i = 0; i < F.length; i++) { await e.fondo(F[i]); e.fijar(F[i] === 'parque' || F[i] === 'europa' ? 8 : 0, 3); Object.assign(e.cam, { y: 1.35, dist: 5.4, x: 0 }); for (const o of e.grupo.children) if (o !== e.decorado.malla) { o.antes = o.visible; o.visible = false; } const v = Object.getOwnPropertyDescriptor(e, 'apoyos'); e.apoyos = () => [90, 0, 90, 0]; const d = e.captura(256, 320); if (!v) delete e.apoyos; for (const o of e.grupo.children) if (o !== e.decorado.malla) o.visible = o.antes; const c = document.createElement('canvas'); c.width = 256; c.height = 320; c.getContext('2d').putImageData(d, 0, 0); xf.drawImage(c, (i % 7) * 128, Math.floor(i / 7) * 160, 128, 160); }
    return [cp.toDataURL('image/webp', 0.86), cf.toDataURL('image/webp', 0.82)];
  }, [FONDOS.map((f) => f.id), POSES.map((p) => p.id)]);
  for (const [i, n] of [[0, 'poses'], [1, 'lamina']]) { const d = Buffer.from(r[i].split(',')[1], 'base64'); writeFileSync(join(sal, `${n}.webp`), d); console.log(n, d.length); } await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
