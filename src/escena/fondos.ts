import lista from '../../contenido/fondos.json' with { type: 'json' };
/** Luz que el lugar le da al personaje: `de` es de dónde viene, en ejes del juego. */
export interface Fondo { id: string; nombre: string; /** Cenit, horizonte y lo que se ve debajo del piso. */ cielo: [string, string, string]; luz: { de: [number, number, number]; color: string; sombra: string } }
export const LISTA_FONDOS = lista as unknown as Fondo[];
export const FONDOS = new Map(LISTA_FONDOS.map((f) => [f.id, f]));
/** Vacío: la plataforma del estudio. Un color: fondo liso. Si no, el id de un lugar. */
export const esFondo = (x: unknown): x is string => typeof x === 'string' && (x === '' || /^#[0-9a-f]{6}$/i.test(x) || FONDOS.has(x));
export interface MallaFondo { min: number[]; lado: number[]; pos: Uint16Array; color: Uint8Array; tri: Uint16Array | Uint32Array }
/** Formato propio de blender/fase14/taller.py: cabecera, posiciones por eje, triángulos y colores por canal. */
export function leerFondo(b: ArrayBuffer): MallaFondo {
  const v = new DataView(b); if (v.getUint32(0, false) !== 0x464e4431) throw new Error('No es un fondo'); const n = v.getUint32(4, true), t = v.getUint32(8, true), f = (i: number) => v.getFloat32(12 + i * 4, true), ancho = n < 65536 ? 2 : 4; let d = 36;
  if (b.byteLength !== d + n * 9 + t * ancho) throw new Error('Fondo incompleto');
  const P = new Uint16Array(b.slice(d, (d += n * 6))), I = b.slice(d, (d += t * ancho)), C = new Uint8Array(b, d), pos = new Uint16Array(n * 4), color = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 4 + k] = P[k * n + i]; color[i * 4 + k] = C[k * n + i]; }
  return { min: [f(0), f(1), f(2)], lado: [f(3), f(4), f(5)], pos, color, tri: ancho === 2 ? new Uint16Array(I) : new Uint32Array(I) };
}
