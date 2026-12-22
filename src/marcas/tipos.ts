export const TIPOS_MODELO = ['arriba', 'abajo', 'vestidos', 'abrigo', 'calzado'] as const;
export type TipoModelo = (typeof TIPOS_MODELO)[number];
/** Retoques a mano sobre el ajuste automático. */
export interface Retoque { /** Cuartos de vuelta hacia el costado y hacia adelante. */ vuelta: number; parado: number; /** Multiplicadores de tamaño. */ escala: number; ancho: number; fondo: number; /** Metros. */ subir: number; adelante: number; /** Grados que bajan los brazos del modelo: 0 en cruz, 90 colgando. Sin valor, se calcula. */ brazos: number | null; /** 0 como viene, 1 pegado al cuerpo. */ cenir: number }
export const SIN_RETOQUE: Retoque = { vuelta: 0, parado: 0, escala: 1, ancho: 1, fondo: 1, subir: 0, adelante: 0, brazos: null, cenir: 0 };
export type Archivos = Map<string, Uint8Array>;
/** Falla que se le puede explicar a quien carga el archivo. El texto sale de `textos.importar.fallas`. */
export class Falla extends Error { constructor(readonly clave: string, readonly dato = '') { super(`${clave} ${dato}`.trim()); } }
