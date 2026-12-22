/** Datos de un peinado: lo que se guarda, se edita y se valida. La geometría está en pelo.ts. */
export const SECTORES = ['flequilloI', 'flequilloC', 'flequilloD', 'ladoI', 'ladoD', 'coronilla', 'nuca', 'inferior'] as const;
export type Sector = (typeof SECTORES)[number];
export const PATRONES = ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B', '3C', '4A', '4B', '4C'] as const;
export const FORMAS = ['abajo', 'cortina', 'izquierda', 'derecha', 'adelante', 'atras', 'afuera'] as const; export type FormaPelo = (typeof FORMAS)[number];
export const TEJIDOS = ['suelto', 'trenzas', 'twists', 'locs'] as const; export type Tejido = (typeof TEJIDOS)[number];
export const TECNICAS = ['ninguna', 'mechas', 'balayage', 'moneyPiece', 'mitades'] as const; export type Tecnica = (typeof TECNICAS)[number];
export const LADOS = ['no', 'i', 'd', 'ambos'] as const; export type LadoExt = (typeof LADOS)[number];
export interface Tinte { raiz: string; medios: string; puntas: string }
/** `largo`: metros por debajo de la altura de los ojos (en el flequillo, desde el nacimiento). 0 es pelado; hasta 6 mm, rapado. `patron` y `tinte` vacíos usan los generales. */
export interface Mecha { largo: number; volumen: number; forma: FormaPelo; patron: number | null; tinte: Tinte | null }
type P3 = [number, number, number];
/** Corte recto visto desde `ojo`: todo lo que cruza entre `a` y `b` termina ahí. Relativo a la coronilla. `libres`: sectores a los que ya no se aplica. */
export interface Corte { ojo: P3; a: P3; b: P3; libres: Sector[] }
/** Mechón pintado a mano: raíz en la cabeza de referencia y radio. */
export interface Mechon { raiz: P3; radio: number; color: string }
export interface Peinado {
  fibra: { patron: number; grosor: number; densidad: number; frizz: number; brillo: number }; tejido: Tejido;
  raya: number; remolino: { x: number; z: number; giro: number }; nacimiento: { alto: number; pico: number; entradas: number };
  /** 0: corte recto, todo termina a la misma altura. 1: capas. */ capas: number; degrade: number; puntas: { curva: number; desfilado: number };
  tinte: Tinte; tecnica: { tipo: Tecnica; color: string; cantidad: number };
  sectores: Record<Sector, Mecha>; extensiones: { lado: LadoExt; largo: number; cantidad: number; patron: number | null; tinte: Tinte | null };
  cortes: Corte[]; mechones: Mechon[];
}
export const LARGO_MAX = 1.7, FLEQUILLO_MAX = 0.7, CORTES_MAX = 24, MECHONES_MAX = 60;
const T = (c: string): Tinte => ({ raiz: c, medios: c, puntas: c });
const m = (largo: number, volumen: number, forma: FormaPelo): Mecha => ({ largo, volumen, forma, patron: null, tinte: null });
export const PEINADO: Peinado = {
  fibra: { patron: 3, grosor: 0.5, densidad: 0.5, frizz: 0.1, brillo: 0.5 }, tejido: 'suelto', raya: 0.35, remolino: { x: 0, z: 0, giro: 0.4 }, nacimiento: { alto: 0, pico: 0, entradas: 0 }, capas: 0.35, degrade: 0, puntas: { curva: 0, desfilado: 0.5 },
  tinte: T('#3a2a30'), tecnica: { tipo: 'ninguna', color: '#c79a55', cantidad: 0.4 },
  sectores: { flequilloI: m(0.24, 0.35, 'cortina'), flequilloC: m(0.24, 0.35, 'cortina'), flequilloD: m(0.24, 0.35, 'cortina'), ladoI: m(0.34, 0.3, 'abajo'), ladoD: m(0.34, 0.3, 'abajo'), coronilla: m(0.34, 0.4, 'abajo'), nuca: m(0.34, 0.3, 'abajo'), inferior: m(0.34, 0.2, 'abajo') },
  extensiones: { lado: 'no', largo: 0.6, cantidad: 0.5, patron: null, tinte: null }, cortes: [], mechones: [],
};

// ---------- Validación ----------
type O = Record<string, unknown>; const obj = (x: unknown): O => (x && typeof x === 'object' ? (x as O) : {}), COLOR = /^#[0-9a-f]{6}$/i;
const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const uno = <L extends readonly string[]>(l: L, v: unknown, d: L[number]): L[number] => (l.includes(v as string) ? (v as L[number]) : d), color = (v: unknown, d: string) => (COLOR.test(String(v)) ? String(v) : d);
const patron = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(11, Math.round(v))) : null);
const tinte = (x: unknown, d: Tinte): Tinte => { const o = obj(x); return { raiz: color(o.raiz, d.raiz), medios: color(o.medios, d.medios), puntas: color(o.puntas, d.puntas) }; };
const p3 = (x: unknown): P3 | null => (Array.isArray(x) && x.length === 3 && x.every((v) => Number.isFinite(v)) ? (x.map((v) => Math.max(-20, Math.min(20, v as number))) as P3) : null);
const esFlequillo = (s: Sector) => s.startsWith('flequillo');
export const maximo = (s: Sector) => (esFlequillo(s) ? FLEQUILLO_MAX : LARGO_MAX);
/** Hasta la Fase 6 había tres sectores con largo de mechón, volumen, onda y color. */
function deTres(x: O): Peinado {
  const v = (s: string) => { const o = obj(x[s]); return { largo: num(o.largo, 0.01, 1.1, 0.4), volumen: num(o.volumen, 0, 1, 0.3), onda: num(o.onda, 0, 1, 0.3), color: color(o.color, PEINADO.tinte.medios) }; }, f = v('flequillo'), i = v('izquierda'), d = v('derecha');
  const lado = (q: ReturnType<typeof v>, l = q.largo - 0.1) => ({ ...m(Math.max(0.01, l), q.volumen, 'abajo' as const), patron: Math.round(q.onda * 5), tinte: T(q.color) }), fl = (): Mecha => ({ ...m(Math.min(FLEQUILLO_MAX, f.largo), f.volumen, 'cortina'), patron: Math.round(f.onda * 5), tinte: T(f.color) }), corto = i.largo < d.largo ? i : d;
  return { ...PEINADO, tinte: T(i.color), sectores: { flequilloI: fl(), flequilloC: fl(), flequilloD: fl(), ladoI: lado(i), ladoD: lado(d), coronilla: lado(corto), nuca: lado(corto), inferior: lado(corto) } };
}
export function validarPeinado(x: unknown): Peinado | null {
  const o = obj(x); if (o.flequillo && o.izquierda) return deTres(o); if (!o.sectores || !o.fibra) return null; const D = PEINADO, f = obj(o.fibra), r = obj(o.remolino), n = obj(o.nacimiento), u = obj(o.puntas), t = obj(o.tecnica), e = obj(o.extensiones), S = obj(o.sectores), general = tinte(o.tinte, D.tinte);
  return {
    fibra: { patron: patron(f.patron) ?? D.fibra.patron, grosor: num(f.grosor, 0, 1, 0.5), densidad: num(f.densidad, 0, 1, 0.5), frizz: num(f.frizz, 0, 1, 0.1), brillo: num(f.brillo, 0, 1, 0.5) }, tejido: uno(TEJIDOS, o.tejido, 'suelto'),
    raya: num(o.raya, -1, 1, 0), remolino: { x: num(r.x, -1, 1, 0), z: num(r.z, -1, 1, 0), giro: num(r.giro, -1, 1, 0) }, nacimiento: { alto: num(n.alto, -1, 1, 0), pico: num(n.pico, 0, 1, 0), entradas: num(n.entradas, 0, 1, 0) },
    capas: num(o.capas, 0, 1, 0.35), degrade: num(o.degrade, 0, 1, 0), puntas: { curva: num(u.curva, -1, 1, 0), desfilado: num(u.desfilado, 0, 1, 0.5) }, tinte: general, tecnica: { tipo: uno(TECNICAS, t.tipo, 'ninguna'), color: color(t.color, D.tecnica.color), cantidad: num(t.cantidad, 0, 1, 0.4) },
    sectores: Object.fromEntries(SECTORES.map((s) => { const q = obj(S[s]), d = D.sectores[s]; return [s, { largo: num(q.largo, 0, maximo(s), d.largo), volumen: num(q.volumen, 0, 1, d.volumen), forma: uno(FORMAS, q.forma, d.forma), patron: patron(q.patron), tinte: q.tinte ? tinte(q.tinte, general) : null }]; })) as Record<Sector, Mecha>,
    extensiones: { lado: uno(LADOS, e.lado, 'no'), largo: num(e.largo, 0.1, LARGO_MAX, 0.6), cantidad: num(e.cantidad, 0, 1, 0.5), patron: patron(e.patron), tinte: e.tinte ? tinte(e.tinte, general) : null },
    cortes: (Array.isArray(o.cortes) ? o.cortes : []).slice(-CORTES_MAX).flatMap((c) => { const q = obj(c), ojo = p3(q.ojo), a = p3(q.a), b = p3(q.b); return ojo && a && b ? [{ ojo, a, b, libres: SECTORES.filter((s) => Array.isArray(q.libres) && q.libres.includes(s)) }] : []; }),
    mechones: (Array.isArray(o.mechones) ? o.mechones : []).slice(-MECHONES_MAX).flatMap((c) => { const q = obj(c), raiz = p3(q.raiz); return raiz && COLOR.test(String(q.color)) ? [{ raiz, radio: num(q.radio, 0.004, 0.06, 0.014), color: String(q.color) }] : []; }),
  };
}

// ---------- Edición ----------
/** Verdadero si solo cambió el color o la fibra: alcanza con volver a tejer, sin peinar de nuevo. */
export function mismaForma(a: Peinado, b: Peinado): boolean {
  if (a.fibra.patron !== b.fibra.patron || a.fibra.densidad !== b.fibra.densidad || (['tejido', 'raya', 'remolino', 'nacimiento', 'capas', 'degrade', 'puntas', 'cortes'] as const).some((k) => a[k] !== b[k])) return false;
  const x = a.extensiones, y = b.extensiones; if (x.lado !== y.lado || x.largo !== y.largo || x.cantidad !== y.cantidad || x.patron !== y.patron) return false;
  return SECTORES.every((s) => { const p = a.sectores[s], q = b.sectores[s]; return p === q || (p.largo === q.largo && p.volumen === q.volumen && p.forma === q.forma && p.patron === q.patron); });
}
/** Cambia sectores. Si cambia el largo, los cortes a mano dejan de valer para esos sectores. */
export function editarSectores(p: Peinado, cuales: readonly Sector[], q: Partial<Mecha>): Peinado {
  const sectores = { ...p.sectores }; for (const s of cuales) sectores[s] = { ...sectores[s], ...q, largo: Math.min(maximo(s), q.largo ?? sectores[s].largo) };
  const cortes = q.largo === undefined || !p.cortes.length ? p.cortes : p.cortes.map((c) => ({ ...c, libres: SECTORES.filter((s) => c.libres.includes(s) || cuales.includes(s)) })).filter((c) => c.libres.length < SECTORES.length);
  return { ...p, sectores, cortes };
}
/** Estilo del catálogo sobre lo que hay: el color propio se conserva. */
export function ponerEstilo(p: Peinado, e: unknown): Peinado { const q = validarPeinado(e); return q ? { ...q, tinte: p.tinte, tecnica: p.tecnica } : p; }
