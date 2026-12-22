"""Herramientas para las piezas modeladas por código (Fase 12): superficies hechas de vueltas alrededor del pie, la cabeza o el torso,
apoyadas en el cuerpo base y atadas a él con el mismo formato que las piezas de la comunidad. No necesita Blender."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../fase3'))
from piezas import Bin
NB = 13380
class Base:
    def __init__(s, f3):
        s.indice = json.load(open(f'{f3}/indice.json')); c = s.indice['cuerpo']; b = open(f'{f3}/{c["archivo"]}', 'rb').read()
        l = lambda n, t: np.frombuffer(b, t, c['campos'][n]['largo'], c['campos'][n]['desde'])
        s.v = l('base', 'f4').reshape(-1, 3).astype(float); m = l('mapa', 'u2'); s.tri = m[l('tri', 'u2')].reshape(-1, 3).astype(int); s.tri = s.tri[(s.tri < NB).all(1)]
        a, b_, c_ = (s.v[s.tri[:, k]] for k in range(3)); n = np.cross(b_ - a, c_ - a); s.n = np.zeros_like(s.v)
        for k in range(3): np.add.at(s.n, s.tri[:, k], n)
        s.n /= np.linalg.norm(s.n, axis=1)[:, None] + 1e-12; s.cen = (a + b_ + c_) / 3
def cerca(p, q):
    """Índice del punto de q más cercano a cada p."""
    r = np.empty(len(p), int)
    for i in range(0, len(p), 400): r[i:i + 400] = ((p[i:i + 400, None] - q[None]) ** 2).sum(-1).argmin(1)
    return r
def cascara(p):
    """Contorno convexo 2D, antihorario."""
    p = sorted(set(map(tuple, np.round(p, 6)))); 
    def media(p):
        h = []
        for q in p:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (q[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (q[0] - h[-2][0]) <= 0: h.pop()
            h.append(q)
        return h[:-1]
    return np.array(media(p) + media(p[::-1]))
def agrandar(h, e, m=180):
    """Contorno convexo separado `e` del original, con esquinas redondeadas."""
    a = np.linspace(0, 2 * np.pi, m, endpoint=False); d = np.stack([np.cos(a), np.sin(a)], 1); return h[(h @ d.T).argmax(0)] + d * e
def repartir(p, n, cerrado=False, t=None):
    """`n` puntos a distancias iguales sobre una línea."""
    if cerrado: p = np.vstack([p, p[:1]])
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.linspace(0, l[-1], n, endpoint=not cerrado) if t is None else t * l[-1]
    return np.stack([np.interp(t, l, p[:, k]) for k in range(p.shape[1])], 1)
def curva(L, t):
    """Pasa por todas las vueltas `L` (lista de N×3) con suavidad. `t` en vueltas."""
    L = np.array(L); i = np.clip(np.floor(t).astype(int), 0, len(L) - 2); u = (t - i)[:, None, None]; g = lambda k: L[np.clip(k, 0, len(L) - 1)]
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); a = np.where((i == 0)[:, None, None], 2 * b - c, a); d = np.where((i == len(L) - 2)[:, None, None], 2 * c - b, d)
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
def suavizar(P, veces, cerrado=True, fijas=()):
    for _ in range(veces):
        Q = P.copy(); r = np.roll(P, 1, 1) + np.roll(P, -1, 1) if cerrado else np.concatenate([2 * P[:, :1], P[:, :-2] + P[:, 2:], 2 * P[:, -1:]], 1)
        Q[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:] + r[1:-1]) * .125; Q[[0, -1]] = P[[0, -1]] * .6 + r[[0, -1]] * .2
        for f in fijas: Q[f] = P[f]
        P = Q
    return P
def sacar(P, H, N, e, veces=1):
    """Empuja hacia afuera de la horma lo que quede a menos de `e`."""
    s = P.shape; P = P.reshape(-1, 3).copy()
    for _ in range(veces): i = cerca(P, H); h = ((P - H[i]) * N[i]).sum(1); P += N[i] * np.clip(e - h, 0, .04)[:, None]
    return P.reshape(s)
def pegar(P, H, N, e):
    s = P.shape; P = P.reshape(-1, 3); i = cerca(P, H); h = ((P - H[i]) * N[i]).sum(1); return (P + N[i] * (e - h)[:, None]).reshape(s)
class Malla:
    def __init__(s): s.p, s.uv, s.t, s.tubos = [], [], [], set(); s.n = 0
    def grilla(s, P, caja, cerrado=True, vuelta=False):
        """Filas × columnas. `caja`: x0, y0, x1, y1 del dibujo. `vuelta`: da vuelta las caras."""
        f, c = P.shape[:2]; 
        if cerrado: P = np.concatenate([P, P[:, :1]], 1); c += 1
        x0, y0, x1, y1 = caja; u, v = np.meshgrid(np.linspace(x0, x1, c), np.linspace(y0, y1, f)); i = np.arange(f * c).reshape(f, c) + s.n
        a, b, d, e = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); t = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, e], 1)]); s.sumar(P.reshape(-1, 3), np.stack([u, v], -1).reshape(-1, 2), t[:, ::-1] if vuelta else t)
    def sumar(s, p, uv, t): s.p.append(p); s.uv.append(uv); s.t.append(t); s.n += len(p)
    def tapa(s, vuelta, caja, abajo):
        """Cierra una vuelta con anillos hacia su eje, para que no quede un abanico de puntas."""
        n = len(vuelta); eje = (vuelta + np.roll(vuelta[::-1], 1, 0)) / 2; P = np.array([vuelta * (1 - k) + eje * k for k in (0, .35, .7, 1)]); s.grilla(P, caja, True, abajo)
    def cinta(s, linea, afuera, ancho, grosor, caja, puntas=True):
        """Tira con espesor a lo largo de `linea`; `afuera` es hacia dónde mira."""
        t = np.gradient(linea, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12; l = np.cross(afuera, t); l /= np.linalg.norm(l, axis=1)[:, None] + 1e-12; a = (np.zeros(len(linea)) + ancho)[:, None] / 2; g = afuera * grosor
        P = np.stack([linea - l * a, linea - l * a + g * .7, linea - l * a * .8 + g, linea + l * a * .8 + g, linea + l * a + g * .7, linea + l * a], 0); s.grilla(P, caja, False)
    def tubo(s, linea, r, caja, m=6, cerrado=False):
        t = np.roll(linea, -1, 0) - np.roll(linea, 1, 0) if cerrado else np.gradient(linea, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12; w = np.array([.13, .97, .21]); a = np.cross(t, w); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(t, a); r = (np.zeros(len(linea)) + r)[:, None]
        P = np.array([linea + r * (a * np.cos(x) + b * np.sin(x)) for x in np.linspace(0, 2 * np.pi, m, endpoint=False)]).transpose(1, 0, 2); s.tubos.add(len(s.p)); s.grilla(P, caja, True); p, q = s.p[-1], s.t[-1] - (s.n - len(s.p[-1])); e = np.repeat(P.mean(1), m + 1, 0); c = p[q]; n_ = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
        if (n_ * (c - e[q]).mean(1)).sum() < 0: s.t[-1] = s.t[-1][:, ::-1]
    def orientar(s, B):
        """Cada parte mira hacia afuera del cuerpo; la planta de abajo mira al piso y la plantilla, al pie."""
        n0 = 0
        for i, (p, uv, t) in enumerate(zip(s.p, s.uv, s.t)):
            c = p[t - n0]; n0 += len(p); n = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); m = c.mean(1); u, y = uv[:, 0].max(), uv[:, 1].min()
            if i in s.tubos: continue
            if p[:, 1].max() < .2 and y > .91: q = n[:, 1].sum() * (1 if uv[:, 0].min() > .5 else -1)
            else: q = (n * (m - B.v[:NB][cerca(m, B.v[:NB])])).sum()
            if q < 0: s.t[i] = t[:, ::-1]
    def espejar(s):
        n = s.n; s.p += [p * [-1, 1, 1] for p in s.p]; s.uv += list(s.uv); s.t += [t[:, ::-1] + n for t in s.t]; s.tubos |= {i + len(s.p) // 2 for i in s.tubos}; s.n *= 2
    def juntar(s): return np.vstack(s.p), np.vstack(s.uv), np.vstack(s.t)
def guardar(B, ident, M, f3, escalas_de, zona=None, extra=None):
    """Ata cada punto al triángulo de piel más cercano y escribe <ident>.bin en el formato del juego. `zona`: qué piel puede usar."""
    M.orientar(B); p, uv, t = M.juntar(); clave = np.round(p, 5); u, i0, mapa = np.unique(clave, axis=0, return_index=True, return_inverse=True); mapa = mapa.ravel(); p = p[i0]; q = mapa[t]; ok = (q[:, 0] != q[:, 1]) & (q[:, 1] != q[:, 2]) & (q[:, 0] != q[:, 2]); t = t[ok]
    T = np.flatnonzero(zona(B.cen)) if zona else np.arange(len(B.tri)); k = T[cerca(p, B.cen[T])]; R = B.tri[k]; a, b, c = (B.v[R[:, j]] for j in range(3)); e1, e2, r = b - a, c - a, p - a
    d11, d12, d22, r1, r2 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1), (r * e1).sum(1), (r * e2).sum(1); D = d11 * d22 - d12 ** 2; y = (d22 * r1 - d12 * r2) / D; z = (d11 * r2 - d12 * r1) / D; w = np.clip(np.stack([1 - y - z, y, z], 1), 0, 1); w /= w.sum(1)[:, None]
    E = B.indice['piezas'][escalas_de]['escalas']; s = np.array([abs(B.v[E[e][0], j] - B.v[E[e][1], j]) / E[e][2] if e in E else .1 for j, e in enumerate('xyz')]); d = (p - (w[..., None] * B.v[R]).sum(1)) / s
    x = Bin(); x.add('ref', R, 'u2'); x.add('w', w, 'f4'); x.add('d', d, 'f4'); x.add('uv', uv, 'f4'); x.add('mapa', mapa, 'u2'); x.add('tri', t, 'u2'); open(f'{f3}/{ident}.bin', 'wb').write(x.b)
    B.indice['piezas'][ident] = {'archivo': f'{ident}.bin', 'campos': x.i, 'escalas': E, **(extra or {})}; print('PROPIA', ident, len(p), 'puntos', len(t), 'triángulos', p.min(0).round(3), p.max(0).round(3)); return p, mapa[t]
