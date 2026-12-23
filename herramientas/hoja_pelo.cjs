/* Miniaturas de los estilos de pelo. Necesita la versión compilada en 4173 (o PUERTO).
   node herramientas/hoja_pelo.cjs [id,id]   escribe public/f3/pelo_<id>.webp */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const solo = process.argv[2]?.split(','), C = JSON.parse(fs.readFileSync(path.join(__dirname, '../contenido/pelos.json'), 'utf8')).filter((e) => !solo || solo.includes(e.id)), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([0, 1, 2].map(async (k) => {
    const g = await b.newPage({ viewport: { width: 500, height: 400 } }); await g.goto(`http://localhost:${process.env.PUERTO || 4173}/`); await g.waitForSelector('main[data-estado=listo]', { timeout: 40000 });
    for (let i = k; i < C.length; i += 3) {
      const u = await g.evaluate(async (e) => {
        const j = window.juego, x = j.escena; x.piso.visible = false; j.poner({ cuerpo: {}, puestas: [], pelo: { ...j.peinado(e.peinado), tinte: { raiz: '#5a3524', medios: '#7a4a2e', puntas: '#8f6040' } } }); await new Promise((r) => setTimeout(r, 700));
        const L = Math.max(...Object.entries(e.peinado.sectores).filter(([s]) => !s.startsWith('flequillo')).map(([, q]) => q.largo)), P = e.peinado.sectores.coronilla, sube = (P.forma === 'afuera' && P.largo > 0.08) || !!e.peinado.atados?.some((a) => a.alto > 40), atado = e.peinado.atados?.some((a) => a.toma === 'todo') || e.peinado.hileras?.zona === 'todo', alto = sube && (atado || L < 0.3) ? 0.74 : atado ? 0.62 : L > 0.3 ? 0.82 : 0.6; Object.assign(x.meta, { dist: alto * 2, y: (sube ? 2.04 : atado ? 1.93 : 1.9) - alto / 2 }); x.fijar(e.vista ?? 28, 4); await new Promise((r) => setTimeout(r, 200));
        const d = x.captura(320, 400), c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = 320; c.height = 400; c.getContext('2d').putImageData(d, 0, 0); m.width = 160; m.height = 200; const t = m.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(c, 0, 0, 160, 200); return m.toDataURL('image/webp', 0.86);
      }, C[i]);
      fs.writeFileSync(path.join(__dirname, `../public/f3/pelo_${C[i].id}.webp`), Buffer.from(u.split(',')[1], 'base64'));
    }
  }));
  console.log(C.length, 'miniaturas'); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
