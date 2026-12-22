import * as THREE from 'three';
import { valor, type Forma } from '../cuerpo/controles.ts';
import type { Personaje } from '../nucleo/estado.ts';

type Uni = Record<string, THREE.IUniform>;
const C = () => new THREE.Color(), V4 = () => new THREE.Vector4(), LADOS = ['i', 'd'] as const;
/** Multiplica un color por factores, en hexadecimal. */
export function entonar(hex: string, r: number, g: number, b: number, suma = 0): string { const n = parseInt(hex.slice(1), 16), k = (v: number, f: number) => Math.max(0, Math.min(255, Math.round(v * f + suma))).toString(16).padStart(2, '0'); return `#${k(n >> 16, r)}${k((n >> 8) & 255, g)}${k(n & 255, b)}`; }
export const luz = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
/** Labios al natural: salen de la piel. Los claros viran al rosa y los oscuros, al ciruela. */
export function labiosDe(piel: string): string { const l = luz(piel); return entonar(piel, 0.9 - l * 0.02, 0.62 + (1 - l) * 0.12, 0.66 + (1 - l) * 0.18, 4); }
/** Las marcas que se ubican a mano toman el color de la piel mientras no se elija otro. */
export function colorMarca(id: string, piel: string): string { return id === 'lunar' ? entonar(piel, 0.34, 0.24, 0.22) : id === 'mancha' ? entonar(piel, 0.72, 0.55, 0.46) : luz(piel) > 0.45 ? entonar(piel, 0.86, 0.62, 0.62) : entonar(piel, 1.35, 1.12, 1.08, 14); }

export function unirRasgos(): Uni { const dos = (f: () => unknown) => ({ value: [f(), f()] }); return { cejaA: dos(V4), cejaB: dos(V4), colorCeja: { value: C() }, cara: { value: V4() }, irisC: dos(C), irisB: dos(C), irisS: dos(C), esclera: dos(C), irisA: dos(V4), irisD: dos(V4) }; }
export function ponerPiel(u: Uni, p: Personaje): void {
  const f = p.cuerpo; LADOS.forEach((l, i) => { const v = (k: string) => valor(f, k, l); (u.cejaA.value as THREE.Vector4[])[i].set(v('alturaCeja'), v('grosorCeja'), v('arcoCeja'), v('inclinacionCeja')); (u.cejaB.value as THREE.Vector4[])[i].set(v('largoCeja'), v('separacionCeja'), v('densidadCeja'), v('remateCeja')); });
  (u.colorCeja.value as THREE.Color).set(p.tonos.cejas); (u.cara.value as THREE.Vector4).set(valor(f, 'rubor'), valor(f, 'ruborAltura'), valor(f, 'brilloPiel'), 0); (u.labios.value as THREE.Color).set(labiosDe(p.piel));
}
export function ponerOjos(u: Uni, p: Personaje): void {
  LADOS.forEach((l, i) => { const o = p.ojos[l]; (['centro', 'borde', 'sector'] as const).forEach((k, j) => (u[['irisC', 'irisB', 'irisS'][j]].value as THREE.Color[])[i].set(o[k])); (u.esclera.value as THREE.Color[])[i].set(o.esclera); (u.irisA.value as THREE.Vector4[])[i].set(o.pupila, o.iris, o.brillo, o.velo); (u.irisD.value as THREE.Vector4[])[i].set(o.sectorAncho, o.sectorGiro, 0, 0); });
}
const DETALLES: Record<string, string[]> = { pecas: ['pecas', 'pecasAlcance', 'lunares', 'acne'], mancha: ['manchas', 'manchasForma', 'arrugas', 'estrias'], barba: ['barba', 'barbaAltura', 'perilla', 'bigote'], barba2: ['anchoBigote', 'patillas', 'largoPatillas', 'anchoPatillas'], vello: ['largoVello', 'velloPecho', 'velloBrazos', 'velloPiernas'] };
const IDS = Object.values(DETALLES).flat();
export const unirDetalles = (): Uni => ({ piel: { value: C() }, colorVello: { value: C() }, ojeras: { value: new THREE.Vector2() }, ...Object.fromEntries(Object.keys(DETALLES).map((k) => [k, { value: V4() }])) });
export function ponerDetalles(u: Uni, p: Personaje): void { for (const [k, l] of Object.entries(DETALLES)) (u[k].value as THREE.Vector4).set(...(l.map((id) => valor(p.cuerpo, id)) as [number, number, number, number])); (u.piel.value as THREE.Color).set(p.piel); (u.colorVello.value as THREE.Color).set(p.tonos.vello); (u.ojeras.value as THREE.Vector2).set(valor(p.cuerpo, 'ojeras', 'i'), valor(p.cuerpo, 'ojeras', 'd')); }
/** Lo que cambia la textura horneada: si esto no cambió, no se vuelve a dibujar. */
export const claveDetalles = (p: Personaje): string => { const f: Forma = p.cuerpo, l = [...IDS.map((k) => valor(f, k)), valor(f, 'ojeras', 'i'), valor(f, 'ojeras', 'd')]; return hayDetalles(p) || p.tatuajes.length ? `${l.join()}|${p.piel}|${p.tonos.vello}` : ''; };
export const hayDetalles = (p: Personaje): boolean => ['pecas', 'lunares', 'acne', 'manchas', 'arrugas', 'estrias', 'barba', 'perilla', 'bigote', 'patillas', 'velloPecho', 'velloBrazos', 'velloPiernas'].some((k) => valor(p.cuerpo, k) > 0) || valor(p.cuerpo, 'ojeras', 'i') + valor(p.cuerpo, 'ojeras', 'd') > 0;
