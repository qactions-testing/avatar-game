"""Exporta cuerpo, deformaciones y piezas para el motor en vivo.
blender -b --python-exit-code 1 --python exportar.py -- <recursos_sistema> <paquetes_makehuman> <salida>
Coordenadas de salida: metros, X derecha de la imagen, Y arriba, Z hacia la cámara (las de MakeHuman)."""
import bpy, sys, glob, gzip, json, math, os
import numpy as np
SYS, MH, OUT = sys.argv[sys.argv.index('--') + 1:]
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI); from piezas import Bin, guardar, LISTA, malla_uv, pieza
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

# --- Controles: contenido/cuerpo.json. Cada uno guarda la deformación hacia -1 y hacia +1
CTRL = json.load(open(f'{AQUI}/../../contenido/cuerpo.json')); ROSTRO = json.load(open(f'{AQUI}/../../contenido/cara.json')); CTRL['controles'] += [k for k in ROSTRO['controles'] if not k.get('pinta')]
base_macro = macro()[1]
def suma(ps): return sum(w * target(q) for n, w in ps for q in ([f'l-{n[2:]}', f'r-{n[2:]}'] if n.startswith('*-') else [n]))
def deformacion(e):
    D = np.zeros((NV, 3))
    if 't' in e: D += suma(e['t'])
    if 'macro' in e: D += macro(**e['macro'])[1] - (macro(**e['desde'])[1] if 'desde' in e else base_macro)
    if 'forma' in e: D += e['peso'] * FORMAS[e['forma']]()
    return D
# Lo que hacen las prendas interiores sobre el cuerpo
MOLDES = {
 'realce': [('breast-trans-up', .45), ('breast-dist-decr', .55), ('breast-volume-vert-up', .6), ('breast-point-decr', .4)],
 'faja': [('measure-waist-circ-decr', .55), ('stomach-tone-incr', .9), ('measure-hips-circ-decr', .3), ('buttocks-volume-decr', .25)],
}

# --- Malla (caras del grupo body) y vértices con UV
V, UV, caras, gr = [], [], [], None
for l in open(f'{D}/3dobjs/base.obj'):
    if l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): gr = l.split()[1]
    elif l.startswith('f ') and gr == 'body': caras.append([tuple(int(x) - 1 for x in p.split('/')[:2]) for p in l.split()[1:]])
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

# --- Formas propias: lo que MakeHuman no trae. Se calculan sobre la malla base en reposo
trib = pu[tri, 0]; nn_ = np.cross(B[trib[:, 1]] - B[trib[:, 0]], B[trib[:, 2]] - B[trib[:, 0]]); N0 = np.zeros((NV, 3))
for k in range(3): np.add.at(N0, trib[:, k], nn_)
N0 /= np.linalg.norm(N0, axis=1)[:, None] + 1e-12
lado = np.sign(B[:, 0]); J = {n: artic(B, f'joint-{n}') for n in g if n.startswith('joint-') for n in [n[6:]]}
gauss = lambda d, s: np.exp(-(d / s) ** 2)
def suave(x, a, b): q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
def blando(X, n):
    X = X.copy()
    for _ in range(n): X[:NB] = .4 * X[:NB] + .6 * vecinos(X)[:NB]
    return X
def detalle(X, n=12): D = X - blando(X, n); D[NB:] = 0; return D
def f_cabeza(): return .065 * P('head')[:, None] * (B - J['head'])
def f_nuez():
    y = .45 * B[747, 1] + .55 * J['neck'][1]; q = (np.abs(B[:, 0]) < .006) & (np.abs(B[:, 1] - y) < .02) & (N0[:, 2] > .3); q[NB:] = False
    c = B[q][np.argmin(np.abs(B[q][:, 1] - y))]; w = gauss(B[:, 0] - c[0], .013) * gauss(B[:, 1] - c[1], .017) * (B[:, 2] > c[2] - .03) * (P('neck01') > .05); print('PARTE nuez', c.round(3), int((w > .2).sum()))
    return w[:, None] * np.array([0, .001, .011])
def f_hombros():
    D = np.zeros((NV, 3))
    for l, s in (('l', 1), ('r', -1)): c = J[f'{l}-clavicle']; D += P(f'clavicle.{l.upper()}')[:, None] * ((B - c) @ rot((0, 0, 1), -s * 8).T + c - B)
    return D
def f_claviculas():
    y = J['l-clavicle'][1]; w = gauss(B[:, 1] - y, .05) * (B[:, 2] > J['l-clavicle'][2] - .06) * suave(.2 - np.abs(B[:, 0]), 0, .05)
    return 1.6 * w[:, None] * (detalle(macro(weight=0.0)[1]) - detalle(base_macro))
def f_definicion(): return 1.2 * (1 - P('neck02'))[:, None] * (detalle(macro(muscle=1.0, weight=.2)[1], 25) - detalle(base_macro, 25))
def f_postura():
    # Encorvarse: el torso se dobla por tramos y brazos y cabeza acompañan rígidos al tramo donde nacen
    y0, y1 = J['pelvis'][1] + .06, J['neck'][1]; X = B.copy(); br = P('clavicle.L') + P('clavicle.R'); h = B[:, 1] * (1 - br) + (J['l-shoulder'][1]) * br
    for k in range(8):
        y = y0 + (y1 - y0) * (k + .5) / 8; w = suave(h, y - .05, y + .05)[:, None]; q = np.abs(B[:, 0]) < .1; q[NB:] = False; q &= np.abs(B[:, 1] - y) < .03; c = np.array([0, X[q][:, 1].mean(), X[q][:, 2].mean()])
        X += w * ((X - c) @ rot((1, 0, 0), 2.1 if k > 2 else -.6).T + c - X)
    c = J['head']; w = P('head')[:, None]; c = X[verts('joint-head')].mean(0); X += w * ((X - c) @ rot((1, 0, 0), -8).T + c - X)
    return X - B
def f_hendidura():
    y = J['l-upper-leg'][1] + .045; w = gauss(B[:, 1] - y, .038) * suave(np.abs(N0[:, 0]), .45, .85) * (1 - P('upperarm01.L') - P('upperarm01.R')); w[NB:] = 0
    return blando(np.stack([-lado * w * .017, 0 * w, 0 * w], 1), 3)
MG = np.linalg.norm(target('buttocks-volume-incr'), axis=1); MG /= MG.max()
def f_gluteos(): w = MG * (B[:, 2] < J['l-upper-leg'][2]); return blando(np.stack([0 * w, .024 * w, 0 * w], 1), 4)
def f_entrepierna():
    w = (P('upperleg01.L') + P('upperleg01.R')) * suave(-lado * N0[:, 0], .1, .7) * gauss(B[:, 1] - (J['l-upper-leg'][1] - .13), .11); w[NB:] = 0
    return blando(np.stack([lado * w * .017, 0 * w, 0 * w], 1), 4)
def f_codos():
    D = np.zeros((NV, 3))
    for l in 'lr':
        c = J[f'{l}-elbow']; e = J[f'{l}-hand'] - J[f'{l}-shoulder']; e /= np.linalg.norm(e); d = B - c; t_ = d @ e; D += (.13 * gauss(t_, .04) * P(f'upperarm01.{l.upper()}'))[:, None] * (d - t_[:, None] * e)
    return D
def f_arco():
    D = np.zeros((NV, 3))
    for l, s in (('L', 1), ('R', -1)):
        w = P(f'foot.{l}'); q = (w > .5) & (np.arange(NV) < NB); a, b = B[q][:, 2].min(), B[q][:, 2].max(); m = a + .45 * (b - a); x = B[q][:, 0].mean(); piso = B[:NB, 1].min()
        D[:, 1] += w * gauss(B[:, 2] - m, .045) * suave(-N0[:, 1], .2, .8) * suave(-s * (B[:, 0] - x), -.03, .02) * .011 * suave(piso + .05 - B[:, 1], 0, .03)
    return D
def f_dedosPie():
    D = np.zeros((NV, 3))
    for l in 'LR':
        w = sum(P(f'toe{k}-1.{l}') for k in range(1, 6)); q = (w > .3) & (np.arange(NV) < NB); D[:, 2] += w * .2 * (B[:, 2] - B[q][:, 2].min()).clip(0)
    return D
def f_coronilla():
    q = P('head') > .5; q[NB:] = False; top = B[q][:, 1].max(); c = np.array([0, top - .02, J['head'][2] - .035]); w = P('head') * np.exp(-(((B - c) / [.07, .06, .08]) ** 2).sum(1)); return np.stack([0 * w, .016 * w, -.004 * w], 1)
def f_desvio():
    w = np.linalg.norm(target('nose-trans-up'), axis=1); w /= w.max(); q = (w > .3) & (np.arange(NV) < NB); a, b = B[q][:, 1].min(), B[q][:, 1].max(); u = (B[:, 1] - a) / (b - a)
    return np.stack([w * (.0055 * gauss(u - .62, .3) - .002 * gauss(u - .1, .2)), 0 * w, 0 * w], 1)
FORMAS = {k[2:]: v for k, v in list(globals().items()) if k.startswith('f_')}
delta = {}
for k_ in CTRL['controles']:
    for s_, e_ in (('-', k_['menos']), ('+', k_['mas'])):
        if e_: delta[k_['id'] + s_] = deformacion(e_)
for n_, ps_ in MOLDES.items(): delta['molde:' + n_] = suma(ps_)
SUELTA = ((17, 23, 30, 35), (30, 34, 37, 36), (13, 15, 16, 16)) # grados por falange, de índice a meñique
# Manos relajadas: se hornean en la base y en cada deformación (mover los dedos no afecta a la ropa)
def manos(B):
  B = B.copy()
  for l, s in (('l', 1), ('r', -1)):
      LL = l.upper(); mano = artic(B, f'joint-{l}-hand'); codo = artic(B, f'joint-{l}-elbow'); eje = mano - codo
      for h, gr_ in ((f'lowerarm02.{LL}', 38), (f'wrist.{LL}', 22)):
          w = P(h)[:, None]; B += w * ((B - codo) @ rot(eje, -s * gr_).T + codo - B)
      nud = artic(B, f'joint-{l}-finger-2-1') - artic(B, f'joint-{l}-finger-5-1')
      # En reposo cada dedo se cierra un poco más que el anterior; la última falange queda casi a la vista, para los anillos
      for f in range(2, 6):
          for k, gr_ in ((3, SUELTA[2][f - 2]), (2, SUELTA[1][f - 2]), (1, SUELTA[0][f - 2])):
              c = artic(B, f'joint-{l}-finger-{f}-{k}'); w = P(f'finger{f}-{k}.{LL}')[:, None]; B += w * ((B - c) @ rot(nud, s * gr_).T + c - B)
          # dedos menos abiertos
          c = artic(B, f'joint-{l}-finger-{f}-1'); d3 = artic(B, f'joint-{l}-finger-3-2') - artic(B, f'joint-{l}-finger-3-1'); d = artic(B, f'joint-{l}-finger-{f}-2') - c
          ax = np.cross(d, d3); 
          if np.linalg.norm(ax) > 1e-6:
              an = math.degrees(math.asin(min(1, np.linalg.norm(ax) / np.linalg.norm(d) / np.linalg.norm(d3)))); w = P(f'finger{f}-1.{LL}')[:, None]; B += w * ((B - c) @ rot(ax, an * .6).T + c - B)
      for k, gr_ in ((3, 16), (2, 12)):
          c = artic(B, f'joint-{l}-finger-1-{k}'); d = artic(B, f'joint-{l}-finger-1-{k + 1}') - c; ax = np.cross(d, artic(B, f'joint-{l}-finger-3-2') - c); w = P(f'finger1-{k}.{LL}')[:, None]; B += w * ((B - c) @ rot(ax, gr_).T + c - B)
  return B
R0 = B; B = manos(R0); delta = {k: (manos(R0 + v) - B if np.abs(v[P('lowerarm01.L') + P('lowerarm01.R') > .01]).max() > 1e-5 else v) for k, v in delta.items()}
B = alisar(B); delta = {k: alisar(v) for k, v in delta.items()}
brazoL, brazoR, antL, antR, piL, piR = P('upperarm01.L'), P('upperarm01.R'), P('lowerarm01.L'), P('lowerarm01.R'), P('upperleg01.L'), P('upperleg01.R')
# --- Huesos de las poses: 60. Los 163 de MakeHuman se juntan en estos; cada punto se queda con los 4 que más pesan
FUSION = [('raiz', None, 'joint-pelvis', ['root', 'pelvis.L', 'pelvis.R']), ('columna1', 'raiz', 'joint-spine-4', ['spine05', 'spine04']), ('columna2', 'columna1', 'joint-spine-3', ['spine03', 'spine02']), ('torax', 'columna2', 'joint-spine-1', ['spine01', 'breast.L', 'breast.R']), ('cuello', 'torax', 'joint-neck', ['neck01', 'neck02', 'neck03']), ('cabeza', 'cuello', 'joint-head', sorted(hijos('head')))]
for l, LL in (('l', 'L'), ('r', 'R')):
    J_ = lambda n: f'joint-{l}-{n}'; R_ = lambda n: [i for i in rig[f'{n}.{LL}']['head'].get('vertex_indices', [])]
    FUSION += [(f'clavicula.{l}', 'torax', J_('clavicle'), [f'clavicle.{LL}', f'shoulder01.{LL}']), (f'brazo1.{l}', f'clavicula.{l}', J_('shoulder'), [f'upperarm01.{LL}']), (f'brazo2.{l}', f'brazo1.{l}', R_('upperarm02'), [f'upperarm02.{LL}']), (f'ante1.{l}', f'brazo2.{l}', J_('elbow'), [f'lowerarm01.{LL}']), (f'ante2.{l}', f'ante1.{l}', R_('lowerarm02'), [f'lowerarm02.{LL}']), (f'mano.{l}', f'ante2.{l}', J_('hand'), [f'wrist.{LL}'] + [f'metacarpal{k}.{LL}' for k in range(1, 5)])]
    for f in range(1, 6): FUSION += [(f'dedo{f}{k}.{l}', f'dedo{f}{k - 1}.{l}' if k > 1 else f'mano.{l}', J_(f'finger-{f}-{k}'), [f'finger{f}-{k}.{LL}']) for k in (1, 2, 3)]
    FUSION += [(f'muslo1.{l}', 'raiz', J_('upper-leg'), [f'upperleg01.{LL}']), (f'muslo2.{l}', f'muslo1.{l}', R_('upperleg02'), [f'upperleg02.{LL}']), (f'pierna1.{l}', f'muslo2.{l}', J_('knee'), [f'lowerleg01.{LL}']), (f'pierna2.{l}', f'pierna1.{l}', R_('lowerleg02'), [f'lowerleg02.{LL}']), (f'pie.{l}', f'pierna2.{l}', J_('ankle'), [f'foot.{LL}']), (f'puntera.{l}', f'pie.{l}', J_('toe-2-1'), sorted(b for b in W if b.startswith('toe') and b.endswith(LL)))]
quedan = set(W) - {b for h in FUSION for b in h[3]}; assert not {b for b in quedan if W[b]}, quedan
HW = np.stack([peso(h[3]) for h in FUSION], 1); sin = HW.sum(1) < 1e-4; HW[sin, 0] = 1; print('PARTE huesos', len(FUSION), 'sin peso', int(sin.sum()), int(sin[:NB].sum()))
hi = np.argsort(-HW, 1)[:, :4]; hw = np.take_along_axis(HW, hi, 1); hw = np.round(hw / hw.sum(1)[:, None] * 255); hw[:, 0] += 255 - hw.sum(1)
HUESOS60 = [{'id': n, 'padre': [h[0] for h in FUSION].index(p) if p else -1, 'v': verts(j).tolist() if isinstance(j, str) else j} for n, p, j, _ in FUSION]
pesos = np.stack([brazoL - antL, brazoR - antR, antL, antR, piL, piR], 1).clip(0, 1); cabeza = P('neck02') if 'neck02' in rig else P('head')
HUESOS = [f'joint-{l}-{n}' for n in ('shoulder', 'elbow', 'upper-leg') for l in 'lr']

# --- Colores por vértice: labios, párpado, rubor, oclusión
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def ajustar(R, X):
    a = R['a']; i = a[:, :3].astype(int); w = a[:, 3:6]; e = [abs(X[R['esc'][k][0], j] - X[R['esc'][k][1], j]) / R['esc'][k][2] if k in R['esc'] else .1 for j, k in enumerate('xyz')]
    return (X[i] * w[..., None]).sum(1) + a[:, 6:9] * e
PIEZAS = {p['id']: p for p in LISTA}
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

# --- Zonas para moldear directamente sobre el personaje
ZD = [z_['id'] for z_ in CTRL['directas']]; zona_ = np.full(NV, 255); S_ = lambda n: P(n + '.L') + P(n + '.R'); ART = {n: artic(B, f'joint-{n}') for n in ('l-upper-leg', 'l-knee', 'l-ankle', 'l-shoulder', 'neck', 'pelvis')}
MB = np.linalg.norm(delta['busto+'], axis=1); MB /= MB.max(); MGL = np.linalg.norm(delta['gluteos+'], axis=1); MGL /= MGL.max(); yc = ART['l-upper-leg'][1]; ys = ART['l-shoulder'][1]; atras = N[:, 2] < 0
def pintar(n, q): zona_[q] = ZD.index(n)
pintar('torax', zona_ == 255); pintar('hombros', B[:, 1] > ys - .02); pintar('cintura', B[:, 1] < yc + .27); pintar('abdomen', (B[:, 1] < yc + .22) & ~atras & (np.abs(B[:, 0]) < .09)); pintar('cadera', (B[:, 1] < yc + .12) & (atras | (np.abs(B[:, 0]) >= .09) | (B[:, 1] < yc + .03))); pintar('busto', (MB > .22) & (N[:, 2] > -.3)); pintar('gluteos', (MGL > .3) & atras)
pintar('muslos', (S_('upperleg01') > .5) & (B[:, 1] < yc - .05) & ~((MGL > .45) & atras)); pintar('pantorrillas', S_('lowerleg01') > .5); pintar('rodillas', (S_('upperleg01') > .5) & (np.abs(B[:, 1] - ART['l-knee'][1]) < .05)); pintar('pies', S_('foot') > .5)
pintar('hombros', S_('clavicle') > .6); pintar('brazos', S_('upperarm01') > .75); pintar('antebrazos', S_('lowerarm01') > .5); pintar('manos', S_('wrist') > .5); pintar('cuello', P('neck01') > .5); pintar('cabeza', P('head') > .5)
ZC = [z_['id'] for z_ in ROSTRO['directas']]; zcara = np.full(NV, 255); hd = P('head') > .4; hd[NB:] = False
def fz(ns): a = sum(np.linalg.norm(target(q), axis=1) for n in ns for q in ([f'l-{n[2:]}', f'r-{n[2:]}'] if n.startswith('*-') else [n])); return a / a[:NB].max()
FZ = {'zFrente': (['forehead-scale-vert-incr', 'forehead-trans-forward'], .9), 'zOjos': (['*-eye-scale-incr', '*-eye-height2-incr'], 1.5), 'zNariz': (['nose-hump-incr', 'nose-width1-incr'], 1.2), 'zPunta': (['nose-point-up', 'nose-flaring-incr', 'nose-point-width-incr'], 1.5), 'zPomulos': (['*-cheek-bones-incr'], 1), 'zMejillas': (['*-cheek-volume-incr'], .9), 'zLabioSup': (['mouth-upperlip-volume-incr', 'mouth-upperlip-height-incr'], 1.4), 'zLabioInf': (['mouth-lowerlip-volume-incr', 'mouth-lowerlip-height-incr'], 1.4), 'zMenton': (['chin-prominent-incr', 'chin-height-incr'], 1), 'zMandibula': (['chin-bones-incr'], 1), 'zOrejas': (['*-ear-scale-incr'], 1.6)}
fv = np.stack([fz(FZ[z_][0]) * FZ[z_][1] if z_ in FZ else np.full(NV, .12) if z_ == 'zCraneo' else np.zeros(NV) for z_ in ZC], 1); zcara[hd] = fv.argmax(1)[hd]
# Franja de las cejas: entre el párpado y la frente
q_ = hd & (B[:, 1] > 1.6715) & (B[:, 1] < 1.692) & (np.abs(B[:, 0]) < .060) & (np.abs(B[:, 0]) > .008) & (B[:, 2] > .09); zcara[q_] = ZC.index('zCejas')
print('PARTE zonas cara', {n: int((zcara[:NB] == i).sum()) for i, n in enumerate(ZC)})
print('PARTE zonas', {n: int((zona_[:NB] == i).sum()) for i, n in enumerate(ZD)})
# --- Archivos: un .bin por pieza y un índice .json
def u8(x): return (np.clip(x, 0, 1) * 255).round()
q = Bin(); q.add('base', B, 'f4'); q.add('uv', np.stack([uv[:, 0], 1 - uv[:, 1]], 1), 'f4'); q.add('mapa', pu[:, 0], 'u2'); q.add('tri', tri, 'u2'); q.add('aristas', E, 'u2')
q.add('color', u8(C[:NB]), 'u1'); q.add('pesos', u8(pesos), 'u1'); q.add('huesoI', hi, 'u1'); q.add('huesoW', hw, 'u1'); q.add('cabeza', u8(cabeza[:NB]), 'u1'); q.add('zona', zona_[:NB], 'u1'); q.add('zonaCara', zcara[:NB], 'u1')
esc = {}
for k, d in delta.items():
    i = np.nonzero(np.abs(d).max(1) > 2e-5)[0]; e = np.abs(d).max() / 32767; esc[k] = e; q.add(k + '#i', i, 'u2'); q.add(k + '#d', np.round(d[i] / e), 'i2')
open(f'{OUT}/cuerpo.bin', 'wb').write(q.b)
idx = {'cuerpo': {'archivo': 'cuerpo.bin', 'campos': q.i, 'escala': esc, 'controles': [k_['id'] for k_ in CTRL['controles']], 'articulaciones': [verts(h).tolist() for h in HUESOS], 'pose': POSE, 'huesos': HUESOS60, 'ojos': [ojx, ojy, ojz]}, 'piezas': {}}
for k, R in Z.items():
    idx['piezas'][k] = guardar(k, R, OUT)
    X = ajustar(R, B); print('PARTE', k, X.min(0).round(3), X.max(0).round(3))
json.dump(idx, open(f'{OUT}/indice.json', 'w'), separators=(',', ':'))
al = lambda X: np.ptp(X[:NB, 1])
print('PARTE alto', round(al(B), 3), {k: round(al(B + d) , 3) for k, d in delta.items() if np.ptp((B + d)[:NB, 1]) - np.ptp(B[:NB, 1]) not in (0,) and abs(np.ptp((B + d)[:NB, 1]) - np.ptp(B[:NB, 1])) > .01}, {k: round(float(np.abs(d).max()), 4) for k, d in delta.items()}, 'tri', len(tri), 'kB', len(open(f'{OUT}/cuerpo.bin', 'rb').read()) // 1024)
np.savez(f'{OUT}/../../node_modules/.f3.npz', B=B, Q=Q, tri=pu[tri, 0], N=N, liso=liso)
