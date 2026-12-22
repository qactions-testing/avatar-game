import * as THREE from 'three';
import type { Prenda, Puesta } from '../prendas/prenda.ts';
import { arreglo, ESTAMPAS, PRENDAS, seVe, TELAS, TRAMAS, transparencia, type FichaPrenda } from '../prendas/vestir.ts';
import { texturaEstampa } from './estampas.ts';

const tres = <T,>(f: () => T): T[] => [f(), f(), f()];
export const unirTelas = () => ({ pColor: { value: tres(() => new THREE.Color()) }, pTinta: { value: Array.from({ length: 9 }, () => new THREE.Color()) }, pTrama: { value: tres(() => new THREE.Vector4()) }, pBrillo: { value: tres(() => new THREE.Vector4()) }, pMat: { value: tres(() => new THREE.Vector4(1, 0, 1, 0)) }, pLugar: { value: tres(() => new THREE.Vector4()) },
  est0: { value: null }, est1: { value: null }, est2: { value: null }, acabado: { value: new THREE.Vector4() }, corteP: { value: new THREE.Vector4() }, alturas: { value: new THREE.Vector2(0, 1) } });
/** Alto de la prenda en el cuerpo base, para los fundidos. */
export function alturas(p: Prenda, u: THREE.ShaderMaterial['uniforms']): void { let a = 9, b = -9; for (let i = 1; i < p.neutra.length; i += 3) { a = Math.min(a, p.neutra[i]); b = Math.max(b, p.neutra[i]); } (u.alturas.value as THREE.Vector2).set(a, b); }
/** Pasa al material lo elegido para cada parte. Devuelve si se ve algo a través. */
export function ponerTelas(m: THREE.ShaderMaterial, previa: THREE.Object3D, q: Puesta, p: Prenda, orden: number): boolean {
  const u = m.uniforms, a = arreglo(q), f = PRENDAS.get(q.id) as FichaPrenda, cuerpo = { color: q.color, tela: a.tela, estampa: a.estampa }, partes = [cuerpo, a.mangas ?? cuerpo, a.detalle ?? { ...cuerpo, color: f.color2 }];
  partes.forEach((x, i) => {
    const t = TELAS.get(x.tela)!, e = x.estampa, fe = e && ESTAMPAS.get(e.id)!; (u.pColor.value as THREE.Color[])[i].set(x.color);
    (u.pTrama.value as THREE.Vector4[])[i].set(f.corte ? TRAMAS.indexOf(t.trama) : 0, 1 / t.paso, f.corte ? t.contraste : 0, a.transparencia ?? t.transparencia);
    (u.pBrillo.value as THREE.Vector4[])[i].set(a.brillo ?? (f.corte ? t.satinado : f.satinado), f.corte ? t.dureza : 0, f.corte ? t.terciopelo : 0, f.corte ? t.metal : 0);
    if (!e || !fe) { (u.pLugar.value as THREE.Vector4[])[i].set(0, 0, 0, 0); return; }
    const g = (e.giro * Math.PI) / 180, k = fe.tipo === 'degrade' ? 1 / e.escala : 1 / (fe.tam * e.escala); (u.pMat.value as THREE.Vector4[])[i].set(Math.cos(g), Math.sin(g), k, 0); (u.pLugar.value as THREE.Vector4[])[i].set(e.x / 2, e.y / 2, fe.tipo === 'degrade' ? 2 : 1, 0);
    e.tintas.forEach((c, j) => (u.pTinta.value as THREE.Color[])[i * 3 + j].set(c)); u[`est${i}`].value = texturaEstampa(e.id);
  });
  (u.base2.value as THREE.Color).set(f.color2); (u.acabado.value as THREE.Vector4).set(a.desgaste, f.corte ? a.arrugas : 0, 0.5 + a.calce * 0.5, 0); (u.corteP.value as THREE.Vector4).set(f.ribete ?? 0, f.corte && p.molde.tieneMangas ? 1 : -1, a.detalle ? 1 : 0, f.corte ? 0.3 : 0);
  u.capa.value = orden; const ve = !!f.corte && seVe(a); (u.acabado.value as THREE.Vector4).w = ve ? 1 : 0; if (transparencia(a) > 0.995 && !!f.corte) m.colorWrite = false; else m.colorWrite = true;
  if (m.transparent !== ve) { m.transparent = ve; m.blending = ve ? THREE.CustomBlending : THREE.NoBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation; m.depthFunc = THREE.LessEqualDepth; m.needsUpdate = true; }
  previa.visible = ve; return ve;
}
/** Primera pasada de lo transparente: solo profundidad, para que la prenda no se dibuje sobre sí misma. */
export function materialPrevio(m: THREE.ShaderMaterial): THREE.ShaderMaterial { const v = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: m.vertexShader, fragmentShader: 'precision highp float; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; void main() { a = b = vec4(0.0); }', defines: m.defines, side: THREE.DoubleSide, uniforms: { capa: m.uniforms.capa }, transparent: true }); v.colorWrite = false; return v; }
