"""Exporta el personaje de la prueba de estilo.
blender -b --python-exit-code 1 --python personaje.py -- <recursos_sistema> <paquetes_makehuman> <salida.glb> <vestido>"""
import bpy, sys, glob, math, time
T0 = time.time()
def hito(x): print('HITO', x, round(time.time() - T0, 1), flush=True)
SYS, MH, OUT, VESTIDO = sys.argv[sys.argv.index('--') + 1:]
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

m = T.get_default_macro_info_dict()
# Adulta: 0.5 de MakeHuman = 25 años; más un poco para rasgos definidos
m.update(gender=0.0, age=0.56, muscle=0.55, weight=0.30, height=0.74, proportions=1.0, cupsize=0.5, firmness=0.7,
         race=dict(asian=0.15, caucasian=0.45, african=0.40))
b = H.create_human(macro_detail_dict=m)
cara = {
 # ojos grandes y almendrados, pómulo alto, mandíbula fina, labio lleno
 'eye-scale-incr': .55, 'eye-corner2-up': .55, 'eye-corner1-down': .2, 'eye-height2-decr': .35, 'eye-eyefold-up': .3, 'eye-bag-decr': .8,
 'cheek-bones-incr': .7, 'cheek-inner-decr': .35, 'cheek-volume-decr': .45,
}
for k, v in cara.items():
    for l in 'lr':
        n = f'{l}-{k}'; T.load_target(b, T.target_full_path(n), weight=v, name=n)
for n, v in {'head-oval': .5, 'head-fat-decr': .55, 'head-scale-horiz-decr': .35, 'head-scale-vert-decr': .1, 'chin-width-decr': .5, 'chin-jaw-drop-decr': .2, 'chin-prominent-incr': .15,
             'nose-scale-horiz-decr': .55, 'nose-width2-decr': .5, 'nose-point-width-decr': .5, 'nose-volume-decr': .35, 'nose-point-up': .25, 'nose-hump-decr': .4,
             'mouth-scale-horiz-incr': .2, 'mouth-upperlip-volume-incr': .3, 'mouth-lowerlip-volume-incr': .35, 'mouth-upperlip-height-incr': .1, 'mouth-lowerlip-height-incr': .1,
             'mouth-cupidsbow-incr': .4, 'mouth-angles-up': .75, 'mouth-scale-vert-decr': .35, 'eyebrows-angle-down': .15, 'eyebrows-trans-up': .35, 'neck-scale-horiz-decr': .3}.items():
    T.load_target(b, T.target_full_path(n), weight=v, name=n)

H.set_character_skin(f'{SYS}/skins/young_african_female/young_african_female.mhmat', b, skin_type='MAKESKIN')
hito('rasgos')
rig = H.add_builtin_rig(b, 'default')
def sumar(ruta, nombre, **k):
    f = glob.glob(ruta, recursive=True)
    assert f, ruta
    o = H.add_mhclo_asset(f[0], b, subdiv_levels=0, **k); o.name = nombre; return o
partes = {
 'ojos': sumar(f'{SYS}/eyes/high-poly/high-poly.mhclo', 'ojos', asset_type='Eyes'),
 'cejas': sumar(f'{SYS}/eyebrows/eyebrow001/*.mhclo', 'cejas'),
 'pestanas': sumar(f'{SYS}/eyelashes/eyelashes02/*.mhclo', 'pestanas'),
 'pelo': sumar(f'{MH}/**/elvs_adrienne_hair/*.mhclo', 'pelo'),
 'vestido': sumar(f'{MH}/**/{VESTIDO}/*.mhclo', 'vestido')}

hito('piezas')
# Pose: brazos relajados
bpy.context.view_layer.update()
def girar(hueso, eje, g):
    from mathutils import Matrix
    p = rig.pose.bones[hueso]; M = p.matrix.copy(); c = M.to_translation()
    p.matrix = Matrix.Translation(c) @ Matrix.Rotation(math.radians(g), 4, eje) @ Matrix.Translation(-c) @ M
    bpy.context.view_layer.update()
for l, s in (('L', 1), ('R', -1)):
    girar(f'upperarm01.{l}', 'Y', s * 34); girar(f'lowerarm01.{l}', 'X', -14); girar(f'upperleg01.{l}', 'Y', s * 5)

# Color de vértice: R labios, G sombra de párpado, B rubor, A oclusión
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
hito('pose')
sub = b.modifiers.new('suave', 'SUBSURF'); sub.levels = sub.render_levels = 1
dg = bpy.context.evaluated_depsgraph_get(); sal = []
b.name = 'cuerpo'; partes['cuerpo'] = b
mallas = {}
for n, o in partes.items():
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world); mallas[n] = me
hito('mallas')
# Silueta de la pollera más esbelta (las piernas quedan tapadas)
cint = max(v.co.z for v in mallas['vestido'].vertices) * .73
for v in mallas['vestido'].vertices:
    f = min(1, max(0, (cint - v.co.z) / .12)); f = f * f * (3 - 2 * f); v.co.x *= 1 - .2 * f + .13 * max(0, 1 - (v.co.z - .08) / .45) ** 2; v.co.y *= 1 - .08 * f
# separa la tela 3 mm de la piel
ns = [v.normal.copy() for v in mallas['vestido'].vertices]
for v, x in zip(mallas['vestido'].vertices, ns): v.co += x * .003
mallas['vestido'].update()
def arbol(ns):
    V, F = [], []
    for n in ns:
        d = len(V); V += [v.co.copy() for v in mallas[n].vertices]; F += [[i + d for i in p.vertices] for p in mallas[n].polygons]
    return BVHTree.FromPolygons(V, F)
# La piel no recibe oclusión del pelo: ensuciaba la cara con manchas duras
bvh_piel = arbol(['cuerpo', 'vestido']); bvh_todo = arbol(['cuerpo', 'vestido', 'pelo'])
rng = np.random.default_rng(7); dirs = rng.normal(size=(36, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]
from mathutils import Vector
dirs = [Vector(d) for d in dirs]
def oclusion(co, N, bvh):
    p = co + N * .004; s = t = 0
    for d in dirs:
        c = d.dot(N)
        if c < 0: d = -d; c = -c
        # más peso a la luz que baja
        w = c * (1 + .6 * max(0, d.z)); t += w
        h = bvh.ray_cast(p, d, .22)
        if h[0] is None: s += w
        else: s += w * (h[3] / .22) ** 1.5 * .8
    return s / t
pv = mallas['pestanas'].vertices; kd = KDTree(len(pv))
for i, v in enumerate(pv): kd.insert(v.co, i)
kd.balance()
oj = np.array([v.co for v in mallas['ojos'].vertices]); ojz = oj[:, 2].mean(); ojy = oj[:, 1].min(); ojx = np.abs(oj[:, 0]).mean()
# Segunda piel: se elimina la piel que tapa el vestido
import bmesh
def tapar():
    me = mallas['cuerpo']; vest = arbol(['vestido'])
    brazo = {g.index for g in b.vertex_groups if g.name.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal', 'shoulder', 'clavicle', 'neck', 'head'))}
    zmin = min(v.co.z for v in mallas['vestido'].vertices); fuera = set()
    for v in me.vertices:
        if v.groups and max(v.groups, key=lambda x: x.weight if x.group in huesos else 0).group in brazo: continue
        h = vest.ray_cast(v.co - v.normal * .004, v.normal, .05)
        if zmin + .13 < v.co.z < zmin + 1.2 or (h[0] is not None and v.co.z > zmin + .06): fuera.add(v.index)
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    # se conserva un borde de tres anillos para que no se vea el corte
    for _ in range(3): fuera = {i for i in fuera if all(e.other_vert(bm.verts[i]).index in fuera for e in bm.verts[i].link_edges)}
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in fuera], context='VERTS'); bm.to_mesh(me); bm.free(); print('PARTE piel tapada', len(fuera))
huesos = {g.index for g in b.vertex_groups if g.name in rig.data.bones}
tapar(); hito('tapar')
for n, me in mallas.items():
    q = bpy.data.objects.new(n + '_x', me); bpy.context.scene.collection.objects.link(q); sal.append(q)
    g = b.vertex_groups['lips'].index if n == 'cuerpo' else -1
    for c in list(me.color_attributes): me.color_attributes.remove(c)
    col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    # Leer normales una sola vez: pedirlas por vértice las recalcula enteras
    datos = [(v.co.copy(), v.normal.copy()) for v in me.vertices]; colores = np.zeros((len(me.vertices), 4), 'f')
    for v in me.vertices:
        r = s = k = 0.0
        if n == 'cuerpo' and v.co.z > ojz - .12:
            r = next((x.weight for x in v.groups if x.group == g), 0.0)
            d = kd.find(v.co)[2]
            if v.co.y < ojy + .035: s = max(0, 1 - d / .016) * (1 if v.co.z > ojz else .35)
            e = ((abs(v.co.x) - ojx * 1.45) / .021) ** 2 + ((v.co.z - (ojz - .034)) / .017) ** 2
            if v.co.y < ojy + .05: k = math.exp(-e)
        colores[v.index] = (r, s, k, oclusion(*datos[v.index], bvh_piel if n == 'cuerpo' else bvh_todo) if n in ('cuerpo', 'vestido', 'pelo') else 1)
    col.data.foreach_set('color', colores.ravel())
    if n in ('cuerpo', 'vestido'):
        # Normales y oclusión suavizadas: las sombras salen como manchas limpias, no como polígonos
        V = len(me.vertices); E = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
        co = np.empty(V * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        N = np.empty(V * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
        C = np.empty(V * 4, 'f'); col.data.foreach_get('color', C); C = C.reshape(-1, 4); A = C[:, 3].astype(float)
        gr = np.bincount(E.ravel(), minlength=V)[:, None]
        def media(X):
            Y = np.zeros_like(X); np.add.at(Y, E[:, 0], X[E[:, 1]]); np.add.at(Y, E[:, 1], X[E[:, 0]]); return (X + Y) / (1 + gr)
        cara_ = (co[:, 2] > ojz - .13)[:, None]
        for i in range(24 if n == 'cuerpo' else 5):
            M = media(N); M /= np.linalg.norm(M, axis=1)[:, None] + 1e-9; N = np.where(cara_ & (i >= np.where(co[:, 2:] > ojz + .022, 20, 7)), N, M) if n == 'cuerpo' else M
        for i in range(12 if n == 'cuerpo' else 5): A = media(A[:, None])[:, 0]
        for i in range(2): C[:, 0] = media(C[:, :1])[:, 0]
        C[:, 3] = A; col.data.foreach_set('color', C.ravel().astype('f'))
        me.normals_split_custom_set_from_vertices(N.tolist())
    mat = bpy.data.materials.new(n); me.materials.clear(); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True; p.material_index = 0
    hito(n); print('PARTE', n, len(me.vertices), sum(len(p.vertices) - 2 for p in me.polygons), [round(x, 3) for x in q.dimensions])
for o in bpy.context.scene.objects: o.select_set(False)
for q in sal: q.select_set(True); q.name = q.name[:-2] if q.name[:-2] not in bpy.data.objects else q.name
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_skins=False, export_animations=False, export_morph=False)
