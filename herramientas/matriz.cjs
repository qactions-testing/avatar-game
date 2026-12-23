// Matriz visual: cada conjunto en 6 cuerpos y 4 ángulos. Necesita la versión compilada en :4173.
// node herramientas/matriz.cjs <salida.jpg> '<[puestas][] en JSON>' [cuerpos] [vistas] [ancho] [alto] [distancia] [altura de cámara]
const { chromium } = require('playwright');
const [, , sal, txt, cs = 'base,caderaAncha,bustoGrande,alta,baja,grande', vs = 'frente,tres,perfil,espalda', w = '190', h = '330', dist = '3.5', alto = '.9'] = process.argv, W = +w, H = +h;
const V = { frente: [0, 0], tres: [40, 4], perfil: [90, 0], espalda: [180, 0], atras: [-140, 6], arriba: [20, 40] };
const C = { base: {}, caderaAncha: { cadera: 1, gluteos: 1, muslos: 1, cintura: -0.6 }, bustoGrande: { busto: 1, alturaBusto: 0.5, cintura: -0.8 }, alta: { altura: 1, largoMuslo: 1, largoPantorrilla: 1, peso: -0.7, cuello: 0.6 }, baja: { altura: -1, largoMuslo: -0.6, largoPantorrilla: -0.6, peso: 0.5 }, grande: { peso: 1, abdomen: 1, brazo: 1, antebrazo: 1, hombros: 0.8, busto: 0.7 } };
// En un conjunto, {"joya":"argollas"} pone una joya en su lugar de siempre
// PELO=pixie despeja el torso; CX=-.4 corre la cámara, en anchos de cuadro
const PELO = process.env.PELO ? JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../contenido/pelos.json'), 'utf8')).find((e) => e.id === process.env.PELO).peinado : null;
const conjuntos = JSON.parse(txt), cuerpos = cs.split(','), vistas = vs.split(',');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), T = []; conjuntos.forEach((q, i) => cuerpos.forEach((c) => T.push([i, c, q]))); const R = {}; let mal = 0;
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    const mias = T.filter((_, i) => i % 4 === k); if (!mias.length) return; const g = await b.newPage({ viewport: { width: 700, height: 600 } }); g.on('console', (m) => { if (m.type() === 'error') { mal++; console.log(m.text().slice(0, 900)); } }); g.on('pageerror', (e) => { mal++; console.log('ERROR', e.message); });
    await g.goto(`http://localhost:${process.env.PUERTO || 4173}/`); await g.waitForSelector('main[data-estado=listo]', { timeout: 60000 });
    for (const [i, c, q] of mias) R[i + c] = await g.evaluate(async ({ q, m, vistas, V, W, H, dist, alto, pelo, cx }) => {
      const j = window.juego, x = j.escena, z = 1 + 0.08 * (m.altura ?? 0); if (pelo) { const a = j.leer().pelo; j.poner({ pelo: { ...a, ...pelo, sectores: Object.fromEntries(Object.entries(a.sectores).map(([k, v]) => [k, { ...v, ...pelo.sectores[k] }])), fibra: { ...a.fibra, ...pelo.fibra } } }); } j.poner({ cuerpo: m, puestas: q.filter((p) => !p.joya).map((p) => ({ dx: 0, dy: 0, dz: 0, giro: [0, 0, 0, 1], escala: 1, color: '#c9c2b8', ...p })), joyas: q.filter((p) => p.joya).map(({ joya, ...p }) => ({ ...x.nuevaJoya(joya), ...p })) }); for (let k = 0; k < 40 && (k < 5 || x.borrador); k++) await new Promise((r) => setTimeout(r, 200)); await new Promise((r) => setTimeout(r, 300)); const r = [];
      for (const v of vistas) { Object.assign(x.meta, { dist: dist * z, y: alto * z, x: cx }); x.fijar(...V[v]); await new Promise((s) => setTimeout(s, 90)); const d = x.captura(W, H), c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(d, 0, 0); r.push(c.toDataURL('image/webp', 0.93)); } return r;
    }, { q, m: C[c], vistas, V, W, H, dist: +dist, alto: +alto, pelo: PELO, cx: +(process.env.CX || 0) });
  }));
  const columnas = cuerpos.length > 1 ? Math.min(cuerpos.length, Math.max(1, Math.floor(2300 / (W * vistas.length)))) : Math.max(1, Math.floor(2300 / (W * vistas.length))), p = await b.newPage({ viewport: { width: columnas * W * vistas.length, height: 300 } });
  await p.setContent(`<body style="margin:0;background:#fbf6ec;display:flex;flex-wrap:wrap;font:12px sans-serif">${T.map(([i, c, q]) => `<div><div style="height:0;width:0;white-space:nowrap;position:relative;z-index:2;visibility:${process.env.MUDA ? "hidden" : "visible"}">${q.map((x) => x.joya ?? x.id).join('+')} · ${c}</div>${R[i + c].map((u) => `<img src="${u}" width=${W} height=${H} style="display:inline-block">`).join('')}</div>`).join('')}`); await p.waitForTimeout(200);
  await p.screenshot({ path: sal, fullPage: true, type: 'jpeg', quality: 88 }); await b.close(); console.log(sal, mal ? `${mal} errores` : 'sin errores');
})().catch((e) => { console.error(e.message); process.exit(1); });
