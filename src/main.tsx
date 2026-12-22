import { createRoot } from 'react-dom/client';
import carpeta from 'virtual:marcas';
import { App } from './interfaz/App.tsx';
import { avisar } from './interfaz/avisos.ts';
import { cargarMaterial } from './marcas/material.ts';
import { autoguardar } from './nucleo/juego.ts';
import textos from './textos.json';
import '@fontsource-variable/fredoka';
import './letras.css';
import './estilos.css';
const raiz = document.getElementById('root')!;
// El material propio va primero: el personaje guardado puede tenerlo puesto
void cargarMaterial(carpeta, (n, m) => { raiz.textContent = textos.importar.preparando.replace('{n}', String(n)).replace('{m}', String(m)); }).catch((e: unknown) => { console.warn(e); return [] as string[]; }).then((fallas) => {
  autoguardar(); raiz.textContent = ''; createRoot(raiz).render(<App />); if (fallas.length) avisar(textos.importar.noEntraron.replace('{n}', fallas.join(', ')));
});
