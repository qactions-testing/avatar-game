export type IdVariante = 'A' | 'B' | 'C';
export interface Variante {
  /** Ancho de la transición entre tonos: 0 = corte neto. */
  borde: number;
  /** Cuánto pesa el tercer tono (sombra profunda). */
  profundo: number;
  /** Mezcla entre tonos planos (0) y degradado continuo (1). */
  degradado: number;
  sombra: number;
  textura: number;
  brillo: number;
  linea: number;
  grosor: number;
  /** 0 = línea casi negra; 1 = línea del color de la zona, más oscura. */
  lineaColor: number;
  contraluz: number;
}
export const VARIANTES: Record<IdVariante, Variante> = {
  A: { borde: 0.012, profundo: 0.35, degradado: 0, sombra: 1, textura: 0.35, brillo: 0.85, linea: 1, grosor: 1.25, lineaColor: 0.12, contraluz: 0 },
  B: { borde: 0.075, profundo: 0.75, degradado: 0.18, sombra: 0.92, textura: 0.6, brillo: 1, linea: 0.8, grosor: 1, lineaColor: 0.6, contraluz: 0.25 },
  C: { borde: 0.2, profundo: 0.9, degradado: 0.6, sombra: 0.9, textura: 1, brillo: 0.8, linea: 0.4, grosor: 0.75, lineaColor: 0.9, contraluz: 0.5 },
};
