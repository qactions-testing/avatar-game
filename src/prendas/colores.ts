/** Familias de color para buscar en el ropero: a cada color de fábrica le toca una sola. */
export const FAMILIAS = ['blanco', 'gris', 'negro', 'marron', 'beige', 'rojo', 'naranja', 'amarillo', 'verde', 'celeste', 'azul', 'violeta', 'rosa'] as const;
export type Familia = (typeof FAMILIAS)[number];
export const MUESTRAS: Record<Familia, string> = { blanco: '#f6f3ec', gris: '#8d9099', negro: '#23212a', marron: '#6e4630', beige: '#d3bd9a', rojo: '#b3202c', naranja: '#e07a2b', amarillo: '#ecc23a', verde: '#3f7d4d', celeste: '#8fc0e0', azul: '#2b4a8c', violeta: '#7a55a8', rosa: '#ee9dbb' };
export function familia(hex: string): Familia {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, s = d < 0.001 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l < 0.17) return 'negro'; if (d < 0.07 || s < 0.1) return l > 0.82 ? 'blanco' : l < 0.2 ? 'negro' : 'gris'; if (l > 0.9) return 'blanco';
  const h = (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  if (h < 14 || h >= 345) return l > 0.66 ? 'rosa' : h >= 10 && h < 345 && s < 0.45 ? 'marron' : 'rojo'; if (h < 48) return s < 0.62 || l < 0.36 ? (l > 0.58 ? 'beige' : 'marron') : h < 38 ? 'naranja' : 'amarillo';
  if (h < 66) return s < 0.4 ? (l > 0.6 ? 'beige' : 'verde') : 'amarillo'; if (h < 172) return 'verde'; if (h < 255) return l > 0.58 ? 'celeste' : s < 0.12 ? 'gris' : 'azul'; return h < 292 ? 'violeta' : h < 320 && l < 0.45 ? 'violeta' : 'rosa';
}
/** Color que se busca en el ropero: lo que se pone sale de ese color, si viene así de fábrica. */
export const buscado: { color: Familia | '' } = { color: '' };
export const colorInicial = (f: { colores: string[] }): string => (buscado.color && f.colores.find((c) => familia(c) === buscado.color)) || f.colores[0];
