"""Exporta cuerpo, deformaciones y piezas para el motor en vivo.
blender -b --python-exit-code 1 --python exportar.py -- <recursos_sistema> <paquetes_makehuman> <salida>
Coordenadas de salida: metros, X derecha de la imagen, Y arriba, Z hacia la cámara (las de MakeHuman)."""
import bpy, sys, glob, gzip, json, math, os
import numpy as np
SYS, MH, OUT = sys.argv[sys.argv.index('--') + 1:]
AQUI = os.path.dirname(os.path.abspath(__file__))
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
from bl_ext.user_default.mpfb.services.locationservice import LocationService as L
D = L.get_mpfb_data('.')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
MAC = dict(gender=0.0, age=0.56, muscle=0.5, weight=0.36, height=0.62, proportions=0.85, cupsize=0.5, firmness=0.75)
RAZA = dict(asian=0.15, caucasian=0.45, african=0.40)
NV = 19158

def coords(ob):
    k = ob.data.shape_keys
    def leer(b): a = np.empty(NV * 3, 'f'); b.data.foreach_get('co', a); return a.reshape(-1, 3).astype(float)
    B = leer(k.key_blocks[0]); X = B.copy()
    for q in k.key_blocks[1:]:
        if q.value: X += q.value * (leer(q) - B)
    return np.stack([X[:, 0], X[:, 2], -X[:, 1]], 1)
def macro(**k):
    m = T.get_default_macro_info_dict(); m.update(MAC, race=dict(RAZA)); m.update(k)
    o = H.create_human(macro_detail_dict=m); assert len(o.data.vertices) == NV
    c = coords(o); grupos = {g.name: g.index for g in o.vertex_groups}; return o, c, grupos
def target(n):
    f = [x for x in glob.glob(f'{D}/targets/**/{n}.target.gz', recursive=True)]; assert len(f) == 1, (n, f)
    X = np.zeros((NV, 3))
    for l in gzip.open(f[0], 'rt'):
        p = l.split()
        if len(p) == 4 and p[0].isdigit(): X[int(p[0])] = [float(v) * .1 for v in p[1:]]
    return X

obj, B, grupos = macro()
labio = np.zeros(NV); gl = grupos['lips']
for v in obj.data.vertices:
    for g in v.groups:
        if g.group == gl: labio[v.index] = g.weight
CARA = json.load(open(f'{AQUI}/cara.json'))
for n, w in CARA.items():
    for q in ([f'l-{n[2:]}', f'r-{n[2:]}'] if n.startswith('*-') else [n]): B += w * target(q)

# --- Controles: cada uno guarda la deformación hacia -1 y hacia +1
def m(**k): return lambda: macro(**k)[1] - macro()[1]
def t(*ps): return lambda: sum(w * target(n) for n, w in ps)
def par(n, w=1): return [(f'l-{n}', w), (f'r-{n}', w)]
base_macro = macro()[1]
def m(**k): return lambda: macro(**k)[1] - base_macro
CONTROLES = {
 'altura': (m(height=.40), m(height=.78)),
 'peso': (m(weight=.12), m(weight=1.0)),
 'musculo': (m(muscle=.1), m(muscle=1.0)),
 'cuello': (t(('measure-neck-height-decr', .7)), t(('measure-neck-height-incr', .7))),
 'hombros': (t(('measure-shoulder-dist-decr', .8)), t(('measure-shoulder-dist-incr', 1))),
 'busto': (m(cupsize=.05), m(cupsize=1.0)),
 'alturaBusto': (t(('breast-trans-down', .7)), t(('breast-trans-up', .7))),
 'cintura': (t(('measure-waist-circ-decr', .8)), t(('measure-waist-circ-incr', 1))),
 'abdomen': (t(('stomach-tone-incr', 1)), t(('stomach-tone-decr', 1), ('stomach-pregnant-incr', .35))),
 'cadera': (t(('measure-hips-circ-decr', .7)), t(('measure-hips-circ-incr', 1), ('hip-scale-horiz-incr', .7))),
 'gluteos': (t(('buttocks-volume-decr', 1)), t(('buttocks-volume-incr', 1))),
 'muslos': (t(('measure-thigh-circ-decr', .8)), t(('measure-thigh-circ-incr', 1))),
 'pantorrillas': (t(('measure-calf-circ-decr', .8)), t(('measure-calf-circ-incr', 1))),
 'brazos': (t(('measure-upperarm-circ-decr', .8), *par('lowerarm-fat-decr', .5)), t(('measure-upperarm-circ-incr', 1), *par('lowerarm-fat-incr', .8))),
 'piernas': (t(('upperlegs-height-decr', .6), ('lowerlegs-height-decr', .6)), t(('upperlegs-height-incr', .6), ('lowerlegs-height-incr', .6))),
}
# Lo que hacen las prendas interiores sobre el cuerpo
MOLDES = {
 'realce': t(('breast-trans-up', .45), ('breast-dist-decr', .55), ('breast-volume-vert-up', .6), ('breast-point-decr', .4)),
 'faja': t(('measure-waist-circ-decr', .55), ('stomach-tone-incr', .9), ('measure-hips-circ-decr', .3), ('buttocks-volume-decr', .25)),
}
delta = {}
for n, (a, b) in CONTROLES.items(): delta[n + '-'] = a(); delta[n + '+'] = b()
for n, f in MOLDES.items(): delta['molde:' + n] = f()

# --- Malla (caras del grupo body) y vértices con UV
V, UV, caras, gr = [], [], [], None
for l in open(f'{D}/3dobjs/base.obj'):
    if l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): gr = l.split()[1]
    elif l.startswith('f ') and gr == 'body': caras.append([tuple(int(x) - 1 for x in p.split('/')[:2]) for p in l.split()[1:]])
def malla_uv(caras):
    idx, par_, tri = {}, [], []
    for c in caras:
        q = []
        for k in c:
            if k not in idx: idx[k] = len(par_); par_.append(k)
            q.append(idx[k])
        for i in range(1, len(q) - 1): tri.append((q[0], q[i], q[i + 1]))
    return np.array(par_), np.array(tri)
pu, tri = malla_uv(caras); uv = np.array(UV)[pu[:, 1]]
E = np.array(sorted({tuple(sorted((c[i][0], c[(i + 1) % len(c)][0]))) for c in caras for i in range(len(c))}))
NB = 13380; gra = np.bincount(E.ravel(), minlength=NV)[:, None].clip(1)
def vecinos(X):
    Y = np.zeros_like(X); np.add.at(Y, E[:, 0], X[E[:, 1]]); np.add.at(Y, E[:, 1], X[E[:, 0]]); return Y / gra

# --- Segunda piel lisa: se borra el detalle anatómico de la malla y de cada deformación (mismo operador lineal)
def zona(pat):
    M = np.zeros(NV, bool)
    for f in glob.glob(f'{D}/targets/{pat}.target.gz'):
        for l in gzip.open(f, 'rt'):
            p = l.split()
            if len(p) == 4 and p[0].isdigit(): M[int(p[0])] = True
    M[NB:] = False; return M
liso = (zona('breast/nipple-*') | zona('genitals/*')); print('PARTE lisos', liso.sum())
gen = zona('genitals/*'); gen &= (B[:, 1] > B[gen][:, 1].mean() - .12) & (np.abs(B[:, 0]) < .08); liso = zona('breast/nipple-*') | gen
def alisar(X):
    X = X.copy()
    for _ in range(40): X[liso] = vecinos(X)[liso]
    return X
B = alisar(B); delta = {k: alisar(v) for k, v in delta.items()}

# --- Esqueleto reducido
g = json.load(open(f'{D}/mesh_metadata/basemesh_vertex_groups.json')); rig = json.load(open(f'{D}/rigs/standard/rig.default.json')); W = json.load(open(f'{D}/rigs/standard/weights.default.json'))['weights']
def verts(n): return np.concatenate([np.arange(a, b + 1) for a, b in g[n]])
def artic(X, n): return X[verts(n)].mean(0)
def hijos(b): return {b} | {x for k, v in rig.items() if v.get('parent') == b for x in hijos(k)}
tot = np.zeros(NV)
def peso(huesos):
    w = np.zeros(NV)
    for b in huesos:
        for i, x in W.get(b, []): w[i] += x
    return w
tot = peso(W).clip(1e-6)
def P(b): return peso(hijos(b)) / tot
def rot(eje, gr):
    a = np.asarray(eje, float); a /= np.linalg.norm(a); r = math.radians(gr); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + math.sin(r) * K + (1 - math.cos(r)) * K @ K
# Manos relajadas: se hornean en la base (mover los dedos no afecta a la ropa)
for l, s in (('l', 1), ('r', -1)):
    LL = l.upper(); mano = artic(B, f'joint-{l}-hand'); codo = artic(B, f'joint-{l}-elbow'); eje = mano - codo
    for h, gr_ in ((f'lowerarm02.{LL}', 38), (f'wrist.{LL}', 22)):
        w = P(h)[:, None]; B += w * ((B - codo) @ rot(eje, -s * gr_).T + codo - B)
    nud = artic(B, f'joint-{l}-finger-2-1') - artic(B, f'joint-{l}-finger-5-1')
    for f in range(2, 6):
        for k, gr_ in ((3, 16), (2, 24), (1, 14 + 3 * (f - 2))):
            c = artic(B, f'joint-{l}-finger-{f}-{k}'); w = P(f'finger{f}-{k}.{LL}')[:, None]; B += w * ((B - c) @ rot(nud, s * gr_).T + c - B)
        # dedos menos abiertos
        c = artic(B, f'joint-{l}-finger-{f}-1'); d3 = artic(B, f'joint-{l}-finger-3-2') - artic(B, f'joint-{l}-finger-3-1'); d = artic(B, f'joint-{l}-finger-{f}-2') - c
        ax = np.cross(d, d3); 
        if np.linalg.norm(ax) > 1e-6:
            an = math.degrees(math.asin(min(1, np.linalg.norm(ax) / np.linalg.norm(d) / np.linalg.norm(d3)))); w = P(f'finger{f}-1.{LL}')[:, None]; B += w * ((B - c) @ rot(ax, an * .6).T + c - B)
brazoL, brazoR, antL, antR, piL, piR = P('upperarm01.L'), P('upperarm01.R'), P('lowerarm01.L'), P('lowerarm01.R'), P('upperleg01.L'), P('upperleg01.R')
pesos = np.stack([brazoL - antL, brazoR - antR, antL, antR, piL, piR], 1).clip(0, 1); cabeza = P('neck02') if 'neck02' in rig else P('head')
HUESOS = [f'joint-{l}-{n}' for n in ('shoulder', 'elbow', 'upper-leg') for l in 'lr']

# --- Colores por vértice: labios, párpado, rubor, oclusión
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def pieza(ruta):
    f = glob.glob(ruta, recursive=True); assert f, ruta
    R = {'esc': {}, 'v': []}; modo = 0; 
    for l in open(f[0], errors='replace'):
        p = l.split()
        if not p or p[0].startswith('#'): continue
        if p[0].endswith('_scale') and len(p) == 4: R['esc'][p[0][0]] = [int(p[1]), int(p[2]), float(p[3])]
        elif p[0] == 'obj_file': R['obj'] = os.path.join(os.path.dirname(f[0]), ' '.join(p[1:]))
        elif p[0] == 'verts': modo = 1
        elif modo and (p[0].lstrip('-').isdigit()):
            if modo == 1:
                if len(p) == 1: R['v'].append([int(p[0])] * 3 + [1, 0, 0, 0, 0, 0])
                elif len(p) >= 9: R['v'].append([int(x) for x in p[:3]] + [float(x) for x in p[3:9]])
        else: modo = 0
    V, uv, c = 0, [], []
    for l in open(R['obj'], errors='replace'):
        if l.startswith('v '): V += 1
        elif l.startswith('vt '): uv.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('f '): c.append([tuple(int(x) - 1 for x in (p.split('/') if p.count('/') else [p, p])[:2]) for p in l.split()[1:]])
    assert V == len(R['v']), (ruta, V, len(R['v']))
    R['a'] = np.array(R['v']); R['uv'] = np.array(uv); R['c'] = c; return R
def ajustar(R, X):
    a = R['a']; i = a[:, :3].astype(int); w = a[:, 3:6]; e = [abs(X[R['esc'][k][0], j] - X[R['esc'][k][1], j]) / R['esc'][k][2] if k in R['esc'] else .1 for j, k in enumerate('xyz')]
    return (X[i] * w[..., None]).sum(1) + a[:, 6:9] * e
PIEZAS = {p['id']: p for p in json.load(open(f'{AQUI}/../../contenido/piezas.json'))}
RUTA = lambda p: (f'{SYS}/{p["ruta"]}' if p['origen'] == 'sistema' else f'{MH}/**/{p["ruta"]}') + '/*.mhclo'
Z = {k: pieza(RUTA(p)) for k, p in PIEZAS.items()}
ojos = ajustar(Z['ojos'], B); ojy, ojz, ojx = ojos[:, 1].mean(), ojos[:, 2].max(), np.abs(ojos[:, 0]).mean(); pes = ajustar(Z['pestanas'], B)
C = np.zeros((NV, 4))
for i in range(NB):
    x, y, z = B[i]
    if y < ojy - .14: continue
    d = np.sqrt(((pes - B[i]) ** 2).sum(1).min())
    if z > ojz - .035: C[i, 1] = max(0, 1 - d / .016) * (1 if y > ojy else .35)
    if z > ojz - .055: C[i, 2] = math.exp(-((abs(x) - ojx * 1.45) / .021) ** 2 - ((y - (ojy - .034)) / .017) ** 2)
C[:, 0] = labio
def posar(X, w):
    Y = X.copy()
    for l, s in ((0, 1), (1, -1)):
        h, c, p = (artic(X, HUESOS[k + l]) for k in (0, 2, 4))
        R1 = rot((0, 0, 1), s * POSE['brazo']); R2 = rot((1, 0, 0), POSE['antebrazo']) ; c2 = (c - h) @ R1.T + h
        b = (X - h) @ R1.T + h; a = (b - c2) @ R2.T + c2; q = (X - p) @ rot((0, 0, 1), s * POSE['pierna']).T + p
        Y += w[:, [l]] * (b - X) + w[:, [2 + l]] * (a - X) + w[:, [4 + l]] * (q - X)
    return Y
POSE = {'brazo': -34, 'antebrazo': 16, 'pierna': -3}
Q = posar(B, pesos)
bvh = BVHTree.FromPolygons([Vector(v) for v in Q[:NB]], [tuple(int(x) for x in pu[f, 0]) for f in tri])
n = np.cross(Q[pu[tri[:, 1], 0]] - Q[pu[tri[:, 0], 0]], Q[pu[tri[:, 2], 0]] - Q[pu[tri[:, 0], 0]]); N = np.zeros((NV, 3))
for k in range(3): np.add.at(N, pu[tri[:, k], 0], n)
N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12
rng = np.random.default_rng(7); dirs = rng.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]
for i in range(NB):
    nn = N[i]; p = Vector(Q[i] + nn * .004); s = t_ = 0
    for d in dirs:
        c = d @ nn
        if c < 0: d, c = -d, -c
        w = c * (1 + .6 * max(0, d[1])); t_ += w; h = bvh.ray_cast(p, Vector(d), .2); s += w if h[0] is None else w * (h[3] / .2) ** 1.5 * .8
    C[i, 3] = s / t_
for _ in range(4): C[:NB, 3] = .5 * C[:NB, 3] + .5 * vecinos(C)[:NB, 3]
C[:, 0] = np.where(labio > 0, .5 * C[:, 0] + .5 * vecinos(C)[:, 0], C[:, 0])

# --- Archivos: un .bin por pieza y un índice .json
class Bin:
    def __init__(s): s.b = bytearray(); s.i = {}
    def add(s, n, a, t):
        a = np.ascontiguousarray(a, dtype=t); 
        while len(s.b) % 4: s.b.append(0)
        s.i[n] = {'tipo': a.dtype.name, 'desde': len(s.b), 'largo': int(a.size)}; s.b += a.tobytes()
def u8(x): return (np.clip(x, 0, 1) * 255).round()
q = Bin(); q.add('base', B, 'f4'); q.add('uv', np.stack([uv[:, 0], 1 - uv[:, 1]], 1), 'f4'); q.add('mapa', pu[:, 0], 'u2'); q.add('tri', tri, 'u2'); q.add('aristas', E, 'u2')
q.add('color', u8(C[:NB]), 'u1'); q.add('pesos', u8(pesos), 'u1'); q.add('cabeza', u8(cabeza[:NB]), 'u1')
esc = {}
for k, d in delta.items():
    i = np.nonzero(np.abs(d).max(1) > 2e-5)[0]; e = np.abs(d).max() / 32767; esc[k] = e; q.add(k + '#i', i, 'u2'); q.add(k + '#d', np.round(d[i] / e), 'i2')
open(f'{OUT}/cuerpo.bin', 'wb').write(q.b)
idx = {'cuerpo': {'archivo': 'cuerpo.bin', 'campos': q.i, 'escala': esc, 'controles': list(CONTROLES), 'articulaciones': [verts(h).tolist() for h in HUESOS], 'pose': POSE, 'ojos': [ojx, ojy, ojz]}, 'piezas': {}}
for k, R in Z.items():
    pu2, tr2 = malla_uv(R['c']); q = Bin(); a = R['a']; u = R['uv'][pu2[:, 1]] if len(R['uv']) else np.zeros((len(pu2), 2))
    q.add('ref', a[:, :3], 'u2'); q.add('w', a[:, 3:6], 'f4'); q.add('d', a[:, 6:9], 'f4'); q.add('uv', np.stack([u[:, 0], 1 - u[:, 1]], 1), 'f4'); q.add('mapa', pu2[:, 0], 'u2'); q.add('tri', tr2, 'u2')
    open(f'{OUT}/{k}.bin', 'wb').write(q.b); idx['piezas'][k] = {'archivo': f'{k}.bin', 'campos': q.i, 'escalas': R['esc']}
    X = ajustar(R, B); print('PARTE', k, len(a), len(tr2), X.min(0).round(3), X.max(0).round(3))
json.dump(idx, open(f'{OUT}/indice.json', 'w'), separators=(',', ':'))
al = lambda X: np.ptp(X[:NB, 1])
print('PARTE alto', round(al(B), 3), {k: round(al(B + d) , 3) for k, d in delta.items() if k[:-1] in ('altura', 'piernas')}, 'tri', len(tri), 'kB', len(open(f'{OUT}/cuerpo.bin', 'rb').read()) // 1024)
np.savez(f'{OUT}/../../node_modules/.f3.npz', B=B, Q=Q, tri=pu[tri, 0], N=N, liso=liso)
