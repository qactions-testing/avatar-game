import { SIN_RETOQUE, TIPOS_MODELO, type Retoque, type TipoModelo } from './tipos.ts';

export const LICENCIAS = ['propia', 'permiso', 'cc0', 'ccby', 'otraLibre', 'personal', 'noComercial'] as const;
export const CATEGORIAS = ['logo', 'textura', ...TIPOS_MODELO] as const;
export type Categoria = (typeof CATEGORIAS)[number];
/** Cómo se acomodó un modelo la última vez. */
export interface Ajuste { apagadas: number[]; retoque: Retoque }
export interface Ficha { marca: string; nombre: string; anio: number | null; categoria: Categoria; origen: string; licencia: (typeof LICENCIAS)[number]; ajuste?: Ajuste; /** Saca el blanco de alrededor del dibujo. */ sinFondo?: boolean }
export const esModelo = (c: string): c is TipoModelo => (TIPOS_MODELO as readonly string[]).includes(c);
const MODELO = /\.(glb|gltf|obj|zip)$/i, IMAGEN = /\.(svg|png|jpe?g|webp)$/i;
export const pareceModelo = (n: string): boolean => MODELO.test(n), pareceImagen = (n: string): boolean => IMAGEN.test(n);
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PISTAS: [TipoModelo, RegExp][] = [['calzado', /zapat|shoe|sneaker|bota|boot|sandal|taco|ojota|calzad/], ['vestidos', /vestid|dress|enterit|jumpsuit/], ['abrigo', /campera|jacket|tapado|coat|abrigo|parka|piloto|blazer/], ['abajo', /jean|pantal|pant|trouser|short|poller|skirt|calza|legging|jogg?(er|ing)/], ['arriba', /remera|shirt|top|buzo|hoodie|sweater|camis|chomba|polo|musculosa/]];
/** Tipo de prenda según el nombre del archivo; si no dice nada, sin valor. */
export const tipoPorNombre = (n: string): TipoModelo | null => PISTAS.find(([, r]) => r.test(llano(n)))?.[0] ?? null;
export const nombrePorArchivo = (n: string): string => { const s = n.split(/[\\/]/).pop()!.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(); return (s.charAt(0).toUpperCase() + s.slice(1)).slice(0, 40); };

const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d), txt = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
export function validarRetoque(x: unknown): Retoque {
  const r = (x ?? {}) as Partial<Retoque>; return { vuelta: Math.round(num(r.vuelta, 0, 3, 0)), parado: Math.round(num(r.parado, 0, 3, 0)), escala: num(r.escala, 0.5, 2, 1), ancho: num(r.ancho, 0.5, 2, 1), fondo: num(r.fondo, 0.5, 2, 1), subir: num(r.subir, -0.5, 0.5, 0), adelante: num(r.adelante, -0.3, 0.3, 0), brazos: typeof r.brazos === 'number' ? num(r.brazos, -20, 110, 0) : null, cenir: num(r.cenir, 0, 1, 0) };
}
/** Ficha de cualquier origen, revisada campo por campo. Lo que falta sale del nombre del archivo y de la carpeta. */
export function validarFicha(x: unknown, archivo = '', carpeta = ''): Ficha {
  const f = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof Ficha, unknown>>, a = Number(f.anio), modelo = pareceModelo(archivo), c = CATEGORIAS.find((k) => k === f.categoria), aj = f.ajuste as Partial<Ajuste> | undefined;
  const categoria: Categoria = c && (!archivo || esModelo(c) === modelo) ? c : modelo ? tipoPorNombre(archivo) ?? 'arriba' : 'logo';
  return { marca: txt(f.marca, 40) || txt(carpeta, 40), nombre: txt(f.nombre, 40) || nombrePorArchivo(archivo) || '—', anio: Number.isInteger(a) && a >= 1800 && a <= 2100 ? a : null, categoria, origen: txt(f.origen, 300), licencia: LICENCIAS.find((k) => k === f.licencia) ?? 'personal',
    ...(aj && esModelo(categoria) ? { ajuste: { apagadas: Array.isArray(aj.apagadas) ? aj.apagadas.filter((n) => Number.isInteger(n) && n >= 0).slice(0, 500) : [], retoque: validarRetoque(aj.retoque) } } : {}), ...(f.sinFondo === true ? { sinFondo: true } : {}) };
}
/** Partes que suelen ser el maniquí y no la prenda. */
export const esMuneco = (n: string): boolean => /(^|[^a-z])(body|skin|avatar|mannequin|manikin|head|hands?|feet|face|hair|eyes?|piel|cuerpo|maniqui|cabeza|manos?)([^a-z]|$)/.test(llano(n));
export { SIN_RETOQUE };
