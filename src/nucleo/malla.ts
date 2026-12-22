/** Normales suaves de una malla indexada. `mapa` lleva vértice con UV → vértice de forma. */
export function normales(pos: Float32Array, tri: Uint16Array, sal: Float32Array): void {
  sal.fill(0);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    sal[a] += x; sal[a + 1] += y; sal[a + 2] += z; sal[b] += x; sal[b + 1] += y; sal[b + 2] += z; sal[c] += x; sal[c + 1] += y; sal[c + 2] += z;
  }
  normalizar(sal);
}
export function normalizar(n: Float32Array): void {
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
}
/** Lista de vecinos compacta: los de `i` van de `ini[i]` a `ini[i + 1]`. */
export interface Vecinos { ini: Uint32Array; lista: Uint16Array }
export function vecinos(cantidad: number, aristas: ArrayLike<number>): Vecinos {
  const ini = new Uint32Array(cantidad + 1);
  for (let i = 0; i < aristas.length; i++) ini[aristas[i] + 1]++;
  for (let i = 0; i < cantidad; i++) ini[i + 1] += ini[i];
  const pos = ini.slice(), lista = new Uint16Array(aristas.length);
  for (let i = 0; i < aristas.length; i += 2) { const a = aristas[i], b = aristas[i + 1]; lista[pos[a]++] = b; lista[pos[b]++] = a; }
  return { ini, lista };
}
/** Aristas únicas y vértices de borde (aristas usadas por un solo triángulo). */
export function aristasDe(tri: Uint16Array): { aristas: Uint16Array; borde: Set<number> } {
  const uso = new Map<number, number>();
  for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = tri[t + k], b = tri[t + ((k + 1) % 3)], c = a < b ? a * 65536 + b : b * 65536 + a;
    uso.set(c, (uso.get(c) ?? 0) + 1);
  }
  const aristas = new Uint16Array(uso.size * 2), borde = new Set<number>(); let i = 0;
  for (const [c, n] of uso) { const a = Math.floor(c / 65536), b = c % 65536; aristas[i++] = a; aristas[i++] = b; if (n === 1) { borde.add(a); borde.add(b); } }
  return { aristas, borde };
}
/** Un paso de suavizado de un campo de `n` componentes por vértice. */
export function suavizar(x: Float32Array, n: number, v: Vecinos, tmp: Float32Array, mezcla = 0.5): void {
  const total = x.length / n;
  for (let i = 0; i < total; i++) {
    const a = v.ini[i], b = v.ini[i + 1], g = b - a;
    for (let k = 0; k < n; k++) {
      let s = 0; for (let j = a; j < b; j++) s += x[v.lista[j] * n + k];
      tmp[i * n + k] = g ? x[i * n + k] * (1 - mezcla) + (s / g) * mezcla : x[i * n + k];
    }
  }
  x.set(tmp.subarray(0, x.length));
}
