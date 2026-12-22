import datos from '../../contenido/cuerpo.json' with { type: 'json' };

export interface Control { id: string; nombre: string; zona: string; lado?: boolean; anios?: number[]; menos: unknown; mas: unknown }
export interface Directa { id: string; nombre: string; zona: string; x: string; y: string; perfil?: string }
export type Forma = Record<string, number>;
export const ZONAS = datos.zonas, CONTROLES = datos.controles as Control[], DIRECTAS = datos.directas as Directa[], FORMAS_BUSTO = datos.formasBusto as unknown as { nombre: string; valores: Forma }[];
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
/** Aplica una forma completa o de una zona y conserva lo que tiene candado. */
export function reemplazar(f: Forma, nueva: Forma, candados: string[], zona?: string): Forma {
  const n = { ...f }, toca = (id: string) => !candados.includes(id) && (!zona || POR_ID.get(id)?.zona === zona);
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
    const fuerza = c.zona === 'general' ? 1.25 : 0.8; let v = campana() * fuerza;
    if (c.id === 'figura') v = hombre ? 0.6 + r() * 0.4 : r() * 0.2; else if (c.id === 'edad') v = r() < 0.75 ? r() * 1.1 - 0.6 : 0.5 + r() * 0.5;
    else if (c.id === 'postura') v *= 0.6; else if (c.id === 'nuez') v = hombre ? r() : 0; else if (c.id === 'busto' && hombre) v = -1 + r() * 0.25;
    v = Math.round(Math.max(minimo(c), Math.min(1, v)) * 100) / 100; if (v) f[c.id] = v;
  }
  return f;
}
/** Edad que se muestra. La forma nunca baja de la de 25 años de MakeHuman, aunque diga 18. */
export function anios(c: Control, v: number): number { const [a, b, d] = c.anios!; return Math.round(v < 0 ? b + (b - a) * v : b + (d - b) * v); }
export function alValor(c: Control, n: number): number { if (!c.anios) return n / 100; const [a, b, d] = c.anios; return n < b ? (n - b) / (b - a) : (n - b) / (d - b); }
