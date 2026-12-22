import { Falla, type Archivos } from './tipos.ts';
/** Lectura de modelos 3D ajenos: GLB, glTF con sus archivos y OBJ. Solo se leen números e imágenes: nada se ejecuta ni se pide por red. */
export interface Parte3D { nombre: string; /** Triángulos. */ cuantos: number; desde: number; material: number }
export interface Material3D { nombre: string; color: [number, number, number]; /** Archivo de imagen, sin abrir. */ imagen: Uint8Array | null; recorte: boolean }
/** Modelo tal como vino: un vértice por combinación de posición y UV. */
export interface Crudo { pos: Float32Array; uv: Float32Array | null; tri: Uint32Array; partes: Parte3D[]; materiales: Material3D[]; avisos: string[] }
export const TOPE_TRIANGULOS = 1_500_000;
const texto = (b: Uint8Array) => new TextDecoder().decode(b), base = (r: string) => decodeURIComponent(r).split(/[\\/]/).pop()!.toLowerCase();
/** Busca un archivo acompañante por su nombre, sin importar la carpeta. */
export const buscar = (f: Archivos, ruta: string): Uint8Array | null => { const n = base(ruta); for (const [k, v] of f) if (base(k) === n) return v; return null; };

type M4 = number[];
const ID: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const por = (a: M4, b: M4): M4 => { const r = new Array<number>(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3]; return r; };
interface Nodo { mesh?: number; skin?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; name?: string }
function matriz(n: Nodo): M4 {
  if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], [i, j, k] = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, i, j, k, 1];
}
interface RefTex { index: number; texCoord?: number; extensions?: { KHR_texture_transform?: { offset?: number[]; scale?: number[]; rotation?: number; texCoord?: number } } }
interface Mat { name?: string; alphaMode?: string; pbrMetallicRoughness?: { baseColorFactor?: number[]; baseColorTexture?: RefTex }; extensions?: { KHR_materials_pbrSpecularGlossiness?: { diffuseFactor?: number[]; diffuseTexture?: RefTex } } }
interface GL {
  scene?: number; scenes?: { nodes?: number[] }[]; nodes?: Nodo[]; meshes?: { name?: string; primitives: { attributes: Record<string, number>; indices?: number; material?: number; mode?: number; extensions?: Record<string, unknown> }[] }[]; skins?: { joints: number[]; inverseBindMatrices?: number }[];
  accessors?: { bufferView?: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean; sparse?: unknown }[]; bufferViews?: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number; extensions?: Record<string, unknown> }[]; buffers?: { uri?: string; byteLength: number }[];
  materials?: Mat[]; textures?: { source?: number; extensions?: { EXT_texture_webp?: { source: number } } }[]; images?: { uri?: string; bufferView?: number }[]; extensionsRequired?: string[];
}
const ANCHO: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NUM: Record<number, [number, (d: DataView, o: number) => number, number]> = { 5120: [1, (d, o) => d.getInt8(o), 127], 5121: [1, (d, o) => d.getUint8(o), 255], 5122: [2, (d, o) => d.getInt16(o, true), 32767], 5123: [2, (d, o) => d.getUint16(o, true), 65535], 5125: [4, (d, o) => d.getUint32(o, true), 4294967295], 5126: [4, (d, o) => d.getFloat32(o, true), 1] };

export function leerGLB(b: Uint8Array, f: Archivos = new Map()): Crudo {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength); if (b.byteLength < 20 || d.getUint32(0, true) !== 0x46546c67 || d.getUint32(4, true) !== 2) throw new Falla('roto');
  let g: GL | null = null, bin: Uint8Array | null = null; for (let o = 12; o + 8 <= b.byteLength; ) { const l = d.getUint32(o, true), t = d.getUint32(o + 4, true); if (o + 8 + l > b.byteLength) throw new Falla('roto'); const x = b.subarray(o + 8, o + 8 + l); if (t === 0x4e4f534a) g = json(texto(x)); else if (t === 0x004e4942) bin = x; o += 8 + l; }
  if (!g) throw new Falla('roto'); return leerGL(g, bin, f);
}
const json = (s: string): GL => { try { return JSON.parse(s) as GL; } catch { throw new Falla('roto'); } };
export const leerGLTF = (b: Uint8Array, f: Archivos): Crudo => leerGL(json(texto(b)), null, f);

function leerGL(g: GL, bin: Uint8Array | null, f: Archivos): Crudo {
  const mal = (g.extensionsRequired ?? []).find((e) => /draco|meshopt/i.test(e)); if (mal) throw new Falla('comprimido', mal);
  const datos = (u: string): Uint8Array => { if (u.startsWith('data:')) { const s = atob(u.slice(u.indexOf(',') + 1)), r = new Uint8Array(s.length); for (let i = 0; i < r.length; i++) r[i] = s.charCodeAt(i); return r; } if (/^[a-z]+:/i.test(u)) throw new Falla('falta', u.slice(0, 60)); const r = buscar(f, u); if (!r) throw new Falla('falta', base(u)); return r; };
  const bufs = (g.buffers ?? []).map((q, i) => (q.uri ? datos(q.uri) : i === 0 && bin ? bin : null)), avisos: string[] = [];
  const vista = (i: number): Uint8Array => { const v = g.bufferViews?.[i], q = v && bufs[v.buffer]; if (!v || !q) throw new Falla('roto'); const o = v.byteOffset ?? 0; if (o + v.byteLength > q.byteLength) throw new Falla('roto'); return q.subarray(o, o + v.byteLength); };
  const lista = (i: number): Float64Array => {
    const a = g.accessors?.[i]; if (!a || !NUM[a.componentType] || !ANCHO[a.type] || a.count > 1e7) throw new Falla('roto'); if (a.sparse) throw new Falla('comprimido', 'sparse'); const n = ANCHO[a.type], r = new Float64Array(a.count * n); if (a.bufferView === undefined) return r;
    const v = vista(a.bufferView), [t, leer, max] = NUM[a.componentType], paso = g.bufferViews![a.bufferView].byteStride ?? t * n, o = a.byteOffset ?? 0, d = new DataView(v.buffer, v.byteOffset, v.byteLength); if (a.count && o + (a.count - 1) * paso + t * n > v.byteLength) throw new Falla('roto');
    for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) { const x = leer(d, o + k * paso + j * t); r[k * n + j] = a.normalized ? Math.max(-1, x / max) : x; } return r;
  };
  // Lugar final de cada nodo
  const N = g.nodes ?? [], mundo = new Map<number, M4>(), ir = (i: number, m: M4, hondo: number) => { const n = N[i]; if (!n || mundo.has(i) || hondo > 200) return; const w = por(m, matriz(n)); mundo.set(i, w); for (const h of n.children ?? []) ir(h, w, hondo + 1); };
  const raices = g.scenes?.[g.scene ?? 0]?.nodes ?? N.map((_, i) => i).filter((i) => !N.some((n) => n.children?.includes(i))); for (const i of raices) ir(i, ID, 0);
  const pos: number[] = [], uv: number[] = [], tri: number[] = [], partes: Parte3D[] = []; let hayUV = false;
  const M: Mat[] = g.materials ?? [], ref = (m?: Mat) => m?.pbrMetallicRoughness?.baseColorTexture ?? m?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture;
  for (const [i, w] of mundo) {
    const n = N[i], me = n.mesh === undefined ? undefined : g.meshes?.[n.mesh]; if (!me) continue;
    const sk = n.skin === undefined ? undefined : g.skins?.[n.skin], inv = sk?.inverseBindMatrices === undefined ? null : lista(sk.inverseBindMatrices), huesos = sk?.joints.map((j, k) => por(mundo.get(j) ?? ID, inv ? [...inv.subarray(k * 16, k * 16 + 16)] : ID));
    for (const p of me.primitives) {
      if ((p.mode ?? 4) !== 4 || p.attributes.POSITION === undefined) continue; if (p.extensions && Object.keys(p.extensions).some((e) => /draco/i.test(e)) && g.accessors?.[p.attributes.POSITION]?.bufferView === undefined) throw new Falla('comprimido', 'Draco');
      const P = lista(p.attributes.POSITION), c = P.length / 3, t = ref(M[p.material ?? -1]), tr = t?.extensions?.KHR_texture_transform, U = p.attributes[`TEXCOORD_${tr?.texCoord ?? t?.texCoord ?? 0}`], T = U === undefined ? null : lista(U), I = p.indices === undefined ? null : lista(p.indices), o = pos.length / 3;
      const J = huesos && p.attributes.JOINTS_0 !== undefined ? lista(p.attributes.JOINTS_0) : null, W = J && p.attributes.WEIGHTS_0 !== undefined ? lista(p.attributes.WEIGHTS_0) : null;
      for (let v = 0; v < c; v++) {
        const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], s = [0, 0, 0], poner = (m: M4, e: number) => { for (let k = 0; k < 3; k++) s[k] += e * (m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]); };
        let e = 0; if (J && W) for (let k = 0; k < 4; k++) { const a = W[v * 4 + k], h = huesos![J[v * 4 + k]]; if (a > 0 && h) { poner(h, a); e += a; } } if (e > 0) for (let k = 0; k < 3; k++) s[k] /= e; else poner(w, 1);
        pos.push(s[0], s[1], s[2]); if (T) { hayUV = true; let a = T[v * 2], b = T[v * 2 + 1]; if (tr) { const [sx, sy] = tr.scale ?? [1, 1], [ox, oy] = tr.offset ?? [0, 0], r = tr.rotation ?? 0; a *= sx; b *= sy; [a, b] = [Math.cos(r) * a + Math.sin(r) * b + ox, -Math.sin(r) * a + Math.cos(r) * b + oy]; } uv.push(a, b); } else uv.push(0, 0);
      }
      const desde = tri.length / 3, total = I ? I.length : c, espejo = det(w) < 0; if (I) for (const v of I) if (v >= c) throw new Falla('roto');
      for (let k = 0; k + 2 < total; k += 3) { const q = I ? [I[k], I[k + 1], I[k + 2]] : [k, k + 1, k + 2]; if (espejo) q.reverse(); tri.push(o + q[0], o + q[1], o + q[2]); }
      partes.push({ nombre: [n.name || me.name, M[p.material ?? -1]?.name].filter(Boolean).join(' · ') || `${partes.length + 1}`, cuantos: tri.length / 3 - desde, desde, material: p.material ?? M.length }); if (tri.length / 3 > TOPE_TRIANGULOS) throw new Falla('pesado');
    }
  }
  const materiales: Material3D[] = M.map((m) => {
    const t = ref(m), q = t && g.textures?.[t.index], s = q?.extensions?.EXT_texture_webp?.source ?? q?.source, im = s === undefined ? undefined : g.images?.[s]; let imagen: Uint8Array | null = null;
    if (t && !im) avisos.push('texturaRara'); if (im) try { imagen = im.uri ? datos(im.uri) : vista(im.bufferView!); } catch { avisos.push('sinTextura'); }
    const c = m.pbrMetallicRoughness?.baseColorFactor ?? m.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseFactor ?? [1, 1, 1, 1]; return { nombre: m.name ?? '', color: [srgb(c[0]), srgb(c[1]), srgb(c[2])], imagen, recorte: m.alphaMode === 'MASK' || m.alphaMode === 'BLEND' };
  });
  materiales.push({ nombre: '', color: [0.8, 0.8, 0.8], imagen: null, recorte: false }); return cerrar(pos, hayUV ? uv : null, tri, partes, materiales, avisos);
}
const srgb = (x: number) => Math.max(0, Math.min(1, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
const det = (m: M4) => m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
function cerrar(pos: number[], uv: number[] | null, tri: number[], partes: Parte3D[], materiales: Material3D[], avisos: string[]): Crudo {
  if (!tri.length) throw new Falla('vacio'); for (const x of pos) if (!Number.isFinite(x)) throw new Falla('roto'); if (uv) for (let i = 0; i < uv.length; i++) if (!Number.isFinite(uv[i])) uv[i] = 0;
  return { pos: Float32Array.from(pos), uv: uv && Float32Array.from(uv), tri: Uint32Array.from(tri), partes, materiales, avisos: [...new Set(avisos)] };
}

export function leerOBJ(b: Uint8Array, f: Archivos = new Map()): Crudo {
  const V: number[] = [], T: number[] = [], pos: number[] = [], uv: number[] = [], tri: number[] = [], partes: Parte3D[] = [], materiales: Material3D[] = [], id = new Map<string, number>(), mats = new Map<string, number>(), avisos: string[] = []; let hayUV = false, grupo = '', actual = '';
  const abrir = (n: string): number => { let k = mats.get(n); if (k === undefined) { k = materiales.length; mats.set(n, k); materiales.push({ nombre: n, color: [0.8, 0.8, 0.8], imagen: null, recorte: false }); } return k; };
  const parte = () => { const u = partes.at(-1); if (u && u.cuantos === 0) partes.pop(); partes.push({ nombre: [grupo, actual].filter(Boolean).join(' · ') || `${partes.length + 1}`, cuantos: 0, desde: tri.length / 3, material: abrir(actual) }); };
  for (const l of texto(b).split(/\r?\n/)) {
    const p = l.trim().split(/\s+/), n = p.slice(1).join(' ');
    if (p[0] === 'v') V.push(+p[1], +p[2], +p[3]); else if (p[0] === 'vt') T.push(+p[1], +(p[2] ?? 0));
    else if (p[0] === 'mtllib') { const m = buscar(f, n); if (!m) { avisos.push('sinMtl'); continue; } let k = -1; for (const r of texto(m).split(/\r?\n/)) { const q = r.trim().split(/\s+/); if (q[0] === 'newmtl') k = abrir(q.slice(1).join(' ')); else if (k >= 0 && q[0] === 'Kd') materiales[k].color = [+q[1], +q[2], +q[3]].map((x) => Math.max(0, Math.min(1, x || 0))) as [number, number, number]; else if (k >= 0 && q[0] === 'map_Kd') { materiales[k].imagen = buscar(f, q.slice(1).join(' ')) ?? buscar(f, q.at(-1)!); if (!materiales[k].imagen) avisos.push('sinTextura'); else materiales[k].color = [1, 1, 1]; } } }
    else if (p[0] === 'o' || p[0] === 'g') { grupo = n; parte(); } else if (p[0] === 'usemtl') { actual = n; parte(); }
    else if (p[0] === 'f') {
      if (!partes.length) parte(); const c = p.slice(1).map((s) => { let k = id.get(s); if (k !== undefined) return k; const [a, t] = s.split('/').map(Number), i = a < 0 ? V.length / 3 + a : a - 1, j = !t ? -1 : t < 0 ? T.length / 2 + t : t - 1; if (!(i >= 0 && i * 3 + 2 < V.length)) throw new Falla('roto'); k = pos.length / 3; id.set(s, k); pos.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); if (j >= 0 && j * 2 + 1 < T.length) { hayUV = true; uv.push(T[j * 2], 1 - T[j * 2 + 1]); } else uv.push(0, 0); return k; });
      for (let k = 2; k < c.length; k++) { tri.push(c[0], c[k - 1], c[k]); partes.at(-1)!.cuantos++; } if (tri.length / 3 > TOPE_TRIANGULOS) throw new Falla('pesado');
    }
  }
  return cerrar(pos, hayUV ? uv : null, tri, partes.filter((p) => p.cuantos), materiales, avisos);
}

/** Elige cómo leer un conjunto de archivos ya descomprimidos. */
export function leerModelo(f: Archivos): Crudo {
  const e = (x: string) => [...f.keys()].find((k) => k.toLowerCase().endsWith(x)), glb = e('.glb'), gltf = e('.gltf'), obj = e('.obj');
  if (glb) return leerGLB(f.get(glb)!, f); if (gltf) return leerGLTF(f.get(gltf)!, f); if (obj) return leerOBJ(f.get(obj)!, f);
  const otro = [...f.keys()].find((k) => /\.(fbx|blend|stl|dae|3ds|max|usdz|c4d|ma|mb)$/i.test(k)); throw new Falla(otro ? 'otroFormato' : 'sinModelo', otro?.split('.').pop()?.toUpperCase());
}
