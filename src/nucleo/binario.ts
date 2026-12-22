export interface Campo { tipo: string; desde: number; largo: number }
export type Campos = Record<string, Campo>;
const TIPOS = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array } as const;
export type Lista = Float32Array | Uint16Array | Int16Array | Uint8Array;

export function leer(datos: ArrayBuffer, campos: Campos, nombre: string): Lista {
  const c = campos[nombre];
  const T = c && TIPOS[c.tipo as keyof typeof TIPOS];
  if (!c || !T) throw new Error(`Campo desconocido: ${nombre}`);
  return new T(datos, c.desde, c.largo);
}
/** Hueso de las poses: su articulación es el promedio de estos vértices. */
export interface HuesoIndice { id: string; padre: number; v: number[] }
export interface IndiceCuerpo { huesos: HuesoIndice[]; archivo: string; campos: Campos; escala: Record<string, number>; controles: string[]; articulaciones: number[][]; pose: { brazo: number; antebrazo: number; pierna: number }; ojos: [number, number, number] }
export interface IndicePieza { archivo: string; campos: Campos; escalas: Partial<Record<'x' | 'y' | 'z', [number, number, number]>>; /** Calzado: true si se modeló con el pie apoyado y se dobla con él; false si ya trae la forma de su taco. */ pies?: boolean }
export interface Indice { cuerpo: IndiceCuerpo; piezas: Record<string, IndicePieza> }
