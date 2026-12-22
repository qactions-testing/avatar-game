"""Accesorios propios de cabeza y espalda: gorra, piluso, boina, capelina, mochila y auriculares. Uso: python3 accesorios.py <public/f3> [id,id]"""
import os, sys
import numpy as np
from taller import *
from taller import cascara, agrandar, repartir
F3 = sys.argv[1]; SOLO = sys.argv[2].split(',') if len(sys.argv) > 2 else None; B = Base(F3); v, nv = B.v[:NB], B.n[:NB]
CAB = v[v[:, 1] > 1.55]; TOPE = CAB[:, 1].max(); EJE = np.array([0, 0, (CAB[CAB[:, 1] > 1.7][:, 2].min() + CAB[CAB[:, 1] > 1.7][:, 2].max()) / 2]); N = 48
FI = np.linspace(0, 2 * np.pi, N, endpoint=False); SX, SZ = np.sin(FI), -np.cos(FI); AD = (1 - np.cos(FI)) / 2   # 0 en la nuca, 1 en la frente
_t = v[B.tri]; _t = _t[(_t[..., 1] > 1.6).all(1)]; D_ = np.vstack([_t[:, 0] * i + _t[:, 1] * j + _t[:, 2] * (1 - i - j) for i in np.arange(0, 1.01, .25) for j in np.arange(0, 1.01 - i, .25)])
D_ = D_[~((abs(D_[:, 0]) > .072) & (D_[:, 1] < 1.70))]   # sin orejas
def radio(y, z0=EJE[2]):
    """Radio del cráneo a la altura y, hacia cada una de las N direcciones."""
    k = D_[abs(D_[:, 1] - y) < .006][:, [0, 2]]; k = repartir(agrandar(cascara(k), 0), 720, True) - [0, z0]; a = np.arctan2(k[:, 0], -k[:, 1]) % (2 * np.pi); o = a.argsort(); return np.interp(FI, np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(np.hypot(*k.T)[o], 3))
YS = np.arange(1.655, TOPE - .004, .005); RS = np.array([radio(y) for y in YS])
def en(y, e): return np.array([np.interp(yy, YS, RS[:, i]) for i, yy in enumerate(np.zeros(N) + y)]) + e
aro = lambda r, y, c=(0, 0): np.stack([SX * r + c[0], np.zeros(N) + y, SZ * r + EJE[2] + c[1]], 1)
cr = v[(v[:, 1] > 1.66)]; CN = nv[(v[:, 1] > 1.66)]; m = ~((abs(cr[:, 0]) > .072) & (cr[:, 1] < 1.70)); cr, CN = cr[m], CN[m]
def copa(borde, r0, tope, forma=.62, filas=14, e=.004, centro=(0, 0), chato=1.):
    """Casquete del borde al tope. `forma`: menor, más cuadrado. `chato`: menor de 1 deja una tapa plana."""
    P = []
    for t in np.linspace(0, 1, filas):
        a = t * np.pi / 2; r = r0 * np.maximum(np.cos(a), 1e-9) ** forma; y = borde + (tope - borde) * np.sin(a) ** chato; P.append(aro(r, y, (centro[0] * t, centro[1] * t)))
    P = np.array(P); P = suavizar(sacar(P, cr, CN, e), 2, fijas=(0,)); P = sacar(P, cr, CN, e * .8); P[-1] = P[-1].mean(0); return P
def terminar(ident, A, ref='beanie', zona=lambda c: (c[:, 1] > 1.67) & (abs(c[:, 0]) < .078)): return guardar(B, ident, A, F3, ref, zona)
def ala(A, dentro, fuera, caja, grosor=.0016, filas=7, curva_=0.):
    """Ala o visera entre dos vueltas (o arcos), con cara de arriba y de abajo."""
    c = len(dentro) == N; t = np.linspace(0, 1, filas)[:, None, None]; P = dentro * (1 - t) + fuera * t; P[..., 1] += curva_ * np.sin(t[..., 0] * np.pi); Q = P - [0, grosor, 0]; x0, y0, x1, y1 = caja; m = (y0 + y1) / 2; A.grilla(np.concatenate([P, Q[::-1]]), (x0, y0, x1, y1), c, True)
BORDE_G = 1.690 + .022 * AD ** 1.5
def gorra():
    A = Malla(); b = BORDE_G; r = en(b, .0055); P = copa(b, r, TOPE + .012, .50); A.grilla(P, (0, .60, 1, .02)); 
    P0 = P[0]; A.grilla(np.array([P0, P0 * [1, 1, 1] + np.stack([-SX, 0 * SX, -SZ], 1) * .002 + [0, .012, 0]]), (0, .62, 1, .66), True, True)
    k = np.arange(N // 2 - 9, N // 2 + 10); a = np.linspace(-1, 1, len(k)); d = P0[k]; f = d + np.stack([a * .004, -(.014 + .020 * a ** 2) * (1 - abs(a) ** 5), .074 * (1 - abs(a) ** 2.6)], 1); d = d + [0, .001, -.001]; ala(A, d, f, (0, .70, 1, .98), .002, 8, .006)
    t = np.linspace(0, 2 * np.pi, 11)[:-1]; tb = P[-1][0]; A.grilla(np.array([tb + np.stack([np.sin(t) * x, 0 * t + y, np.cos(t) * x], 1) for x, y in ((.0065, -.002), (.0065, .0015), (.004, .0035), (0, .004))]), (.45, .005, .55, .015), True); return terminar('gorra', A)
def piluso():
    A = Malla(); b = 1.694 + .008 * AD; r = en(b, .007); P = copa(b, r * 1.02, TOPE + .012, .22, chato=1.1); A.grilla(P, (0, .58, 1, .02)); f = aro(r + .050, b - .034); ala(A, P[0], f, (0, .62, 1, .98), .0016, 7, .004); return terminar('piluso', A)
def capelina():
    A = Malla(); b = 1.698 + .008 * AD; r = en(b, .007); P = copa(b, r, TOPE + .020, .42); A.grilla(P, (0, .58, 1, .02)); on = .006 * np.sin(FI * 5 + .6) + .004 * np.sin(FI * 3); f = aro(r + .115, b - .030 - .012 * np.sin(FI) ** 2 + on); ala(A, P[0], f, (0, .62, 1, .98), .0016, 10, .010); return terminar('capelina', A)
def boina():
    A = Malla(); b = 1.700 + .012 * AD; r = en(b, .005); g = r * 1.0 + .030; c = (.022, -.006); L = [aro(r, b), aro(r, b + .010), aro(r + .016, b + .020, (c[0] * .5, c[1] * .5)), aro(g, b + .036 - .012 * SX, c), aro(g * .82, b + .058 - .012 * SX, c), aro(g * .42, TOPE + .014, c), aro(g * 0, TOPE + .015, c)]
    P = curva(L, np.linspace(0, 6, 22)); P = suavizar(sacar(P, cr, CN, .004), 3, fijas=(0, 1)); P = sacar(P, cr, CN, .0035); P[-1] = P[-1].mean(0); A.grilla(P, (0, .70, 1, .02)); t = P[-1][0]; A.tubo(t + np.array([[0, -.002, 0], [.001, .005, 0], [.003, .012, .001], [.004, .014, .001]]), .0017, (.4, .74, .6, .78)); return terminar('boina', A)
def mochila():
    A = Malla(); esp = v[(v[:, 1] > 1.0) & (v[:, 1] < 1.5) & (abs(v[:, 0]) < .17)]; en_ = nv[(v[:, 1] > 1.0) & (v[:, 1] < 1.5) & (abs(v[:, 0]) < .17)]
    atras = lambda y: esp[(abs(esp[:, 1] - y) < .02) & (abs(esp[:, 0]) < .1)][:, 2].min(); a = np.linspace(0, 2 * np.pi, 40, endpoint=False); se = lambda x: np.sign(x) * abs(x) ** .45
    zz = np.array([atras(y) for y in np.arange(1.06, 1.45, .03)]); Z = lambda y: np.interp(y, np.arange(1.06, 1.45, .03), zz) - .004
    def caja_(ys, anchos, fondos, z0, c):
        P = np.array([np.stack([se(np.sin(a)) * w / 2, np.full(40, y), z - f / 2 - se(np.cos(a)) * f / 2 * -1], 1) for y, w, f, z in zip(ys, anchos, fondos, z0)]); A.grilla(P, c, True); return P
    ys = np.array([1.068, 1.07, 1.085, 1.12, 1.20, 1.30, 1.37, 1.41, 1.428, 1.431]); w = np.array([0, .20, .255, .270, .272, .265, .245, .200, .120, 0]); f = np.array([0, .080, .112, .125, .125, .118, .100, .075, .045, 0]); z = np.array([Z(min(y, 1.40)) for y in ys]); z = z.min() * .5 + z * .5; cz = z - .125 / 2; z = cz + f / 2; P = caja_(ys, w, f, z, (0, .60, 1, .02))
    ys2 = np.array([1.085, 1.087, 1.10, 1.18, 1.235, 1.25, 1.252]); f2 = np.array([0, .03, .045, .050, .042, .025, 0]); w2 = np.array([0, .16, .19, .20, .19, .16, 0]); caja_(ys2, w2, f2, np.interp(ys2, ys, cz) - .058, (0, .80, 1, .62))
    for s in (1, -1):
        t = np.array([[.070, 1.415, Z(1.40) - .012], [.082, 1.46, -.055], [.092, 1.468, -.005], [.102, 1.42, .052], [.108, 1.34, .085], [.122, 1.25, .070], [.146, 1.17, .020], [.140, 1.115, -.045], [.118, 1.092, cz[2] + .02]]) * [s, 1, 1]
        l = curva([t[None][0][i:i + 1] for i in range(9)], np.linspace(0, 8, 34))[:, 0]; todo, tn = v[(v[:, 1] > 1.0) & (v[:, 1] < 1.56) & (abs(v[:, 0]) < .19)], nv[(v[:, 1] > 1.0) & (v[:, 1] < 1.56) & (abs(v[:, 0]) < .19)]; i = slice(4, 30); l[i] = pegar(l[i][None], todo, tn, .004)[0]
        for _ in range(4): l[1:-1] = l[1:-1] * .5 + (l[:-2] + l[2:]) * .25
        l[i] = sacar(l[i][None], todo, tn, .007)[0]; l[1:-1] = l[1:-1] * .5 + (l[:-2] + l[2:]) * .25; n = tn[cerca(l, todo)]; 
        for _ in range(4): n[1:-1] = n[1:-1] * .5 + (n[:-2] + n[2:]) * .25
        n /= np.linalg.norm(n, axis=1)[:, None]; an = np.interp(np.linspace(0, 1, 34), [0, .08, .55, .7, 1], [.030, .045, .042, .022, .018]); A.cinta(l, n, an, .007, (.02 if s > 0 else .52, .84, .48 if s > 0 else .98, .92)); A.p[-1] = sacar(A.p[-1], todo, tn, .0015)
    t = np.linspace(0, np.pi, 9); A.tubo(np.stack([-np.cos(t) * .03, 1.418 + np.sin(t) * .03, np.full(9, cz[7] + .015)], 1), .004, (0, .95, 1, .98)); return terminar('mochila', A, 'musculosa', lambda c: (c[:, 1] > 1.0) & (c[:, 1] < 1.56) & (abs(c[:, 0]) < .19))
def auriculares():
    """Vincha con dos copas acolchadas sobre las orejas."""
    A = Malla(); o = v[(abs(v[:, 1] - 1.655) < .035) & (v[:, 0] > .068) & (abs(v[:, 2] - .03) < .06)]; oy, oz = 1.648, o[:, 2].mean(); ox = o[:, 0].max(); a = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    def disco(x, ry, rz): return np.stack([np.full(28, x), oy + np.sin(a) * ry, oz + np.cos(a) * rz], 1)
    A.grilla(curva([disco(ox - .016, .026, .019), disco(ox - .014, .036, .029), disco(ox - .004, .038, .031), disco(ox + .001, .034, .027)], np.linspace(0, 3, 10)), (0, .60, 1, .74), True, True)
    A.grilla(curva([disco(ox - .001, .033, .026), disco(ox + .003, .034, .027), disco(ox + .012, .031, .024), disco(ox + .017, .022, .017), disco(ox + .018, .0, .0)], np.linspace(0, 4, 14)), (0, .40, 1, .56), True, True)
    A.tubo(np.array([[ox + .006, oy + .024, oz], [ox + .008, oy + .040, oz], [ox + .006, oy + .062, oz - .001]]), .0042, (0, .30, .4, .36), 8); A.espejar()
    t = np.linspace(-1, 1, 41) * (np.pi / 2); y1 = oy + .058; al = TOPE + .012 - y1; x = np.sin(t) * (ox + .006); y = y1 + np.maximum(np.cos(t), 0) ** .8 * al; l = np.stack([x, y, np.full(41, oz)], 1); l = repartir(l, 41); n = np.gradient(l, axis=0); n = np.stack([-n[:, 1], n[:, 0], 0 * n[:, 0]], 1); n /= np.linalg.norm(n, axis=1)[:, None]
    A.cinta(l, n, np.interp(abs(t), [0, 1, np.pi / 2], [.026, .022, .012]), .006, (0, .02, 1, .20)); return terminar('auriculares', A)
if __name__ == '__main__':
    for f in (gorra, piluso, capelina, boina, mochila, auriculares):
        if not SOLO or f.__name__ in SOLO:
            p, t = f(); w = os.environ.get('VER')
            if w: p.astype('f4').tofile(f'{w}/{f.__name__}.pos'); t.astype('u4').tofile(f'{w}/{f.__name__}.tri')
    json.dump(B.indice, open(f'{F3}/indice.json', 'w'), separators=(',', ':'))
