import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

/** Las licencias MIT, OFL y Apache piden que su texto acompañe a lo que se publica. */
export const PAQUETES = ['react', 'react-dom', 'scheduler', 'three', /* viene dentro de three */ 'fflate', 'zustand', '@fontsource-variable/fredoka', '@fontsource/cinzel', '@fontsource/pinyon-script', '@fontsource/pirata-one', '@fontsource/rye', '@fontsource/sacramento', '@fontsource/special-elite'];
export function textoLicencias(raiz: string): string {
  const l = PAQUETES.map((p) => { const d = resolve(raiz, 'node_modules', p), v = (JSON.parse(readFileSync(`${d}/package.json`, 'utf8')) as { version: string }).version; return `${p} ${v}\n\n${readFileSync(`${d}/LICENSE`, 'utf8').trim()}`; });
  return `Programas y tipografías que usa el juego, con su licencia.\n\n${l.join(`\n\n${'='.repeat(72)}\n\n`)}\n`;
}
export const licencias = (): Plugin => ({ name: 'licencias', generateBundle() { this.emitFile({ type: 'asset', fileName: 'licencias.txt', source: textoLicencias('.') }); } });
