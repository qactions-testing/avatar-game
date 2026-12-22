"""Taller de escenografía: formas simples, luz calculada en cada vértice y salida compacta.
En Blender: x a la derecha, y hacia el fondo, z hacia arriba; el personaje está en el origen y mira hacia -y.
Las formas son propias; no se copia ninguna escena, marca ni ilustración."""
import math, os, random, struct
import bpy
from mathutils import Vector as V, Matrix, Euler
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

LETRA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2')
def rgb(c):
    if isinstance(c, str): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(c)
def mez(a, b, t): a, b = rgb(a), rgb(b); return tuple(x + (y - x) * t for x, y in zip(a, b))
def osc(c, k): return tuple(min(1, x * k) for x in rgb(c))

class Escena:
    def __init__(s, semilla=1): s.caras = []; s.r = random.Random(semilla); s.focos = []; s.finas = set(); s.fino = .55; s._m = [Matrix()]
    # ----- Transformaciones anidadas
    def en(s, x=0, y=0, z=0, giro=0, k=1, inc=0, lado=0):
        s._m.append(s._m[-1] @ Matrix.Translation((x, y, z)) @ Euler((math.radians(inc), math.radians(lado), math.radians(giro))).to_matrix().to_4x4() @ Matrix.Scale(k, 4)); return s
    def __enter__(s): return s
    def __exit__(s, *a): s._m.pop()
    def alrededor(s, n, r, desde=0, hasta=360):
        """Gira alrededor del personaje. Lo que se arma en y > 0 mira hacia el centro."""
        for i in range(n):
            with s.en(giro=desde + (hasta - desde) * i / n): yield i
    # ----- Caras
    def cara(s, p, c, luz=0, n=None, doble=False, parte=True):
        """`c`: color, función del punto, o un color por vértice. `luz`: cuánto brilla por sí misma."""
        m = s._m[-1]; q = [m @ V(x) for x in p]; R = m.to_3x3(); nn = [(R @ V(x)).normalized() for x in n] if n else None
        s.caras.append([q, c, luz, nn, parte, [V(x) for x in p] if callable(c) else None])
        if doble: s.caras.append([q[::-1], c if not isinstance(c, list) else c[::-1], luz, [-x for x in nn[::-1]] if nn else None, parte, [V(x) for x in p][::-1] if callable(c) else None])
    def caja(s, x, y, z, a, b, h, c, luz=0, b_=0, base=False, techo=None):
        """Caja apoyada en z, centrada en x e y. `b_`: bisel."""
        a, b = a / 2, b / 2; e = min(b_, a * .9, b * .9, h * .45); O = [(-a, -b), (a, -b), (a, b), (-a, b)]
        if e <= 0:
            A = [(x + i, y + j, z) for i, j in O]; B = [(x + i, y + j, z + h) for i, j in O]
            for i in range(4): k = (i + 1) % 4; s.cara([A[i], A[k], B[k], B[i]], c, luz)
            s.cara(B, techo or c, luz)
            if base: s.cara(A[::-1], c, luz)
            return
        o = [(-a + e, -b), (a - e, -b), (a, -b + e), (a, b - e), (a - e, b), (-a + e, b), (-a, b - e), (-a, -b + e)]; I = [(max(-a + e, min(a - e, i)), max(-b + e, min(b - e, j))) for i, j in o]
        def anillo(P, q): return [(x + i, y + j, q) for i, j in P]
        L = [anillo(I, z), anillo(o, z + e), anillo(o, z + h - e), anillo(I, z + h)] if base else [anillo(o, z), anillo(o, z + h - e), anillo(I, z + h)]
        for A, B in zip(L, L[1:]):
            for i in range(8): k = (i + 1) % 8; s.cara([A[i], A[k], B[k], B[i]], c, luz)
        s.cara(L[-1], techo or c, luz)
        if base: s.cara(L[0][::-1], c, luz)
    def torno(s, x, y, perfil, c, n=16, luz=0, cierra=True, liso=True):
        """Revoluciona un perfil de pares (radio, altura), de abajo hacia arriba."""
        def P(i, r, z): g = 2 * math.pi * i / n; return (x + r * math.cos(g), y + r * math.sin(g), z)
        for k, ((r0, z0), (r1, z1)) in enumerate(zip(perfil, perfil[1:])):
            col = c[k] if isinstance(c, list) else c; dz, dr = z1 - z0, r1 - r0
            for i in range(n):
                N = [(math.cos(g) * dz, math.sin(g) * dz, -dr) for g in (2 * math.pi * i / n, 2 * math.pi * (i + 1) / n)]
                q = [P(i, r0, z0), P(i + 1, r0, z0), P(i + 1, r1, z1), P(i, r1, z1)]; nn = [N[0], N[1], N[1], N[0]]
                if r0 < 1e-5: q, nn = q[1:], nn[1:]
                elif r1 < 1e-5: q, nn = q[:3], nn[:3]
                s.cara(q, col, luz, nn if liso else None)
        if cierra and perfil[-1][0] > 1e-5: s.cara([P(i, *perfil[-1]) for i in range(n)], c[-1] if isinstance(c, list) else c, luz, parte=False)
    def cil(s, x, y, z, r, h, c, n=16, r2=None, luz=0): s.torno(x, y, [(r, z), (r if r2 is None else r2, z + h)], c, n, luz)
    def bola(s, x, y, z, r, c, n=12, luz=0, ach=1, desde=-1, gx=1, gy=1):
        m = max(4, n // 2); A = [max(desde, -1) * math.pi / 2 + (1 - max(desde, -1)) * math.pi / 2 * i / m for i in range(m + 1)]
        def P(i, a): g = 2 * math.pi * i / n; u = (math.cos(g) * math.cos(a), math.sin(g) * math.cos(a), math.sin(a)); return (x + u[0] * r * gx, y + u[1] * r * gy, z + u[2] * r * ach), (u[0] / gx, u[1] / gy, u[2] / ach)
        for a, b in zip(A, A[1:]):
            for i in range(n):
                q = [P(i, a), P(i + 1, a), P(i + 1, b), P(i, b)]
                if math.cos(a) < 1e-4: q = q[1:]
                elif math.cos(b) < 1e-4: q = q[:3]
                s.cara([k[0] for k in q], c, luz, [k[1] for k in q], parte=False)
    def bulto(s, x, y, z, r, c, luz=0, ach=.8, n=11, ruido=.16):
        """Masa redondeada e irregular, para copas, arbustos, nubes y rocas."""
        f = [s.r.uniform(0, 6.3) for _ in range(6)]; m = 7
        def P(i, j):
            g, a = 2 * math.pi * (i % n) / n, -math.pi / 2 + math.pi * j / m; u = V((math.cos(g) * math.cos(a), math.sin(g) * math.cos(a), math.sin(a))); k = 1 + ruido * (math.sin(u.x * 3.1 + f[0]) + math.sin(u.y * 3.7 + f[1]) + math.sin(u.z * 3.3 + f[2]) + .6 * math.sin(u.x * 6 + u.z * 5 + f[3])) / 2; return (x + u.x * r * k, y + u.y * r * k, z + u.z * r * k * ach), tuple(u)
        for j in range(m):
            for i in range(n):
                q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; q = q[1:] if j == 0 else q[:3] if j == m - 1 else q; s.cara([k[0] for k in q], c, luz, [k[1] for k in q], parte=False)
    def tubo(s, P, r, c, n=8, luz=0, cierra=False):
        P = [V(p) for p in P]; N = len(P); R = r if isinstance(r, (list, tuple)) else [r] * N; A = []; ref = V((0, 0, 1)) if abs((P[1] - P[0]).normalized().z) < .9 else V((1, 0, 0))
        for i in range(N):
            t = ((P[(i + 1) % N] - P[i - 1]) if cierra else P[min(N - 1, i + 1)] - P[max(0, i - 1)]).normalized(); u = (ref - t * ref.dot(t)).normalized(); w = t.cross(u); ref = u
            A.append([(P[i] + (u * math.cos(g) + w * math.sin(g)) * R[i], u * math.cos(g) + w * math.sin(g)) for g in (2 * math.pi * k / n for k in range(n))])
        for i in range(N if cierra else N - 1):
            a, b = A[i], A[(i + 1) % N]
            for k in range(n): q = [a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]]; s.cara([e[0] for e in q], c, luz, [e[1] for e in q], parte=False)
        if not cierra: s.cara([e[0] for e in A[0]][::-1], c, luz, parte=False); s.cara([e[0] for e in A[-1]], c, luz, parte=False)
    def aro(s, x, y, z, R, r, c, n=24, m=8, luz=0, eje='z', desde=0, hasta=360):
        K = [math.radians(desde + (hasta - desde) * i / n) for i in range(n + (hasta - desde < 360))]; f = {'z': lambda g: (x + R * math.cos(g), y + R * math.sin(g), z), 'y': lambda g: (x + R * math.cos(g), y, z + R * math.sin(g)), 'x': lambda g: (x, y + R * math.cos(g), z + R * math.sin(g))}[eje]; s.tubo([f(g) for g in K], r, c, m, luz, hasta - desde >= 360)
    def placa(s, P, y, e, c, luz=0, canto=None):
        """Figura plana vertical (pares x, z, en sentido antihorario vista de frente) de espesor `e`, con el frente en `y`."""
        T = [(a, y, b) for a, b in P]; ini = len(s.caras)
        for t in tessellate_polygon([[V(p) for p in T]]):
            q = [V(T[i]) for i in t]; q = q if (q[1] - q[0]).cross(q[2] - q[0]).y < 0 else q[::-1]; s.cara(q, c, luz, parte=False)
        for (a, b), (d, f) in zip(P, P[1:] + P[:1]): s.cara([(a, y + e, b), (d, y + e, f), (d, y, f), (a, y, b)][::-1], canto or c, luz if canto is None else 0, parte=False)
        if e <= .06 and max(a for a, _ in P) - min(a for a, _ in P) < 1.2: s.finas.update(id(f[0]) for f in s.caras[ini:])
    def texto(s, t, x, y, z, alto, c, luz=0, e=.03):
        """Letras de Fredoka (OFL), la misma tipografía del juego."""
        k = bpy.data.curves.new('t', 'FONT'); k.font = bpy.data.fonts.load(LETRA, check_existing=True); k.offset = .012; k.body = t; k.align_x = 'CENTER'; k.size = alto * 1.4; k.extrude = e / 2; k.resolution_u = 2; o = bpy.data.objects.new('t', k); bpy.context.scene.collection.objects.link(o); d = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(d).to_mesh()
        for p in m.polygons:
            q = [m.vertices[i].co for i in p.vertices]
            if p.normal.z > -.9: s.cara([(x + v.x, y - v.z, z + v.y) for v in q], c, luz, parte=False)
        bpy.data.objects.remove(o)
    # ----- Superficies grandes
    def suelo(s, c, R=60, paso=.5, z=0, cerca=7, borde=None, nitido=True):
        """Piso hasta el horizonte: fino cerca del personaje y cada vez más grueso lejos. `borde` lo corta en un rectángulo (x0, x1, y0, y1)."""
        K = [i * paso for i in range(int(cerca / paso) + 1)]
        while K[-1] < R: K.append(K[-1] * 1.35)
        X = [-k for k in K[:0:-1]] + K; Y = X
        if borde: X = sorted({max(borde[0], min(borde[1], x)) for x in X}); Y = sorted({max(borde[2], min(borde[3], y)) for y in Y})
        for a, b in zip(X, X[1:]):
            for d, e in zip(Y, Y[1:]):
                k = c
                if callable(c):  # dibujo del piso: color entero por cuadro; degradé: por vértice
                    Q = [rgb(c(V(q))) for q in ((a, d, z), (b, d, z), (b, e, z), (a, e, z))]; k = Q if nitido is False else c(V(((a + b) / 2, (d + e) / 2, z)))
                s.cara([(a, d, z), (b, d, z), (b, e, z), (a, e, z)], k, parte=False)
    def panio(s, x0, x1, z0, z1, y, c, nx=8, nz=6, luz=0):
        """Pared mirando al centro (hacia -y), partida para que la luz se vea."""
        for i in range(nx):
            for j in range(nz): a, b = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx; d, e = z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz; s.cara([(a, y, d), (b, y, d), (b, y, e), (a, y, e)], c, luz, parte=False)
    def cuarto(s, a, b, h, pared, piso, techo='#fbf7f2', zocalo=None, paso=.5, quitar=()):
        """Habitación de a×b. Las paredes solo se ven desde adentro. `pared`: un color o cuatro (fondo, derecha, frente, izquierda)."""
        P = pared if isinstance(pared, list) else [pared] * 4; s.suelo(piso, paso=paso, borde=(-a / 2, a / 2, -b / 2, b / 2), cerca=max(a, b) / 2 + 1)
        for i in range(4):
            w, d = (a, b) if i % 2 == 0 else (b, a)
            if i in quitar: continue
            with s.en(giro=-90 * i):
                s.panio(-w / 2, w / 2, 0, h, d / 2, P[i], max(4, round(w / .7)), max(3, round(h / .6)))
                if zocalo: s.caja(0, d / 2 - .02, 0, w, .04, .12, zocalo)
        if techo:
            n, m = max(3, round(a / 1.2)), max(3, round(b / 1.2))
            for i in range(n):
                for j in range(m): x0, x1, y0, y1 = -a / 2 + a * i / n, -a / 2 + a * (i + 1) / n, -b / 2 + b * j / m, -b / 2 + b * (j + 1) / m; s.cara([(x0, y0, h), (x0, y1, h), (x1, y1, h), (x1, y0, h)], techo, parte=False)
    def lados(s, a, b):
        """Recorre las cuatro paredes: dentro de cada una, y = distancia a la pared, x a lo largo."""
        for i in range(4):
            w, d = (a, b) if i % 2 == 0 else (b, a)
            with s.en(giro=-90 * i): yield i, w, d / 2
    def foco(s, x, y, z, c, fuerza=1.0, alcance=4.0): s.focos.append((s._m[-1] @ V((x, y, z)), rgb(c), fuerza, alcance))
    # ----- Cosas que se repiten
    def nube(s, x, y, z, k, c='#ffffff'):
        for i in range(5): t = i / 2 - 1; s.bulto(x + t * k * 1.5, y + s.r.uniform(-.2, .2) * k, z + (1 - abs(t)) * k * .35, k * (1.0 - abs(t) * .45) * s.r.uniform(.85, 1.1), c, .72, .55, 12, .12)
    def cielo_nubes(s, n=9, r=48, z=(9, 20), k=(2.5, 5), c='#ffffff'):
        for i in range(n):
            with s.en(giro=360 * i / n + s.r.uniform(-14, 14)): s.nube(0, r, s.r.uniform(*z), s.r.uniform(*k), c)
    def palmera(s, x, y, h=5, c='#3f8a45', giro=None, hojas=11, k=1.0):
        g = s.r.uniform(0, 360) if giro is None else giro
        with s.en(x, y, 0, g):
            P = [(.55 * h / 5 * (t / 7) ** 2 * k, 0, h * t / 7) for t in range(8)]; s.tubo(P, [.17 - .012 * i for i in range(8)], '#a07a55', 9)
            for i in range(1, 15): t = i / 15; s.aro(.55 * h / 5 * t * t * k, 0, h * t, .168 - .085 * t, .02, '#7d5c40', 9, 4)
            T = V(P[-1]); [s.bola(T.x + .13 * math.cos(q), .13 * math.sin(q), h - .14, .1, '#6b4a2c', 8) for q in (0, 2.1, 4.2)]
            for i in range(hojas):
                a = 2 * math.pi * i / hojas + s.r.uniform(-.15, .15); L = s.r.uniform(1.7, 2.15) * k; sube = s.r.uniform(.25, .95); D = V((math.cos(a), math.sin(a), 0)); W = V((-math.sin(a), math.cos(a), 0)); n = 9; tono = s.r.uniform(.85, 1.18)
                E = [T + D * L * t * (1 - .12 * t) + V((0, 0, L * (sube * t - (.75 + sube * .55) * t * t))) for t in (q / n for q in range(n + 1))]
                for q in range(n):
                    t = (q + .5) / n; an = .30 * k * math.sin(math.pi * min(1, t * 1.05 + .10)) ** .7 + .02; A, B = E[q], E[q + 1]
                    for l in (1, -1): s.cara([A, B, B + W * l * an + (B - A) * .55 + V((0, 0, -an * .5)), A + W * l * an * .92 + (B - A) * .42 + V((0, 0, -an * .5))][::l], mez(osc(c, tono), '#b7cf5a', t * .3), 0, doble=True, parte=False)
    def arbol(s, x, y, h=4, c='#4f9a4a', tronco='#7a5a41', copa=1.0, n=7):
        s.tubo([(x, y, 0), (x + .05, y, h * .3), (x - .03, y + .03, h * .62)], [.17 * h / 4, .12 * h / 4, .07 * h / 4], tronco, 8)
        for i in range(n): a = 6.28 * i / n; R = 0 if i == 0 else .62 * copa; s.bulto(x + R * math.cos(a), y + R * math.sin(a), h * (.80 if i == 0 else .63 + .1 * (i % 2)), s.r.uniform(.62, .82) * copa, osc(c, s.r.uniform(.88, 1.14)), 0, .82)
    def planta(s, x, y, h=1.1, maceta='#d9a18a', c='#4c9355', z=0):
        s.torno(x, y, [(.13, z), (.19, z + .3), (.21, z + .3), (.21, z + .34), (.17, z + .34), (.16, z + .29)], maceta, 14)
        for i in range(12):
            a, L, k = 2.4 * i, h * s.r.uniform(.55, .95), s.r.uniform(.25, .75); D, W = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0)); E = [V((x, y, z + .3)) + D * L * k * t ** 1.4 + V((0, 0, L * (t - .28 * k * t * t))) for t in (0, .3, .6, .85, 1)]; w = [.02, .06, .085, .05, .004]
            for q in range(4): s.cara([E[q] - W * w[q] * h, E[q] + W * w[q] * h, E[q + 1] + W * w[q + 1] * h, E[q + 1] - W * w[q + 1] * h], mez(c, '#a9cf6d', q * .09 + s.r.uniform(0, .12)), 0, doble=True, parte=False)
    def lampara(s, x, y, z, c='#fff1d0', r=.16, techo=None, f=.7):
        if techo: s.cil(x, y, z + r * .8, .012, techo - z - r * .8, '#4a4040', 6)
        s.bola(x, y, z, r, c, 14, 1); s.foco(x, y, z - r - .05, c, f, 4)
    def cuadro(s, x, z, a, h, y, c, marco='#f3ece3'): s.caja(x, y - .02, z, a + .1, .04, h + .1, marco); s.panio(x - a / 2, x + a / 2, z + .05, z + .05 + h, y - .045, c, 2, 2)
    def silla(s, x, y, giro, c='#e8b0b8', pata='#caa27a'):
        with s.en(x, y, 0, giro):
            for i in (-.2, .2):
                for j in (-.2, .2): s.cil(i, j, 0, .018, .45, pata, 6)
            s.caja(0, 0, .44, .48, .48, .08, c, b_=.03, base=True); s.caja(0, .22, .5, .46, .06, .5, c, b_=.03, base=True)
    def mesa(s, x, y, r=.45, h=.74, c='#fdfaf5', pie='#6d6660'): s.torno(x, y, [(.24, 0), (.22, .03), (.035, .05), (.035, h - .03)], pie, 16); s.torno(x, y, [(r * .97, h - .035), (r, h - .025), (r, h)], c, 26)
    def ventana(s, x, z, a, h, y, vista='#bfe6fa', marco='#ffffff', luz=.9, cortina=None):
        s.panio(x - a / 2, x + a / 2, z, z + h, y - .03, vista, 3, 3, luz)
        for i in (-a / 2, 0, a / 2): s.caja(x + i, y - .05, z, .07, .08, h, marco)
        for i in (0, h / 2, h): s.caja(x, y - .05, z + i - .035, a + .07, .09, .07, marco)
        if cortina:
            s.tubo([(x - a / 2 - .4, y - .16, z + h + .16), (x + a / 2 + .4, y - .16, z + h + .16)], .02, '#d9b26a', 6)
            for l in (-1, 1): s.pliegues(x + l * (a / 2 + .12) - .26, x + l * (a / 2 + .12) + .26, z - .5, z + h + .14, y - .15, cortina)
    def pliegues(s, x0, x1, z0, z1, y, c, paso=.075, luz=0, onda=.04):
        n = max(2, round((x1 - x0) / paso)); X = [(x0 + (x1 - x0) * i / n, y + onda * math.cos(i * math.pi)) for i in range(n + 1)]
        for (a, b), (d, e) in zip(X, X[1:]): s.cara([(a, b, z0), (d, e, z0), (d, e, z1), (a, b, z1)], c, luz, doble=True)
    def sofa(s, x, y, giro=0, c='#e58aa5', a=1.9, almohadon='#fff1e2'):
        with s.en(x, y, 0, giro):
            s.caja(0, 0, .1, a, .85, .32, c, b_=.06, base=True); s.caja(0, .36, .3, a, .24, .55, c, b_=.08)
            for l in (-1, 1): s.caja(l * (a / 2 - .09), 0, .12, .2, .88, .5, c, b_=.07); [s.cil(l * (a / 2 - .15), k, 0, .025, .11, '#7a5a41', 6) for k in (-.3, .3)]
            for l in (-1, 1): s.caja(l * a * .2, -.06, .41, a * .38, .62, .13, osc(c, 1.06), b_=.05)
            with s.en(-a * .3, .16, .53, 12, 1, -14): s.caja(0, 0, 0, .4, .14, .38, almohadon, b_=.06, base=True)
    def estrella(s, x, y, z, r, c, luz=0, e=.03): s.placa([(x + (r if k % 2 == 0 else r * .42) * math.sin(-k * math.pi / 5), z + (r if k % 2 == 0 else r * .42) * math.cos(k * math.pi / 5)) for k in range(10)], y, e, c, luz)
    def corazon(s, x, y, z, r, c, luz=0, e=.04): s.placa([(x + r / 16 * 16 * math.sin(t) ** 3, z + r / 16 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (-2 * math.pi * k / 30 for k in range(30))], y, e, c, luz)
    def edificio(s, x, y, a, b, h, c, vidrio='#8fc2d6', giro=0, marco='#ffffff', luz=0, azar=1, piso=1.5):
        """Frente con ventanas mirando a -y."""
        with s.en(x, y, 0, giro):
            s.caja(0, 0, 0, a, b, h, c); s.caja(0, -.05, h, a + .25, b + .25, .22, marco or c); n = max(1, round(a / 1.35))
            for i in range(n):
                for j in range(int((h - 1.0) / piso)):
                    if s.r.random() > azar: continue
                    X, Z = -a / 2 + a * (i + .5) / n, 1.0 + j * piso; s.caja(X, -b / 2 - .01, Z, .72, .04, piso * .6, vidrio if isinstance(vidrio, str) else s.r.choice(vidrio), luz); 
                    if marco: s.caja(X, -b / 2 - .05, Z - .08, .86, .14, .08, marco)
    def toldo(s, x, y, z, a, c, c2='#ffffff', sale=.9, cae=.4):
        n = max(4, round(a / .32))
        for i in range(n):
            u, v = x - a / 2 + a * i / n, x - a / 2 + a * (i + 1) / n; k = c if i % 2 else c2; s.cara([(u, y, z), (u, y - sale, z - cae), (v, y - sale, z - cae), (v, y, z)], k, doble=True); s.cara([(u, y - sale, z - cae), (u, y - sale, z - cae - .16), (v, y - sale, z - cae - .16), (v, y - sale, z - cae)], k, doble=True)
    def sombrilla(s, x, y, c, c2='#ffffff', h=2.35, r=1.25):
        s.cil(x, y, 0, .03, h - .1, '#fbfbfb', 8)
        for i in range(12): a, b = 6.2832 * i / 12, 6.2832 * (i + 1) / 12; s.cara([(x, y, h), (x + r * math.cos(a), y + r * math.sin(a), h - .47), (x + r * math.cos(b), y + r * math.sin(b), h - .47)], c if i % 2 else c2, doble=True)
    def reposera(s, x, y, giro=0, c='#ffffff', estr='#ffffff'):
        with s.en(x, y, 0, giro): s.caja(0, -.2, .24, .62, 1.3, .08, c, b_=.03, base=True); s.cara([(-.31, .42, .3), (.31, .42, .3), (.31, .95, .85), (-.31, .95, .85)], c, doble=True); [s.caja(i, j, 0, .05, .05, .25, estr) for i in (-.26, .26) for j in (-.75, .35)]
    def farol(s, x, y, h=3.1, c='#2f3a3a', luz='#fff0c4', prende=1):
        s.torno(x, y, [(.13, 0), (.13, .12), (.05, .3), (.035, h - .35), (.09, h - .3)], c, 10); s.torno(x, y, [(.09, h - .3), (.15, h + .02), (.0, h + .12)], luz, 8, prende); s.torno(x, y, [(.19, h + .02), (.02, h + .2), (0, h + .26)], c, 8)
    def pino(s, x, y, h=4, c='#2f7a54', nieve=None):
        s.cil(x, y, 0, h * .03, h * .22, '#6d4c37', 7)
        for i in range(4): z, r = h * (.16 + i * .2), h * (.25 - i * .05); s.torno(x, y, [(r, z), (r * .5, z + h * .16), (0, z + h * .32)], [osc(c, .9 + i * .06), nieve or osc(c, 1.05 + i * .05)], 11)
    def flor(s, x, y, c, h=.35, k=1.0, centro='#ffd34d'):
        s.tubo([(x, y, 0), (x + .02, y, h)], .008, '#5d9a48', 3)
        with s.en(x + .02, y, h, s.r.uniform(0, 90), k, s.r.uniform(-28, 5)):
            for i in range(6): a = i * 1.0472; s.cara([(0, 0, 0), (.09 * math.cos(a - .42), .09 * math.sin(a - .42), .025), (.14 * math.cos(a), .14 * math.sin(a), .03), (.09 * math.cos(a + .42), .09 * math.sin(a + .42), .025)], osc(c, .92 + .05 * (i % 3)), .12, doble=True, parte=False)
            s.bola(0, 0, .015, .035, centro, 6, .1)
    def persona(s, x, y, z=0, giro=0, ropa=None, k=1.0):
        """Figura de fondo, adulta y muy simple: siluetas redondeadas, sin cara."""
        c = ropa or s.r.choice(['#e8709f', '#7a63c9', '#f1a65a', '#4fa5b8', '#d9d0dc', '#c9465d', '#5d9a78']); piel = s.r.choice(['#f0c6a4', '#c98f66', '#8d5a3b', '#e6ae86']); pan = s.r.choice(['#3b4a78', '#2b2733', '#6b5878', '#8a6a55'])
        with s.en(x, y, z, giro, k):
            for l in (-1, 1): s.torno(l * .09, 0, [(.055, 0), (.06, .42), (.085, .86)], pan, 8); s.tubo([(l * .19, 0, 1.38), (l * .27, -.02, 1.1), (l * .24, -.1, .86)], [.05, .045, .035], c, 6)
            s.torno(0, 0, [(.15, .8), (.13, 1.05), (.19, 1.32), (.15, 1.43), (.05, 1.47), (.05, 1.54)], c, 12); s.bola(0, 0, 1.64, .115, piel, 12, ach=1.15); s.bulto(0, .025, 1.69, .125, s.r.choice(['#2b1c1a', '#5e3a22', '#c99a52', '#171216']), n=9, ruido=.05)
    def neon(s, P, c, r=.025, cierra=False, f=.5): s.tubo(P, r, c, 6, 1, cierra); m = P[len(P) // 2]; s.foco(m[0], m[1] - .35, m[2], c, f, 3.2)
    # ----- Luz y archivo
    def hornear(s, L, ruta, tope=26000):
        """`L`: luz de la escena. Rayos a cada vértice: sol con sombra, cielo tapado por lo cercano, un rebote y focos."""
        C = []
        for q, c, luz, nn, parte, loc in s.caras:
            if parte and len(q) == 4: C += s._partir(q, c, luz, nn, loc)
            else: C.append((q, c, luz, nn, loc))
        # Los adornos finos pegados a una pared no tapan la luz: dejarían manchas
        J = [i for i, x in enumerate(C) if id(x[0]) not in s.finas]; F = [C[i] for i in J]; T = BVHTree.FromPolygons([p for q, *_ in F for p in q], self_idx(F)); col = []; sol = V(L['de']).normalized(); cs, ci, su = rgb(L['sol']), rgb(L['cielo']), rgb(L['suelo']); neb = L.get('niebla'); cn = rgb(neb[0]) if neb else None
        rr = random.Random(5); D = []; n = L.get('rayos', 20)
        for i in range(n): a, u = 2.399963 * i, math.sqrt((i + .5) / n); D.append((u * math.cos(a), u * math.sin(a), math.sqrt(1 - u * u)))
        base = []
        for q, c, luz, nn, loc in C: k = c if isinstance(c, list) else [c(p) for p in loc] if callable(c) else [c] * len(q); base.append([rgb(x) for x in k])
        medio = [tuple(sum(x[k] for x in b) / len(b) for k in range(3)) for b in base]; memo = {}; V_, I_, idx = [], [], {}
        for (q, c, luz, nn, loc), b, in zip(C, base):
            N = (q[1] - q[0]).cross(q[2] - q[0]); N = N if N.length > 1e-12 else V((0, 0, 1))
            if len(q) > 4: N = sum(((q[i] - q[0]).cross(q[i + 1] - q[0]) for i in range(1, len(q) - 1)), V())
            N.normalize(); G = sum(q, V()) / len(q); vs = []
            for i, p in enumerate(q):
                m = nn[i] if nn else N; m = -m if m.dot(N) < 0 else m; a = b[i]; llave = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(m.x, 1), round(m.y, 1), round(m.z, 1)); lz = memo.get(llave)
                if luz >= 1: k = a
                else:
                    if lz is None:
                        o = p + (G - p) * .06 + N * .006; lejos = p.length > 22; h = m.z * .5 + .5; amb = [su[e] + (ci[e] - su[e]) * h for e in range(3)]; tapa = 0; reb = [0, 0, 0]
                        if not lejos:
                            t = V((1, 0, 0)) if abs(m.x) < .8 else V((0, 1, 0)); u = m.cross(t).normalized(); w = m.cross(u)
                            for x, y, z in D:
                                d = u * x + w * y + m * z; hit = T.ray_cast(o, d, 1.5)
                                if hit[0] is not None and hit[3] > .045: f = .8 * (1 - (hit[3] / 1.5) ** .7); tapa += f; g = medio[J[hit[2]]]; brilla = C[J[hit[2]]][2]; reb = [reb[e] + f * g[e] * (.42 + brilla * .9) for e in range(3)]
                            # Un punto tapado por algo apoyado encima no debe oscurecer lo que se ve al lado
                            pega = T.ray_cast(o, m, .5); tope = .28 if pega[0] is not None else .62
                            if tapa / n > tope: reb = [x * tope * n / tapa for x in reb]; tapa = tope * n
                        lz = [amb[e] * (1 - tapa / n) + reb[e] / n * (amb[e] * .75 + .25) for e in range(3)]; nl = max(0, m.dot(sol)) if nn or N.dot(sol) > 0 else 0
                        if nl > 0 and max(cs) > 0:
                            q_ = 1 if lejos else sum(T.ray_cast(o, (sol + j).normalized(), 40)[0] is None for j in SUAVE) / len(SUAVE); lz = [lz[e] + cs[e] * nl * q_ for e in range(3)]
                        for fp, fc, fu, al in s.focos:
                            d = fp - o; r = d.length
                            if r > al: continue
                            d /= r; k = max(0, m.dot(d)) * .75 + .25 * max(0, m.dot(d) + .4)
                            if k <= 0: continue
                            hit = T.ray_cast(o, d, r - .02)
                            if hit[0] is None or C[J[hit[2]]][2] >= 1: lz = [lz[e] + fc[e] * fu * k * (1 - r / al) ** 1.6 for e in range(3)]
                        memo[llave] = lz
                    k = [a[e] * (lz[e] * (1 - luz) + luz * 1.02) for e in range(3)]; k = [x if x < .82 else .82 + .18 * (1 - math.exp(-(x - .82) / .18)) for x in k]
                if neb: f = max(0, min(1, (math.hypot(p.x, p.y) - neb[1]) / (neb[2] - neb[1]))) * (neb[3] if len(neb) > 3 else 1) * (0 if luz > .7 else 1); k = [k[e] + (cn[e] - k[e]) * f for e in range(3)]
                y = (round(p.x, 3), round(p.z, 3), round(-p.y, 3), *(round(max(0, min(1, x)) * 255) for x in k)); 
                if y not in idx: idx[y] = len(V_); V_.append(y)
                vs.append(idx[y])
            for i in range(1, len(vs) - 1): I_ += [vs[0], vs[i], vs[i + 1]]
        mn = [min(v[k] for v in V_) for k in range(3)]; mx = [max(v[k] for v in V_) for k in range(3)]; e = [max(1e-6, b - a) for a, b in zip(mn, mx)]; nv, ni = len(V_), len(I_)
        with open(ruta, 'wb') as f:
            f.write(struct.pack('<4sII6f', b'FND1', nv, ni, *mn, *e))
            for k in range(3): f.write(struct.pack(f'<{nv}H', *(round((v[k] - mn[k]) / e[k] * 65535) for v in V_)))
            f.write(struct.pack(f'<{ni}{"H" if nv < 65536 else "I"}', *I_))
            for k in range(3): f.write(bytes(v[3 + k] for v in V_))
        return nv, ni // 3
    def _partir(s, q, c, luz, nn, loc):
        """Divide los cuadros grandes cerca del personaje para que entren las sombras."""
        G = sum(q, V()) / 4; lim = s.fino * max(1, G.length / 6); n = min(10, max(1, math.ceil(max((q[1] - q[0]).length, (q[2] - q[3]).length) / lim))); m = min(10, max(1, math.ceil(max((q[3] - q[0]).length, (q[2] - q[1]).length) / lim)))
        if n * m == 1: return [(q, c, luz, nn, loc)]
        def P(L, u, v): return L[0] * (1 - u) * (1 - v) + L[1] * u * (1 - v) + L[2] * u * v + L[3] * (1 - u) * v
        CO = [V(rgb(x)) for x in c] if isinstance(c, list) else None; r = []
        for i in range(n):
            for j in range(m): K = [(i / n, j / m), ((i + 1) / n, j / m), ((i + 1) / n, (j + 1) / m), (i / n, (j + 1) / m)]; r.append(([P(q, *k) for k in K], [tuple(P(CO, *k)) for k in K] if CO else c, luz, [P(nn, *k).normalized() for k in K] if nn else None, [P(loc, *k) for k in K] if loc else None))
        return r
SUAVE = [V((.11 * math.cos(2.4 * i) * math.sqrt(i / 7), .11 * math.sin(2.4 * i) * math.sqrt(i / 7), .05 * math.cos(1.7 * i))) for i in range(8)]
def self_idx(C):
    r, n = [], 0
    for q, *_ in C: r.append(tuple(range(n, n + len(q)))); n += len(q)
    return r
