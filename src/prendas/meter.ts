import type { Cuerpo } from '../cuerpo/cuerpo.ts';
import { Grilla } from '../cuerpo/grilla.ts';
import { suavizar } from '../nucleo/malla.ts';
import type { Prenda } from './prenda.ts';

/** Una pollera con vuelo no puede quedar más ancha que el tapado que va encima: se junta hasta caber. Devuelve cuántos puntos corrió. */
export function meter(adentro: Prenda, afuera: Prenda, c: Cuerpo, aire = 0.005): number {
  const N = afuera.normal, S = afuera.vista.slice(), g = new Grilla(0.03), V = adentro.vista, n = adentro.cantidad, D = new Float32Array(n * 3), t = new Float32Array(n * 3); let corridos = 0;
  // El forro mira hacia el cuerpo: empujaría al revés
  for (let i = 0; i < afuera.cantidad; i++) { const b = afuera.cerca[i] * 3, j = i * 3; if (b >= 0 && N[j] * c.normal[b] + N[j + 1] * c.normal[b + 1] + N[j + 2] * c.normal[b + 2] < 0) S[j] = 9; } g.armar(S, afuera.cantidad);
  for (let v = 0; v < 5; v++) {
    for (let i = 0; i < n; i++) {
      const j = i * 3, x = V[j] + D[j], y = V[j + 1] + D[j + 1], z = V[j + 2] + D[j + 2], b = g.cercano(x, y, z, 0.16) * 3; if (b < 0) continue;
      const dx = x - S[b], dy = y - S[b + 1], dz = z - S[b + 2], d = dx * N[b] + dy * N[b + 1] + dz * N[b + 2]; if (d <= -aire || Math.hypot(dx - d * N[b], dy - d * N[b + 1], dz - d * N[b + 2]) > 0.035) continue;
      // Bajo la panza la tela de afuera mira al piso, y lo que cuelga más abajo del ruedo ya salió: empujarlo lo metería entre las piernas
      const f = Math.min(1, Math.max(0, (N[b + 1] + 0.75) / 0.35)) * (afuera.anillo[b / 3] < 1 ? Math.min(1, Math.max(0, 1 + (dy + 0.022) / 0.03)) : 1); if (!f) continue;
      for (let k = 0; k < 3; k++) D[j + k] -= N[b + k] * (d + aire) * f; if (!v) corridos++;
    }
    if (!corridos) return 0; if (v < 4) suavizar(D, 3, adentro.vec, t, 0.5);
  }
  for (let i = 0; i < n; i++) { const j = i * 3; if (!D[j] && !D[j + 1] && !D[j + 2]) continue; for (let k = 0; k < 3; k++) V[j + k] += D[j + k]; const b = c.grilla.cercano(V[j], V[j + 1], V[j + 2], 0.05) * 3; if (b < 0) continue; const e = 0.003 - (V[j] - c.pos[b]) * c.normal[b] - (V[j + 1] - c.pos[b + 1]) * c.normal[b + 1] - (V[j + 2] - c.pos[b + 2]) * c.normal[b + 2]; if (e > 0 && e < 0.05) for (let k = 0; k < 3; k++) V[j + k] += c.normal[b + k] * e; }
  return corridos;
}
