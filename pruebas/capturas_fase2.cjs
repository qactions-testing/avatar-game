/* Capturas de las variantes. Uso: node pruebas/capturas_fase2.cjs <carpeta> [url] */
const { chromium } = require('playwright');
(async () => {
  const [dir, url = 'http://localhost:4173'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const tomas = [];
  for (const v of ['A', 'B', 'C']) { tomas.push([`${v}_cara`, `variante=${v}&vista=cara`], [`${v}_cuerpo`, `variante=${v}`]); }
  if (process.env.EXTRA) for (const g of [35, 90, 180]) tomas.push([`B_giro${g}`, `variante=B&giro=${g}`], [`B_cara${g}`, `variante=B&vista=cara&giro=${g}`]);
  const errores = [];
  const una = async ([n, p]) => {
    const pg = await b.newPage({ viewport: { width: 964, height: 900 }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
    pg.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) errores.push(`${n}: ${m.text().slice(0, 900)}`); });
    pg.on('pageerror', (e) => errores.push(`${n}: ${e.message}`));
    await pg.goto(`${url}/?${p}`); await pg.waitForSelector('main:not([data-estado=cargando])', { timeout: 40000 }); await pg.waitForTimeout(900);
    await pg.locator('canvas').screenshot({ path: `${dir}/${n}.png` }); await pg.close();
  };
  for (let i = 0; i < tomas.length; i += 3) await Promise.all(tomas.slice(i, i + 3).map(una));
  await b.close(); console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores'); process.exitCode = errores.length ? 1 : 0;
})();
