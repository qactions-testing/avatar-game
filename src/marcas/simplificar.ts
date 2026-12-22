import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import type { Simplificar } from './adaptar.ts';
/** Reducción de polígonos de meshoptimizer (MIT): respeta los bordes del dibujo y saca piezas sueltas diminutas. */
export async function cargarSimplificador(): Promise<Simplificar> {
  await S.ready; return (tri, pos, uv, meta) => { const u = Float32Array.from(uv); let r = S.simplifyWithAttributes(tri, pos, 3, u, 2, [0.4, 0.4], null, meta * 3, 0.03, ['Prune'])[0]; /* costuras de dibujo que frenan la reducción: se permite cruzarlas */ if (r.length > meta * 3 * 1.4) r = S.simplifyWithAttributes(r, pos, 3, u, 2, [0.2, 0.2], null, meta * 3, 0.08, ['Prune', 'Permissive'])[0]; return r; };
}
