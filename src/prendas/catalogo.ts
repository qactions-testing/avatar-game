import fichas from '../../contenido/prendas.json' with { type: 'json' };
import moldes from '../../contenido/moldes.json' with { type: 'json' };
import ropa from '../../contenido/ropa.json' with { type: 'json' };
import hormas from '../../contenido/hormas.json' with { type: 'json' };
import calzado from '../../contenido/calzado.json' with { type: 'json' };
import type { FichaPrenda } from './vestir.ts';

type Suelto = Record<string, unknown>;
const esObjeto = (x: unknown): x is Suelto => !!x && typeof x === 'object' && !Array.isArray(x);
/** Une una receta con sus cambios. Un valor nulo saca la pieza. */
export function unir(a: Suelto, b: Suelto): Suelto { const r = { ...a }; for (const [k, v] of Object.entries(b)) { if (v === null) delete r[k]; else r[k] = esObjeto(v) && esObjeto(r[k]) ? unir(r[k], v) : v; } return r; }
/** Todas las prendas: las de malla propia y las que se cortan con un molde. Cada una es su molde más lo que cambia. */
export function armarCatalogo(): FichaPrenda[] {
  const M = { ...moldes, ...hormas } as Record<string, Suelto>; return [...(fichas as FichaPrenda[]), ...[...(ropa as Suelto[]), ...(calzado as Suelto[])].map((f) => { const m = M[f.patron as string], r = unir(m, f) as unknown as FichaPrenda; if (r.corte && r.hechura?.ingle) r.corte = { ...r.corte, ingle: true }; if (r.corte && r.hechura?.capa) r.corte = { ...r.corte, capa: true }; if (r.zapato?.giro) r.pie = { giro: r.zapato.giro, punta: r.zapato.giro }; r.etiquetas = [...new Set([...(m.etiquetas as string[]), ...((f.etiquetas as string[] | undefined) ?? [])])]; return r; })];
}
