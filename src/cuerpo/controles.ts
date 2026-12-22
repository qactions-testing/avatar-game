import datos from '../../contenido/cuerpo.json' with { type: 'json' };
import rostro from '../../contenido/cara.json' with { type: 'json' };
import arquetipos from '../../contenido/arquetipos.json' with { type: 'json' };

export interface Control { id: string; nombre: string; zona: string; lado?: boolean; /** Se dibuja sobre la piel: no mueve la malla. */ pinta?: boolean; anios?: number[]; menos: unknown; mas: unknown }
export interface Directa { id: string; nombre: string; zona: string; x: string; y: string; perfil?: string }
export type Forma = Record<string, number>;
export type Parte = 'cuerpo' | 'cara' | 'piel';
export const ZONAS = [...datos.zonas, ...rostro.zonas] as { id: string; nombre: string; parte: Parte }[], CONTROLES = [...datos.controles, ...rostro.controles] as Control[];
/** Zonas que se moldean arrastrando: las del cuerpo entero y, más finas, las de la cara. */
export const DIRECTAS = { cuerpo: datos.directas as Directa[], cara: rostro.directas as Directa[] };
const PARTE = new Map(ZONAS.map((z) => [z.id, z.parte]));
export const parteDe = (c: Control): Parte => PARTE.get(c.zona)!;
export const FORMAS_BUSTO = datos.formasBusto as unknown as { nombre: string; valores: Forma }[];
export const POR_ID = new Map(CONTROLES.map((c) => [c.id, c]));
export const minimo = (c: Control) => (c.menos ? -1 : 0);
/** `busto` vale para los dos lados; `busto.i` y `busto.d` son la izquierda y la derecha del personaje. */
export const base = (clave: string) => clave.replace(/\.[id]$/, '');
export function valor(f: Forma, id: string, lado?: 'i' | 'd'): number { return (lado ? f[`${id}.${lado}`] : undefined) ?? f[id] ?? (lado ? 0 : ((f[`${id}.i`] ?? 0) + (f[`${id}.d`] ?? 0)) / 2); }
/** Cambia un control. Con `lado`, separa izquierda y derecha; sin él, las vuelve a igualar. */
export function cambiar(f: Forma, id: string, v: number, lado?: 'i' | 'd'): Forma {
  const c = POR_ID.get(id); if (!c) return f; const n = { ...f }, x = Math.max(minimo(c), Math.min(1, Math.round(v * 200) / 200));
  if (lado && c.lado) { const otro = lado === 'i' ? 'd' : 'i', o = valor(f, id, otro); delete n[id]; n[`${id}.${lado}`] = x; n[`${id}.${otro}`] = o; }
  else { delete n[`${id}.i`]; delete n[`${id}.d`]; if (x) n[id] = x; else delete n[id]; }
  return n;
}
const quitar = (n: Forma, id: string) => { delete n[id]; delete n[`${id}.i`]; delete n[`${id}.d`]; };
/** Aplica una forma completa, de una parte o de una zona, y conserva lo que tiene candado. */
export function reemplazar(f: Forma, nueva: Forma, candados: string[], donde?: string): Forma {
  const n = { ...f }, toca = (id: string) => { const c = POR_ID.get(id); return !!c && !candados.includes(id) && (!donde || c.zona === donde || parteDe(c) === donde); };
  for (const c of CONTROLES) if (toca(c.id)) quitar(n, c.id);
  for (const [k, v] of Object.entries(nueva)) if (toca(base(k))) n[k] = v;
  return n;
}
/** Generador repetible, para que un mismo número dé siempre el mismo cuerpo. */
export function semilla(s: number): () => number { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Cuerpo al azar creíble: los controles generales varían mucho y los de detalle, menos. */
export function alAzar(r: () => number = Math.random): Forma {
  const f: Forma = {}, campana = () => (r() + r() + r()) / 1.5 - 1; const hombre = r() < 0.4;
  for (const c of CONTROLES) {
    if (parteDe(c) !== 'cuerpo') continue; const fuerza = c.zona === 'general' ? 1.25 : 0.8; let v = campana() * fuerza;
    if (c.id === 'figura') v = hombre ? 0.6 + r() * 0.4 : r() * 0.2; else if (c.id === 'edad') v = r() < 0.75 ? r() * 1.1 - 0.6 : 0.5 + r() * 0.5;
    else if (c.id === 'postura') v *= 0.6; else if (c.id === 'nuez') v = hombre ? r() : 0; else if (c.id === 'busto' && hombre) v = -1 + r() * 0.25;
    v = Math.round(Math.max(minimo(c), Math.min(1, v)) * 100) / 100; if (v) f[c.id] = v;
  }
  return f;
}
/** Edad que se muestra. La forma nunca baja de la de 25 años de MakeHuman, aunque diga 18. */
export function anios(c: Control, v: number): number { const [a, b, d] = c.anios!; return Math.round(v < 0 ? b + (b - a) * v : b + (d - b) * v); }
export function alValor(c: Control, n: number): number { if (!c.anios) return n / 100; const [a, b, d] = c.anios; return n < b ? (n - b) / (b - a) : (n - b) / (d - b); }

// ---------- Cara ----------
const FORMAS_CARA = CONTROLES.filter((c) => c.zona === 'craneo' && c.id.startsWith('cara')).map((c) => c.id);
export interface CaraAzar { forma: Forma; /** Profundidad de piel de 0 (clara) a 1 (oscura). */ hondo: number; subtono: number; hombre: boolean }
/** Cara al azar creíble: mezcla dos familias de rasgos que se dan juntos, una silueta y variación propia. */
export function caraAlAzar(r: () => number = Math.random, hombre = r() < 0.4): CaraAzar {
  const campana = () => (r() + r() + r()) / 1.5 - 1, uno = () => arquetipos[Math.floor(r() * arquetipos.length)], a = uno(), b = uno(), wa = 0.85 + r() * 0.5, wb = r() * 0.6, v: Forma = {};
  const sumar = (o: Record<string, number | undefined>, w: number) => { for (const [k, x] of Object.entries(o)) if (x) v[k] = (v[k] ?? 0) + x * w; };
  sumar(a.valores, wa); sumar(b.valores, wb); if (hombre) sumar({ mandibula: 0.35, arcoCiliar: 0.45, grosorCeja: 0.45, arcoCeja: -0.4, tamanoOjos: -0.25, labioSup: -0.2, anchoMenton: 0.35, largoNariz: 0.15, proyeccionMenton: 0.2, comisuras: -0.15 }, 1);
  if (r() < 0.8) sumar({ [FORMAS_CARA[Math.floor(r() * FORMAS_CARA.length)]]: 0.4 + r() * 0.6 }, 1);
  const f: Forma = {}; for (const c of CONTROLES) {
    const p = parteDe(c); if (p === 'cuerpo') continue; let x = v[c.id] ?? 0;
    if (p === 'cara') { if (FORMAS_CARA.includes(c.id)) { /* solo la elegida */ } else if (c.id === 'desvio') x = r() < 0.12 ? campana() : 0; else if (minimo(c) === 0) x += r() < 0.25 ? r() * 0.8 : 0; else x += campana() * 0.8; }
    x = Math.round(Math.max(minimo(c), Math.min(1, x)) * 100) / 100; if (x) f[c.id] = x;
  }
  const hondo = Math.max(0, Math.min(1, a.hondo[0] + r() * (a.hondo[1] - a.hondo[0]))); detalles(f, r, hombre, hondo); return { forma: f, hondo, subtono: Math.floor(r() * 4), hombre };
}
/** Detalles de piel y vello poco frecuentes: la mayoría de las caras lleva uno o ninguno. */
function detalles(f: Forma, r: () => number, hombre: boolean, hondo: number): void {
  const poner = (id: string, p: number, a: number, b: number) => { if (r() < p) f[id] = Math.round((a + r() * (b - a)) * 100) / 100 || 0; };
  poner('pecas', hondo < 0.5 ? 0.3 : 0.08, 0.25, 0.9); poner('lunares', 0.3, 0.2, 0.7); poner('manchas', 0.04, 0.3, 0.8); poner('acne', 0.08, 0.2, 0.6); poner('arrugas', 0.12, 0.3, 0.8); poner('ojeras', 0.2, 0.2, 0.6); poner('rubor', 0.6, -0.8, 0.6); poner('brilloPiel', 0.5, -0.6, 0.6);
  if (hombre) { const q = r(); if (q < 0.25) poner('barba', 1, 0.5, 1); if (q < 0.4) { poner('bigote', 1, 0.5, 1); poner('perilla', 1, 0.5, 1); } poner('largoVello', 1, -1, 1); poner('patillas', 0.3, 0.4, 1); }
}
/** Rasgos que juntos dan aspecto infantil: suman para un lado o para el otro. */
const INFANTIL: Forma = { tamanoOjos: 0.9, altoFrente: 0.6, craneoAlto: 0.45, craneoAncho: 0.45, craneoProf: 0.2, frenteCurva: 0.35, caraRedonda: 0.5, mejillas: 0.35, caraGrasa: 0.3, aperturaOjos: 0.3, formaOjos: 0.3, cabeza: 0.7, largoNariz: -0.5, proyeccionNariz: -0.3, mandibula: -0.35, largoMenton: -0.5, proyeccionMenton: -0.3, alturaOjos: -0.5, pomulos: -0.2, altura: -0.3 };
const LARGA = ['caraAlargada', 'craneoAlto', 'altoFrente', 'largoMenton', 'cabeza'], CORTA = ['alturaBoca', 'labioSup', 'labioInf', 'largoMenton'];
/** Corrige combinaciones que se pelean o que dejarían de parecer adultas. Lo que marca la barra no cambia. */
export function limitar(f: Forma): Forma {
  const n = { ...f }, escalar = (ids: string[], k: number, si: (v: number, id: string) => boolean) => { for (const id of ids) for (const c of [id, `${id}.i`, `${id}.d`]) if (n[c] && si(n[c], id)) n[c] *= k; };
  let s = 0; for (const id of FORMAS_CARA) s += Math.max(0, n[id] ?? 0); if (s > 1.2) escalar(FORMAS_CARA, 1.2 / s, () => true);
  s = 0; for (const id of LARGA) s += Math.max(0, valor(n, id)); if (s > 2) escalar(LARGA, 2 / s, (v) => v > 0);
  // Boca pegada a la nariz, labios gruesos y mentón corto no entran juntos
  s = Math.max(0, valor(n, 'labioSup')) + Math.max(0, valor(n, 'labioInf')) - valor(n, 'alturaBoca') - valor(n, 'largoMenton'); if (s > 2.4) escalar(CORTA, 2.4 / s, (v, id) => (id.startsWith('labio') ? v > 0 : v < 0));
  // Oreja muy grande y muy en punta: el borde se estira
  s = Math.max(0, valor(n, 'tamanoOrejas')) - Math.min(0, valor(n, 'formaOrejas')); if (s > 1.8) escalar(['tamanoOrejas', 'formaOrejas'], 1.8 / s, () => true);
  s = 0; for (const [id, w] of Object.entries(INFANTIL)) s += Math.max(0, valor(n, id) * w); if (s > 1.45) escalar(Object.keys(INFANTIL), 1.45 / s, (v, id) => v * INFANTIL[id] > 0);
  return n;
}
/** Solo lo que mueve la malla. */
export function geometria(f: Forma): Forma { const n: Forma = {}; for (const [k, v] of Object.entries(f)) if (v && !POR_ID.get(base(k))?.pinta) n[k] = v; return n; }
export function igual(a: Forma, b: Forma): boolean { const x = Object.keys(a); return x.length === Object.keys(b).length && x.every((k) => a[k] === b[k]); }
