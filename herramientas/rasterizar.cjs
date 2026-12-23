// Pasa SVG a PNG con fondo transparente. Uso: node rasterizar.cjs <lado> <carpeta de salida> <archivo.svg>…
// Se abren como imagen: el navegador no ejecuta nada de lo que traigan ni sale a la red.
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [, , lado, sal, ...l] = process.argv, b = await chromium.launch(), g = await b.newPage();
  for (const a of l) {
    let t = fs.readFileSync(a, 'utf8'); const r = await g.evaluate(async ({ t, lado }) => {
      const d = new DOMParser().parseFromString(t, 'image/svg+xml').documentElement, n = (k) => parseFloat(d.getAttribute(k)) || 0, v = (d.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      d.querySelectorAll('foreignObject, script').forEach((e) => e.remove()); // un bloque ajeno impide leer el lienzo
      if (v.length !== 4) d.setAttribute('viewBox', `0 0 ${n('width')} ${n('height')}`); const [, , w, h] = v.length === 4 ? v : [0, 0, n('width'), n('height')], k = lado / Math.max(w, h); d.setAttribute('width', w * k); d.setAttribute('height', h * k);
      const u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(d)], { type: 'image/svg+xml' })), i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/png');
    }, { t, lado: +lado }).catch((e) => (console.log(a, e.message.slice(0, 120)), ''));
    if (r) fs.writeFileSync(path.join(sal, path.basename(a, '.svg') + '.png'), Buffer.from(r.split(',')[1], 'base64'));
  }
  await b.close();
})();
