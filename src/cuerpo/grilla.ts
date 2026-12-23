let VEZ = 0;
/** Búsqueda del vértice más cercano con una grilla uniforme. Se rehace cada vez que cambia el cuerpo. */
export class Grilla {
  private min = [0, 0, 0]; private dim = [1, 1, 1];
  private ini = new Uint32Array(1); private lista = new Uint16Array(0);
  private pos: Float32Array = new Float32Array(0);
  constructor(private celda = 0.02) {}
  /** Cambia cada vez que se rehace: lo buscado antes ya no vale. */ vez = 0;
  armar(pos: Float32Array, cantidad: number): void {
    this.pos = pos; this.vez = ++VEZ; const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < cantidad * 3; i++) { const k = i % 3; if (pos[i] < min[k]) min[k] = pos[i]; if (pos[i] > max[k]) max[k] = pos[i]; }
    this.min = min; this.dim = min.map((m, k) => Math.floor((max[k] - m) / this.celda) + 1);
    const n = this.dim[0] * this.dim[1] * this.dim[2]; const ini = new Uint32Array(n + 1), cel = new Uint32Array(cantidad);
    for (let i = 0; i < cantidad; i++) { const c = this.indice(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); cel[i] = c; ini[c + 1]++; }
    for (let i = 0; i < n; i++) ini[i + 1] += ini[i];
    const p = ini.slice(); if (this.lista.length !== cantidad) this.lista = new Uint16Array(cantidad);
    for (let i = 0; i < cantidad; i++) this.lista[p[cel[i]]++] = i;
    this.ini = ini;
  }
  private indice(x: number, y: number, z: number): number {
    const c = this.celda, m = this.min, d = this.dim;
    return Math.floor((x - m[0]) / c) + d[0] * (Math.floor((y - m[1]) / c) + d[1] * Math.floor((z - m[2]) / c));
  }
  /** Índice del vértice más cercano dentro de `radio`, o -1. `pista`: un candidato probable; acota la búsqueda sin cambiar el resultado. */
  cercano(x: number, y: number, z: number, radio: number, pista = -1): number {
    const c = this.celda, m = this.min, d = this.dim, p = this.pos, ini = this.ini, lista = this.lista;
    const cx = Math.floor((x - m[0]) / c), cy = Math.floor((y - m[1]) / c), cz = Math.floor((z - m[2]) / c);
    let mejor = -1, md = radio * radio;
    if (pista >= 0) { const v = pista * 3, a = p[v] - x, b = p[v + 1] - y, e = p[v + 2] - z, q = a * a + b * b + e * e; if (q < md) { md = q; mejor = pista; } }
    // Distancia del punto a la pared más cercana de su propia celda
    const fx = (x - m[0]) / c - cx, fy = (y - m[1]) / c - cy, fz = (z - m[2]) / c - cz, pared = Math.min(fx, 1 - fx, fy, 1 - fy, fz, 1 - fz); const anillos = Math.ceil(radio / c);
    for (let r = 0; r <= anillos; r++) {
      // Un anillo más lejano ya no puede mejorar el resultado
      if (r > 0 && ((r - 1 + pared) * c) ** 2 > md) break;
      const k1 = Math.min(d[2] - 1, cz + r), j1 = Math.min(d[1] - 1, cy + r);
      // Se saltean las hileras y celdas que quedan más lejos que lo ya encontrado (el margen cubre el redondeo)
      for (let k = Math.max(0, cz - r); k <= k1; k++) { const sz = k > cz ? (k - cz - fz) * c : k < cz ? (cz - k - 1 + fz) * c : 0, dz = sz * sz; if (dz > md + 1e-9) continue; for (let j = Math.max(0, cy - r); j <= j1; j++) {
        const sy = j > cy ? (j - cy - fy) * c : j < cy ? (cy - j - 1 + fy) * c : 0, dy = dz + sy * sy; if (dy > md + 1e-9) continue;
        const cara = Math.abs(k - cz) === r || Math.abs(j - cy) === r, paso = cara || r === 0 ? 1 : 2 * r;
        if (paso === 1) {
          // Una hilera entera son celdas seguidas: se recorre de un tirón, sin las puntas que ya quedaron lejos
          let i0 = Math.max(0, cx - r), i1 = Math.min(d[0] - 1, cx + r); while (i0 <= i1 && i0 < cx && dy + ((cx - i0 - 1 + fx) * c) ** 2 > md + 1e-9) i0++; while (i1 >= i0 && i1 > cx && dy + ((i1 - cx - fx) * c) ** 2 > md + 1e-9) i1--; if (i0 > i1) continue;
          const q = d[0] * (j + d[1] * k); for (let t = ini[q + i0], f = ini[q + i1 + 1]; t < f; t++) { const v = lista[t] * 3, a = p[v] - x, b = p[v + 1] - y, g = p[v + 2] - z, e = a * a + b * b + g * g; if (e < md) { md = e; mejor = lista[t]; } } continue;
        }
        for (let i = cx - r; i <= cx + r; i += paso) {
          if (i < 0 || i >= d[0]) continue; const sx = i > cx ? (i - cx - fx) * c : i < cx ? (cx - i - 1 + fx) * c : 0; if (dy + sx * sx > md + 1e-9) continue;
          const q = i + d[0] * (j + d[1] * k);
          for (let t = ini[q], f = ini[q + 1]; t < f; t++) { const v = lista[t] * 3, a = p[v] - x, b = p[v + 1] - y, g = p[v + 2] - z, e = a * a + b * b + g * g; if (e < md) { md = e; mejor = lista[t]; } }
        }
      } }
    }
    return mejor;
  }
}
