"""Convierte piezas .mhclo al formato del juego. No necesita Blender.
Todas: lo llama exportar.py. Sueltas: python3 -I piezas.py <paquetes_makehuman> <salida> <id>[,<id>...]"""
import glob, json, os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
LISTA = json.load(open(f'{AQUI}/../../contenido/piezas.json'))
class Bin:
    def __init__(s): s.b = bytearray(); s.i = {}
    def add(s, n, a, t):
        a = np.ascontiguousarray(a, dtype=t)
        while len(s.b) % 4: s.b.append(0)
        s.i[n] = {'tipo': a.dtype.name, 'desde': len(s.b), 'largo': int(a.size)}; s.b += a.tobytes()
def malla_uv(caras):
    idx, par_, tri = {}, [], []
    for c in caras:
        q = []
        for k in c:
            if k not in idx: idx[k] = len(par_); par_.append(k)
            q.append(idx[k])
        for i in range(1, len(q) - 1): tri.append((q[0], q[i], q[i + 1]))
    return np.array(par_), np.array(tri)
def pieza(ruta):
    f = glob.glob(ruta, recursive=True); assert f, ruta
    R = {'esc': {}, 'v': []}; modo = 0
    for l in open(f[0], errors='replace'):
        p = l.split()
        if not p or p[0].startswith('#'): continue
        if p[0].endswith('_scale') and len(p) == 4: R['esc'][p[0][0]] = [int(p[1]), int(p[2]), float(p[3])]
        elif p[0] == 'obj_file': R['obj'] = os.path.join(os.path.dirname(f[0]), os.path.basename(' '.join(p[1:])))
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
def sin_forro(R, salida):
    """Saca las caras de adentro de un gorro, salvo las del borde: al separarse de la piel atravesarían a las de afuera."""
    i = json.load(open(f'{salida}/indice.json'))['cuerpo']; c = i['campos']['base']; v = np.frombuffer(open(f'{salida}/{i["archivo"]}', 'rb').read(), 'f4', c['largo'], c['desde']).reshape(-1, 3); a = R['a']; e = np.array([abs(v[R['esc'][q][0], j] - v[R['esc'][q][1], j]) / R['esc'][q][2] if q in R['esc'] else .1 for j, q in enumerate('xyz')])
    p = (v[a[:, :3].astype(int)] * a[:, 3:6, None]).sum(1) + a[:, 6:9] * e; o = np.array([0, p[:, 1].min(), np.median(p[:, 2])]); fuera = lambda q: (np.cross(p[q[1][0]] - p[q[0][0]], p[q[2][0]] - p[q[0][0]]) * (np.mean([p[x[0]] for x in q], 0) - o)).sum(); s = np.sign(sum(np.sign(fuera(q)) for q in R['c'])) or 1
    return [q for q in R['c'] if fuera(q) * s > 0 or min(p[x[0], 1] for x in q) < o[1] + .03]
def guardar(k, R, salida):
    """Escribe <id>.bin y devuelve su entrada del índice."""
    # `sacar`: rectángulo [x0, y0, x1, y1] del dibujo (de arriba a abajo) cuyas caras no se usan: capas repetidas que se atraviesan
    for x0, y0, x1, y1 in next((p.get('sacar', []) for p in LISTA if p['id'] == k), []): R['c'] = [c for c in R['c'] if not all(x0 <= R['uv'][q[1]][0] <= x1 and y0 <= 1 - R['uv'][q[1]][1] <= y1 for q in c)]
    if next((p.get('forro') for p in LISTA if p['id'] == k), None) is False: R['c'] = sin_forro(R, salida)
    pu, tr = malla_uv(R['c']); q = Bin(); a = R['a']
    if len(set(pu[:, 0])) < len(a): usa = np.unique(pu[:, 0]); n = np.zeros(len(a), int); n[usa] = np.arange(len(usa)); pu[:, 0] = n[pu[:, 0]]; a = a[usa]
    u = R['uv'][pu[:, 1]] if len(R['uv']) else np.zeros((len(pu), 2))
    q.add('ref', a[:, :3], 'u2'); q.add('w', a[:, 3:6], 'f4'); q.add('d', a[:, 6:9], 'f4'); q.add('uv', np.stack([u[:, 0], 1 - u[:, 1]], 1), 'f4'); q.add('mapa', pu[:, 0], 'u2'); q.add('tri', tr, 'u2')
    open(f'{salida}/{k}.bin', 'wb').write(q.b); print('PARTE', k, len(a), len(tr)); return {'archivo': f'{k}.bin', 'campos': q.i, 'escalas': R['esc'], **next(({'pies': p['pies']} for p in LISTA if p['id'] == k and 'pies' in p), {})}
if __name__ == '__main__':
    MH, OUT, ids = sys.argv[1:4]; idx = json.load(open(f'{OUT}/indice.json'))
    for p in LISTA:
        if p['id'] in ids.split(','): assert p['origen'] == 'comunidad'; idx['piezas'][p['id']] = guardar(p['id'], pieza(f'{MH}/**/{p["ruta"]}/*.mhclo'), OUT)
    json.dump(idx, open(f'{OUT}/indice.json', 'w'), separators=(',', ':'))
