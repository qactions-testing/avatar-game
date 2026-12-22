import * as THREE from 'three';
import { ACABADOS, type Logo, type Prenda, type Puesta } from '../prendas/prenda.ts';
import { LOGOS } from '../marcas/marcas.ts';
import { texturaLogo, util } from './logos.ts';
import { arreglo, conTela, ESTAMPAS, PRENDAS, seVe, TELAS, TRAMAS, transparencia, type FichaPrenda } from '../prendas/vestir.ts';
import { texturaEstampa } from './estampas.ts';

const tres = <T,>(f: () => T): T[] => [f(), f(), f()];
export const unirTelas = () => ({ logo0: { value: null }, logo1: { value: null }, logo2: { value: null }, logo3: { value: null }, lgMat: { value: cuatro(() => new THREE.Vector4(1, 0, 1, 1)) }, lgDato: { value: cuatro(() => new THREE.Vector4()) }, lgTinta: { value: cuatro(() => new THREE.Color()) }, lgFondo: { value: cuatro(() => new THREE.Color()) }, pColor: { value: tres(() => new THREE.Color()) }, pTinta: { value: Array.from({ length: 9 }, () => new THREE.Color()) }, pTrama: { value: tres(() => new THREE.Vector4()) }, pBrillo: { value: tres(() => new THREE.Vector4()) }, pMat: { value: tres(() => new THREE.Vector4(1, 0, 1, 0)) }, pLugar: { value: tres(() => new THREE.Vector4()) },
  est0: { value: null }, est1: { value: null }, est2: { value: null }, roto: { value: 0 }, acabado: { value: new THREE.Vector4() }, corteP: { value: new THREE.Vector4() }, alturas: { value: new THREE.Vector2(0, 1) } });
const cuatro = <T,>(f: () => T): T[] => [f(), f(), f(), f()];
/** Alto de la prenda en el cuerpo base, para los fundidos. */
export function alturas(p: Prenda, u: THREE.ShaderMaterial['uniforms']): void { let a = 9, b = -9; for (let i = 1; i < p.neutra.length; i += 3) { a = Math.min(a, p.neutra[i]); b = Math.max(b, p.neutra[i]); } (u.alturas.value as THREE.Vector2).set(a, b); }
/** Pasa al material lo elegido para cada parte. Devuelve si se ve algo a través. */
export function ponerTelas(m: THREE.ShaderMaterial, previa: THREE.Object3D, q: Puesta, p: Prenda, orden: number): boolean {
  const u = m.uniforms, a = arreglo(q), f = PRENDAS.get(q.id) as FichaPrenda, ct = conTela(f), cuerpo = { color: q.color, tela: a.tela, estampa: a.estampa }, partes = [cuerpo, a.mangas ?? cuerpo, a.detalle ?? { ...cuerpo, color: f.color2 }];
  partes.forEach((x, i) => {
    const t = TELAS.get(x.tela)!, e = x.estampa, fe = e && ESTAMPAS.get(e.id)!; (u.pColor.value as THREE.Color[])[i].set(x.color);
    (u.pTrama.value as THREE.Vector4[])[i].set(ct ? TRAMAS.indexOf(t.trama) : 0, 1 / t.paso, ct ? t.contraste : 0, a.transparencia ?? t.transparencia);
    (u.pBrillo.value as THREE.Vector4[])[i].set(a.brillo ?? (ct ? t.satinado : f.satinado), ct ? t.dureza : 0, ct ? t.terciopelo : 0, ct ? t.metal : 0);
    if (!e || !fe) { (u.pLugar.value as THREE.Vector4[])[i].set(0, 0, 0, 0); return; }
    const g = (e.giro * Math.PI) / 180, k = fe.tipo === 'degrade' ? 1 / e.escala : 1 / (fe.tam * e.escala); (u.pMat.value as THREE.Vector4[])[i].set(Math.cos(g), Math.sin(g), k, 0); (u.pLugar.value as THREE.Vector4[])[i].set(e.x / 2, e.y / 2, fe.tipo === 'degrade' ? 2 : 1, 0);
    e.tintas.forEach((c, j) => (u.pTinta.value as THREE.Color[])[i * 3 + j].set(c)); u[`est${i}`].value = texturaEstampa(e.id);
  });
  (u.base2.value as THREE.Color).set(f.color2); (u.acabado.value as THREE.Vector4).set(a.desgaste, f.corte ? a.arrugas : 0, 0.5 + a.calce * 0.5, 0); (u.corteP.value as THREE.Vector4).set(f.ribete ?? 0, f.tercero || (f.corte && p.molde.tieneMangas) ? 1 : -1, a.detalle ? 1 : 0, f.corte || f.capa === 'interior' ? 0.3 : 0);
  u.roto.value = f.corte ? a.roturas : 0; u.capa.value = orden; const ve = ct && seVe(a); (u.acabado.value as THREE.Vector4).w = ve ? 1 : 0; if (transparencia(a) > 0.995 && ct) m.colorWrite = false; else m.colorWrite = true;
  if (m.transparent !== ve) { m.transparent = ve; m.blending = ve ? THREE.CustomBlending : THREE.NoBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation; m.depthFunc = THREE.LessEqualDepth; m.needsUpdate = true; }
  ponerLogos(m, previa as THREE.Mesh, a.logos, q.escala); previa.visible = ve; return ve;
}
/** Uniformes de los logos. Los atributos con su lugar los calcula la escena. */
function ponerLogos(m: THREE.ShaderMaterial, previa: THREE.Mesh, l: Logo[], escala: number): void {
  const u = m.uniforms, vivos = l.map((x) => LOGOS.get(x.id)), hay = vivos.some(Boolean);
  if (hay !== 'LOGOS' in m.defines!) { if (hay) m.defines!.LOGOS = ''; else delete m.defines!.LOGOS; m.needsUpdate = true; (previa.material as THREE.Material).needsUpdate = true; }
  for (let i = 0; i < 4; i++) {
    const x = l[i], d = vivos[i], F = (u.lgDato.value as THREE.Vector4[])[i]; if (!x || !d) { F.set(0, 0, 0, 0); u[`logo${i}`].value = null; continue; }
    const g = (x.giro * Math.PI) / 180, w = x.tam * escala * Math.min(1, d.aspecto), h = x.tam * escala * Math.min(1, 1 / d.aspecto); (u.lgMat.value as THREE.Vector4[])[i].set(Math.cos(g), Math.sin(g), util(d) / w, util(d) / h);
    F.set(1 + ACABADOS.indexOf(x.acabado), x.repite ? (d.continuo ? 2 : 1) : 0, x.tinta ? 1 : 0, 760); (u.lgTinta.value as THREE.Color[])[i].set(x.tinta ?? '#ffffff'); (u.lgFondo.value as THREE.Color[])[i].set(x.fondo); u[`logo${i}`].value = texturaLogo(d);
  }
}
/** Primera pasada de lo transparente: solo profundidad, para que la prenda no se dibuje sobre sí misma. */
export function materialPrevio(m: THREE.ShaderMaterial): THREE.ShaderMaterial { const v = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: m.vertexShader, fragmentShader: 'precision highp float; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; void main() { a = b = vec4(0.0); }', defines: m.defines, side: THREE.DoubleSide, uniforms: { capa: m.uniforms.capa, huesos: m.uniforms.huesos, posa: m.uniforms.posa }, transparent: true }); v.colorWrite = false; return v; }
