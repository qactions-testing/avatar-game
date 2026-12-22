import letras from '../../contenido/letras.json' with { type: 'json' };
import fichas from '../../contenido/tatuajes.json' with { type: 'json' };

/** Diseño del catálogo. `tintas[0]` es la línea; las demás, los rellenos. */
export interface FichaTatuaje { id: string; nombre: string; estilo: string; etiquetas: string[]; tintas: string[]; tam: number; fuente: string; /** Pueblo del que toma el motivo y qué significa. */ pueblo?: string; contexto?: string; /** Diseño hecho de letras: el texto se puede cambiar. */ texto?: string; letra?: string }
export interface Letra { id: string; nombre: string; familia: string }
export const TATUAJES = new Map((fichas as FichaTatuaje[]).map((f) => [f.id, f]));
export const LETRAS = new Map((letras as Letra[]).map((l) => [l.id, l]));
export const ESTILOS: string[] = [...new Set([...TATUAJES.values()].map((f) => f.estilo))];
/** Orden de los dibujos en la lámina de miniaturas. */
export const LAMINA: string[] = [...TATUAJES.values()].filter((f) => !f.texto).map((f) => f.id);
export const LAMINA_COLUMNAS = 8;
export const TEXTO_MAX = 60;
/** Imagen cargada por quien juega, o logo de una marca inventada. */
export const esImagen = (id: unknown): boolean => typeof id === 'string' && /^(propio|fic):[\w-]{1,64}$/.test(id);
export const limpiarTexto = (t: string): string => t.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').split('\n').slice(0, 4).join('\n').slice(0, TEXTO_MAX);
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function buscarTatuajes(texto: string, estilo: string): FichaTatuaje[] {
  const q = llano(texto).split(/\s+/).filter(Boolean); return [...TATUAJES.values()].filter((f) => { if (estilo && f.estilo !== estilo) return false; const t = llano([f.nombre, f.estilo, f.pueblo ?? '', ...f.etiquetas].join(' ')); return q.every((w) => t.includes(w)); });
}
