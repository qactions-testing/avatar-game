"""Gimnasio, tenis, estudio, videoclip, camarín, peluquería, spa, aeropuerto, calle europea, bosque y nieve."""
from taller import *
from escenas_b import tablas, baldosas

def ovalo(s, x, z, rx, rz, y, marco, vidrio=('#d5e8ee', '#ffffff'), e=.06):
    s.placa([(x + rx * math.cos(t), z + rz * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))], y - e, e, marco); s.placa([(x + (rx - .06) * math.cos(t), z + (rz - .06) * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))], y - e - .02, .01, lambda p: mez(*vidrio, max(0, min(1, (p.z + p.x * .5) / 2.6))), .6)

def gimnasio(s):
    a, b, h = 11, 10, 3.4; s.cuarto(a, b, h, ['#f1f4f7', '#ff7f6b', '#f1f4f7', '#5fc4c9'], lambda p: mez('#565f6e', '#4e5664', (math.floor(p.x) + math.floor(p.y)) % 2), '#ffffff', None, .5); d = 5; s.torno(0, 0, [(2.2, .006), (2.08, .006)], '#ff7f6b', 48, cierra=False)
    s.panio(-4.8, 4.8, .3, 2.7, d - .02, lambda p: mez('#c4d6e0', '#eef6fa', max(0, min(1, (p.z + math.sin(p.x * 1.3) * .5) / 2.8))), 14, 5, .5); [s.caja(x, d - .04, .3, .03, .03, 2.4, '#9fb2bd') for x in (-2.4, 0, 2.4)]
    s.caja(0, d - .55, .35, 5.2, .45, .06, '#4b5a6b', base=True); s.caja(0, d - .4, .8, 5.2, .4, .06, '#4b5a6b', base=True); [s.caja(x, d - .4, 0, .08, .5, .9, '#4b5a6b') for x in (-2.55, 0, 2.55)]
    for z, r, y in ((.52, .09, d - .55), (.96, .07, d - .4)):
        for i in range(11):
            x = -2.35 + i * .47; c = ('#ff7f6b', '#5fc4c9', '#ffc83d', '#8a7bd8')[i % 4]; s.tubo([(x - .13, y, z), (x + .13, y, z)], .02, '#d9dee4', 6)
            for l in (-.13, .13): s.tubo([(x + l - .045, y, z), (x + l + .045, y, z)], r, c, 6)
    def cinta(x, y, g):
        with s.en(x, y, 0, g): s.caja(0, 0, .06, .8, 1.8, .16, '#2f3643', b_=.04, base=True); s.caja(0, 0, .22, .52, 1.6, .02, '#59616f'); [s.tubo([(k, .75, .2), (k, .9, 1.25), (k, .3, 1.1)], .035, '#d9dee4', 7) for k in (-.36, .36)]; s.caja(0, .88, 1.2, .8, .08, .32, '#2f3643', b_=.03, base=True); s.panio(-.2, .2, 1.26, 1.46, .835, '#7fe0ff', 1, 1, 1)
    def bici(x, y, g):
        with s.en(x, y, 0, g): s.aro(0, .35, .35, .27, .05, '#ff7f6b', 20, 7, eje='x'); s.tubo([(0, .35, .35), (0, -.3, .5), (0, -.35, .95)], .045, '#d9dee4', 7); s.tubo([(0, .35, .35), (0, .4, 1.15)], .04, '#d9dee4', 7); s.tubo([(-.24, .3, 1.15), (.24, .3, 1.15)], .025, '#2f3643', 6); s.caja(0, -.38, .95, .22, .3, .08, '#2f3643', b_=.03, base=True); s.caja(0, 0, 0, .5, .08, .08, '#2f3643'); s.caja(0, .5, 0, .5, .08, .08, '#2f3643')
    for y in (-2.4, 0, 2.4): cinta(4.2, y, -90); bici(-4.2, y + .3, 90)
    with s.en(giro=-90): s.panio(-4, 4, 2.3, 2.42, 5.46, '#ffffff', 6, 1); [s.caja(k, 5.4, 1.45, 1.0, .06, .6, '#2f3643', b_=.02) or s.panio(k - .44, k + .44, 1.5, 2.0, 5.36, c, 1, 1, .9) for k, c in ((-2.4, '#7fd4ff'), (0, '#ff9cc0'), (2.4, '#b9f08a'))]
    with s.en(giro=90): s.ventana(-2.3, 1.2, 2.6, 1.5, 5.5, lambda p: mez('#e2f3da', '#a8dcf5', (p.z - 1.2) / 1.5)); s.ventana(2.3, 1.2, 2.6, 1.5, 5.5, lambda p: mez('#e2f3da', '#a8dcf5', (p.z - 1.2) / 1.5))
    with s.en(giro=180):
        for x, c, r in ((-3.6, '#ff7f6b', .38), (-2.7, '#5fc4c9', .34), (-1.9, '#ffc83d', .3)): s.bola(x, 4.4, r, r, c, 16)
        for k in range(5): s.tubo([(1.3 + k * .28, 4.6, 0), (1.3 + k * .28, 4.6, .75)], .09, ('#8a7bd8', '#ff7f6b', '#5fc4c9', '#ffc83d', '#ff9cc0')[k], 12)
        s.caja(3.9, 4.6, 0, 1.0, .6, 2.0, '#5fc4c9', b_=.03); s.caja(0, 4.96, 0, 1.0, .06, 2.1, '#ff7f6b')
    s.caja(-2.9, 2.9, .38, .4, 1.3, .1, '#2f3643', b_=.03, base=True); s.caja(-2.9, 2.9, 0, .08, 1.0, .38, '#d9dee4')
    for x in (-3, 0, 3):
        for y in (-2.6, 2.6): s.caja(x, y, 3.34, 1.7, .22, .05, '#ffffff', 1, base=True); s.foco(x, y, 3.1, '#ffffff', .42, 5)

def tenis(s):
    def linea(p, x0, x1, y0, y1, w=.05): x, y = p.x, p.y; return (min(abs(x - x0), abs(x - x1)) < w and y0 - w < y < y1 + w) or (min(abs(y - y0), abs(y - y1)) < w and x0 - w < x < x1 + w)
    s.suelo(lambda p: '#3f8fc4' if abs(p.x) < 5.5 and -8 < p.y < 15.8 else '#56a878' if abs(p.x) < 9.2 and -12.5 < p.y < 20 else '#7fc05e', 60, .5, -.012, 9); Y = 3.9  # la red
    def tira(x, y, a, b): s.cara([(x - a / 2, y - b / 2, 0), (x + a / 2, y - b / 2, 0), (x + a / 2, y + b / 2, 0), (x - a / 2, y + b / 2, 0)], '#ffffff')
    for x in (-5.4, -4.1, 4.1, 5.4): tira(x, Y, .08, 23.6)
    for y in (Y - 11.8, Y + 11.8): tira(0, y, 10.9, .1)
    for y in (Y - 6.4, Y + 6.4): tira(0, y, 8.2, .07)
    tira(0, Y, .07, 12.8)
    for x in (-6.1, 6.1): s.cil(x, Y, 0, .055, 1.12, '#2f5f4a', 10); s.bola(x, Y, 1.14, .065, '#ffc83d', 8)
    H = lambda x: .96 + .12 * (abs(x) / 6.1) ** 2
    for i in range(61): x = -6.1 + i * .2033; s.caja(x, Y, .08, .014, .014, H(x) - .08, '#2b4a44')
    for z in (.2, .34, .48, .62, .76): s.tubo([(-6.1, Y, z), (0, Y, z), (6.1, Y, z)], .008, '#2b4a44', 3)
    for i in range(20): a, b = -6.1 + i * .61, -6.1 + (i + 1) * .61; s.cara([(a, Y - .01, H(a) - .07), (b, Y - .01, H(b) - .07), (b, Y - .01, H(b)), (a, Y - .01, H(a))], '#ffffff', doble=True)
    s.caja(0, Y, 0, .06, .02, .96, '#ffffff')
    with s.en(6.9, Y, 0, -90): [s.tubo([(k, .5, 0), (k * .6, 0, 1.7)], .03, '#2f5f4a', 6) for k in (-.4, .4)]; [s.tubo([(k, -.5, 0), (k * .6, 0, 1.7)], .03, '#2f5f4a', 6) for k in (-.4, .4)]; s.caja(0, 0, 1.7, .55, .5, .07, '#ffffff', base=True); s.caja(0, .22, 1.75, .55, .06, .5, '#ffffff', base=True)  # silla alta
    s.sombrilla(6.9, Y + 1.4, '#ff7f6b', h=2.5)
    for i, w, d in ((0, 18.4, 20), (1, 32, 9.2), (2, 18.4, 12.5), (3, 32, 9.2)):
        with s.en(0, 3.75 if i % 2 else 0, 0, -90 * i):
            for k in range(int(w / 2.3) + 1): x = -w / 2 + k * 2.3; s.cil(x, d, 0, .04, 3.0, '#2f5f4a', 6)
            for z in (.05, 1.5, 3.0): s.tubo([(-w / 2, d, z), (w / 2, d, z)], .03, '#2f5f4a', 5)
            s.panio(-w / 2, w / 2, .1, 1.55, d + .02, '#3f7f64', 12, 2); [s.arbol(-w / 2 - 1 + k * 3.4 + s.r.uniform(-.5, .5), d + s.r.uniform(2, 4), s.r.uniform(4, 5.6), s.r.choice(['#5aa84c', '#6cb851', '#4d9a50']), n=5) for k in range(int(w / 3.4) + 2)]
            for k in range(-1, 2): s.caja(k * 4.6, d - .05, .35, 3, .03, .8, ('#ff7f6b', '#ffffff', '#ffc83d')[k + 1]); s.bola(k * 4.6 - .9, d - .06, .75, .2, '#d6f04a', 12, gy=.2); s.tubo([(k * 4.6 - .3, d - .08, .75), (k * 4.6 + 1.2, d - .08, .75)], .03, '#2f5f4a', 4)
    s.caja(-6.6, Y - 1.8, .42, .5, 1.9, .07, '#ffffff', b_=.02, base=True); [s.caja(-6.6, Y - 1.8 + k, 0, .4, .07, .42, '#2f5f4a') for k in (-.8, .8)]; s.caja(-6.6, Y - 2.2, .49, .32, .6, .32, '#ff7f6b', b_=.08)
    for x, y in ((-1.4, 2.9), (1.8, 3.3), (2.1, 5.2), (-2.6, 6.5), (.7, 8), (-3, -2.2), (2.6, -3)): s.bola(x, y, .045, .045, '#dcf24e', 10)
    s.cielo_nubes(9)

def estudio(s):
    # Ciclorama: el piso sube en curva
    R, r = 5.2, 1.6; c = lambda p: mez('#f3f0ee', '#e6e1de', min(1, max(0, p.z / 4))); s.torno(0, 0, [(0, 0), (.8, 0), (1.7, 0), (2.6, 0), (R - r, 0)][::-1], '#f6f4f2', 48, cierra=False)
    P = [(R - r + r * math.sin(t), r - r * math.cos(t)) for t in (math.pi / 2 * k / 6 for k in range(7))] + [(R, 2.4), (R, 3.4), (R, 4.6)]
    for i in range(48):
        g0, g1 = 2 * math.pi * i / 48, 2 * math.pi * (i + 1) / 48
        def tono(p): n = math.atan2(p.y, p.x); return mez('#f6f4f2', '#ffcfde' if math.sin(n) > 0 else '#c4e6f0', min(1, max(0, p.z / 2.6)) * abs(math.sin(n)) ** 1.5)
        for (a, z), (b, y) in zip(P, P[1:]): s.cara([(a * math.cos(g0), a * math.sin(g0), z), (b * math.cos(g0), b * math.sin(g0), y), (b * math.cos(g1), b * math.sin(g1), y), (a * math.cos(g1), a * math.sin(g1), z)][::-1], tono, .25, parte=False)
    def softbox(x, y, g, z=2.1, k=1.0):
        with s.en(x, y, 0, g):
            [s.tubo([(0, 0, .8), (.45 * math.cos(a), .45 * math.sin(a), 0)], .018, '#3a3640', 6) for a in (.5, 2.6, 4.7)]; s.cil(0, 0, .7, .022, z - .7, '#3a3640', 7)
            with s.en(0, 0, z, 0, k, 18): s.cara([(-.6, -.3, -.6), (.6, -.3, -.6), (.6, -.3, .6), (-.6, -.3, .6)], '#ffffff', 1); [s.cara(q, '#2b2733', doble=True) for q in ([(-.6, -.3, -.6), (.6, -.3, -.6), (.1, .3, -.1), (-.1, .3, -.1)], [(-.6, -.3, .6), (.6, -.3, .6), (.1, .3, .1), (-.1, .3, .1)], [(-.6, -.3, -.6), (-.6, -.3, .6), (-.1, .3, .1), (-.1, .3, -.1)], [(.6, -.3, -.6), (.6, -.3, .6), (.1, .3, .1), (.1, .3, -.1)])]; s.caja(0, .4, -.12, .22, .3, .24, '#2b2733', b_=.03, base=True)
        s.foco(x * .85, y * .85, z, '#ffffff', .25, 4)
    softbox(-1.75, 3.1, 28, 2.0); softbox(2.0, 3.3, -30, 2.3, .85); softbox(-3.2, -2.2, 125); softbox(3.2, -1.6, -115)
    with s.en(2.6, -3.0, 0, 220):  # cámara en trípode
        [s.tubo([(0, 0, 1.3), (.5 * math.cos(a), .5 * math.sin(a), 0)], .022, '#3a3640', 6) for a in (.5, 2.6, 4.7)]; s.caja(0, 0, 1.32, .34, .2, .24, '#2b2733', b_=.04, base=True); s.tubo([(0, -.08, 1.44), (0, -.36, 1.44)], .085, '#3a3640', 14); s.caja(0, 0, 1.56, .14, .1, .08, '#3a3640', base=True)
    with s.en(-3.5, .9, 0, 90): s.torno(0, 0, [(.45, 0), (.45, .02)], '#3a3640', 18); s.cil(0, 0, 0, .02, 1.5, '#3a3640', 6); s.placa([(.6 * math.cos(t), 1.4 + .8 * math.sin(t)) for t in (6.2832 * k / 30 for k in range(30))], -.05, .03, '#e8c987')  # pantalla dorada
    with s.en(3.6, .9, 0, -90): s.torno(0, 0, [(.2, 0), (.18, .03), (.03, .06), (.03, .6)], '#c9c4cf', 12); s.cil(0, 0, .6, .2, .07, '#ff8fb4', 18); s.caja(1.2, 0, 0, .6, .45, .7, '#ffffff', b_=.03); s.caja(1.2, 0, .7, .4, .3, .22, '#ffd98a', b_=.03)
    for x, y, k, c in ((-1.1, 3.9, .5, '#ffffff'), (.5, 4.1, .8, '#ffd9e4'), (1.2, 3.9, .4, '#ffffff')): s.caja(x, y, 0, k, k, k, c, b_=.02)
    for l in (-1, 1): s.tubo([(-5, l * 1.8, 4.3), (5, l * 1.8, 4.3)], .035, '#3a3640', 6)

def videoclip(s):
    def piso(p): return mez('#2b2350', '#3a2f6e', (math.floor(p.x / .6) + math.floor(p.y / .6)) % 2)
    s.suelo(piso, 9, .4, 0, 7, borde=(-6, 6, -6, 6)); d = 5
    for i, w, q in s.lados(12, 12): s.panio(-6, 6, 0, 5, q, lambda p: mez('#5a2f9c', '#17102e', p.z / 5), 14, 6)
    for k in range(6):  # túnel de marcos luminosos
        y = 2.7 + k * .5; r = 2.5 - k * .22; c = ('#ff4fa8', '#ff8f5c', '#ffd34d', '#6ee7a8', '#3fd0ff', '#9c7bff')[k]; P = [(-r, y, .06), (-r, y, r * 1.35), (0, y, r * 1.62), (r, y, r * 1.35), (r, y, .06)]; s.tubo(P, .05, c, 6, 1); s.foco(0, y - .1, 1.4, c, .22, 4)
    s.estrella(0, 5.75, 1.75, .9, '#ffffff', 1); s.estrella(0, 5.8, 1.75, 1.2, '#ff4fa8', 1)
    with s.en(giro=-90):
        for x in (-1.6, 0, 1.6): s.caja(x, d, 0, 1.45, .2, 2.7, '#17102e', b_=.03); [s.bola(x - .54 + i * .27, d - .12, .3 + j * .3, .085, ('#ff4fa8', '#3fd0ff', '#ffd34d')[(i + j) % 3], 8, 1 if (i * 3 + j * 5) % 4 else .3) for i in range(5) for j in range(8)]
        s.foco(0, d - .8, 1.5, '#ff9cc8', .6, 4)
    with s.en(giro=90):
        for x in (-1.9, 1.9): s.caja(x, d - .1, 0, 1.0, .7, 1.8, '#17102e', b_=.05); [s.aro(x, d - .47, z, r, .03, '#8a7bd8', 20, 6, 0, 'y') for z, r in ((.5, .32), (1.25, .32))]
        s.torno(0, d - .5, [(.36, .0), (.36, .5)], '#ff4fa8', 20); s.torno(-.6, d - .35, [(.2, .55), (.2, .85)], '#ffd34d', 16); s.torno(.6, d - .35, [(.2, .55), (.2, .85)], '#3fd0ff', 16); [s.cil(k, d - .3, 1.15, .28, .015, '#ffd98a', 18) for k in (-.8, .8)]; [s.cil(k, d - .3, 0, .015, 1.15, '#c9c4cf', 5) for k in (-.8, .8)]
    with s.en(giro=180):  # equipo de rodaje
        [s.tubo([(0, 3.8, 1.3), (.6 * math.cos(a), 3.8 + .6 * math.sin(a), 0)], .025, '#8d8396', 6) for a in (.5, 2.6, 4.7)]; s.caja(0, 3.8, 1.3, .4, .7, .4, '#17101f', b_=.05, base=True); s.tubo([(0, 3.45, 1.5), (0, 3.15, 1.5)], [.1, .15], '#3a3640', 14); s.persona(.1, 4.6, 0, 0, '#3fd0ff'); s.persona(-1.9, 4.4, 0, 30, '#ffd34d'); s.caja(1.9, 4.4, 0, .9, .6, .8, '#4b3f7a', b_=.03); s.caja(1.9, 4.2, .8, .7, .06, .45, '#17101f', b_=.02); s.panio(1.6, 2.2, .85, 1.2, 4.16, '#ff9cc8', 1, 1, 1)
    for x in (-4.2, 4.2):
        for y in (-3.4, 3.4): s.cil(x, y, 0, .05, 4.3, '#8d8396', 6); s.torno(x, y, [(.16, 4.3), (.22, 4.0)][::-1], '#17101f', 12); s.foco(x * .8, y * .8, 3.8, '#e8c8ff', .5, 6)
    for z in (4.3, 4.6): [s.tubo([(-4.2, y, z), (4.2, y, z)], .03, '#8d8396', 5) for y in (-3.4, 3.4)]

def camarin(s):
    a, b, h = 8.8, 8.8, 3; s.cuarto(a, b, h, ['#f7c9cf', '#fbe9dc', '#f7c9cf', '#fbe9dc'], tablas('#d9ae84', '#cda077'), '#fffaf5', '#ffffff', .3); d = 4.4; s.torno(0, 0, [(1.7, 0), (1.7, .02)], '#fff6ee', 40)
    s.caja(0, d - .4, .74, 4.4, .75, .07, '#ffffff', b_=.02, base=True); [s.caja(x, d - .38, 0, .75, .62, .74, '#ffffff', b_=.02) for x in (-1.8, 1.8)]; [s.bola(x, d - .72, z, .03, '#d9b26a', 7) for x in (-1.8, 1.8) for z in (.25, .55)]
    for x in (-1.1, 1.1):  # espejos con focos
        s.caja(x, d - .06, .95, 1.75, .1, 1.45, '#ffffff', b_=.03); s.panio(x - .7, x + .7, 1.08, 2.27, d - .13, lambda p: mez('#d5e4ea', '#ffffff', max(0, min(1, (p.z - 1 + p.x * .2) / 1.4))), 4, 4, .6)
        for i in range(6): z = 1.05 + i * .25; [s.bola(x + l * .79, d - .15, z, .052, '#fff3cf', 9, 1) for l in (-1, 1)]
        for i in range(5): s.bola(x - .56 + i * .28, d - .15, 2.34, .052, '#fff3cf', 9, 1)
        s.foco(x, d - .6, 1.8, '#ffe8c0', .55, 3.5)
    for i in range(13): x = -2.0 + i * .33; c = s.r.choice(['#e2667f', '#ffd98a', '#b79cf0', '#8fd0c4', '#ffffff', '#3b3157']); q = i % 3; s.cil(x, d - .4 + s.r.uniform(-.12, .15), .81, .035 if q else .06, s.r.uniform(.08, .2) if q else .05, c, 9)
    for x in (-1.1, 1.1): s.torno(x, d - 1.25, [(.24, 0), (.22, .03), (.03, .05), (.03, .46)], '#d9b26a', 12); s.torno(x, d - 1.25, [(.24, .46), (.27, .5), (.25, .6)], '#e2667f', 20)
    with s.en(giro=-90):  # perchero
        for k in (-1.5, 1.5): s.cil(k, d - .6, 0, .025, 1.75, '#d9b26a', 8); s.caja(k, d - .6, 0, .07, .6, .04, '#d9b26a')
        s.tubo([(-1.6, d - .6, 1.75), (1.6, d - .6, 1.75)], .022, '#d9b26a', 8)
        for i in range(19): x = -1.35 + i * .15; L = s.r.uniform(.7, 1.3); c = s.r.choice(['#c4122f', '#ffd34d', '#ff8fbd', '#5f4bb6', '#ffffff', '#1f9c9c', '#17141c', '#e8a0c0']); P = [(-.05, 1.68), (.05, 1.68), (.2, 1.58), (.17 + .09 * L, 1.6 - L), (-.17 - .09 * L, 1.6 - L), (-.2, 1.58)]; s.cara([(x, d - .6 + u, v) for u, v in P], c, doble=True); s.cara([(x + .06, d - .6 + u, v) for u, v in P], osc(c, .9), doble=True)
        for i in range(6): s.caja(-1.2 + i * .45, d - .55, .02, .2, .28, .1, s.r.choice(['#c4122f', '#17141c', '#ff8fbd']), b_=.04); s.caja(2.8, d - .5, 0, .8, .7, .5, '#b79cf0', b_=.04)
    with s.en(giro=90): s.sofa(-.4, d - .7, 0, '#c4546a', 2.1, '#ffd98a'); s.placa([(1.8 + .3 * math.sin(-k * math.pi / 5) * (1 if k % 2 == 0 else .42), 1.9 + .3 * math.cos(k * math.pi / 5) * (1 if k % 2 == 0 else .42)) for k in range(10)], d - .05, .04, '#d9b26a'); s.cuadro(-.9, 1.5, .7, .95, d, '#ffd98a', '#d9b26a'); s.cuadro(.2, 1.5, .7, .95, d, '#b79cf0', '#d9b26a'); s.planta(2.4, d - .7, 1.5, '#e2667f')
    with s.en(giro=180): s.caja(0, d - .06, 0, 1.1, .1, 2.2, '#ffffff', b_=.02); s.estrella(0, d - .13, 1.55, .27, '#d9a441'); s.torno(-1.9, d - .8, [(.28, .0), (.28, .5), (.31, .5), (.31, .75), (0, .82)], ['#ffffff', '#ffffff', '#ff8fbd', '#ff8fbd'], 22); s.torno(2.0, d - .6, [(.09, .75), (.12, .95), (.16, 1.1)], '#8fd0c4', 14); s.mesa(2.0, d - .6, .35, .75); [s.bulto(2.0 + .13 * math.cos(q), d - .6 + .13 * math.sin(q), 1.22 + .05 * (q % 2), .11, s.r.choice(['#ff5d8f', '#ffffff', '#ffb3c9']), n=8) for q in range(6)]
    s.lampara(0, 0, 2.6, r=.17, techo=h, f=.5)

def peluqueria(s):
    a, b, h = 10, 9.2, 3.1; s.cuarto(a, b, h, ['#fdeef3', '#ffffff', '#cfeae6', '#ffffff'], baldosas('#ffffff', '#efe3ea', .6), '#ffffff', None, .6); d = 4.6
    def puesto(x, D, c='#ff7fa8'):
        s.placa([(x + .5 * math.cos(t), 1.55 + .72 * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))], D - .08, .07, '#d9b26a'); s.placa([(x + .45 * math.cos(t), 1.55 + .67 * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))], D - .1, .01, lambda p: mez('#cfe0e8', '#ffffff', max(0, min(1, (p.z - .9) / 1.4))), .6); s.caja(x, D - .2, .74, 1.15, .4, .06, '#ffffff', b_=.02, base=True)
        for i in range(5): s.cil(x - .42 + i * .19, D - .22, .8, .035, s.r.uniform(.12, .24), s.r.choice(['#ff7fa8', '#8fd6cc', '#ffd98a', '#b79cf0', '#3b3157']), 9)
        s.tubo([(x + .45, D - .15, .8), (x + .45, D - .15, 1.0)], .03, '#3b3157', 6); y = D - 1.15
        s.torno(x, y, [(.32, 0), (.3, .04), (.06, .07), (.06, .42)], '#d9dee4', 18); s.caja(x, y, .42, .6, .58, .14, c, b_=.05, base=True)
        with s.en(x, y, 0, 180): s.caja(0, .27, .5, .56, .12, .62, c, b_=.05, base=True); s.caja(0, .29, 1.14, .28, .1, .17, c, b_=.04, base=True)
        [s.caja(x + l * .33, y, .68, .08, .42, .06, '#3b3157', b_=.02, base=True) for l in (-1, 1)]; s.caja(x, y + .5, .16, .36, .16, .04, '#d9dee4', base=True); s.torno(x, D - .5, [(.12, 2.55), (.05, 2.7)], '#ff7fa8', 12); s.bola(x, D - .5, 2.56, .06, '#fff3cf', 8, 1); s.cil(x, D - .5, 2.7, .008, .4, '#3b3157', 4); s.foco(x, D - .6, 2.4, '#fff3e0', .45, 3.2)
    for x in (-2.0, 0, 2.0): puesto(x, d)
    with s.en(giro=-90): [puesto(x, 5, '#8fd6cc') for x in (-1.6, 1.0)]; s.planta(3.3, 4.4, 1.6, '#ff7fa8')
    with s.en(giro=90):  # secadores de casco y lavacabezas
        for x in (-1.8, -.5, .8): s.caja(x, 4.4, .0, .62, .6, .45, '#b79cf0', b_=.05); s.caja(x, 4.68, .45, .62, .14, .65, '#b79cf0', b_=.05); s.cil(x + .36, 4.72, 0, .025, 1.75, '#d9dee4', 7); s.tubo([(x + .36, 4.72, 1.75), (x, 4.6, 1.8)], .025, '#d9dee4', 6); s.bola(x, 4.45, 1.55, .27, '#ffffff', 16, desde=-.15)
        s.caja(2.6, 4.55, 0, .7, .6, .9, '#ffffff', b_=.05); s.torno(2.6, 4.4, [(.2, .86), (.3, 1.0)], '#ffffff', 18, cierra=False); s.cuadro(-1.1, 1.95, .55, .7, 5, '#ffd9e4'); s.cuadro(.15, 1.95, .55, .7, 5, '#cfeae6')
    with s.en(giro=180):
        s.panio(-1.9, 1.9, .5, 2.5, d - .02, lambda p: mez('#ffe9d8', '#a8dcf5', (p.z - .5) / 2), 6, 4, .92); [s.caja(x, d - .05, .45, .07, .08, 2.1, '#ffffff') for x in (-1.9, -.6, .6, 1.9)]; [s.caja(0, d - .05, z, 3.9, .08, .07, '#ffffff') for z in (.45, 2.5)]
        s.placa([(-.16, 0), (.16, 0), (.16, 0), (0, 0)], 0, .01, '#ffffff') if False else None; s.sofa(0, d - .75, 0, '#ff7fa8', 1.9, '#fff3cf'); s.planta(-2.8, d - .6, 1.5, '#8fd6cc'); s.caja(2.9, d - .3, 0, 1.0, .4, 1.5, '#ffffff', b_=.02); [s.cil(2.55 + k * .14, d - .52, .25 + q * .42, .045, .2, s.r.choice(['#ff7fa8', '#8fd6cc', '#ffd98a', '#b79cf0']), 8) for k in range(6) for q in range(3)]

def spa(s):
    a, b, h = 9.4, 9.4, 3; s.cuarto(a, b, h, ['#eef0e2', '#d9e6d4', '#eef0e2', '#d9e6d4'], tablas('#dcc09a', '#d2b48c', .3), '#f7efe0', '#c9a57a', .3); d = 4.7
    s.panio(-1.9, 1.9, .35, 2.7, d - .03, lambda p: mez('#cfe8c4', '#e6f6f4', (p.z - .35) / 2.3), 6, 5, .8)
    for i in range(13): x = -1.8 + i * .3 + s.r.uniform(-.06, .06); s.tubo([(x, d - .1, .35), (x + .03, d - .1, 2.72)], .035, mez('#6fae5a', '#93c46c', s.r.random()), 7); [s.aro(x + .01, d - .1, z, .037, .008, '#5a8f48', 8, 4) for z in (.9, 1.5, 2.1)]; [s.cara([(x, d - .15, z), (x + l * .22, d - .2, z - .02), (x + l * .36, d - .18, z - .14), (x + l * .2, d - .16, z - .08)], '#7fbf5c', .2, doble=True) for z, l in ((s.r.uniform(1.2, 2.5), 1), (s.r.uniform(1, 2.5), -1))]
    for z in (.3, 2.7): s.caja(0, d - .14, z, 4.0, .16, .09, '#c9a57a', base=True)
    for x in (-1.95, 1.95): s.caja(x, d - .14, .3, .1, .16, 2.45, '#c9a57a')
    s.torno(0, d - 1.0, [(.75, 0), (.85, .12), (.85, .45), (.7, .45), (.68, .38)], '#e9e2d2', 32); s.cil(0, d - 1.0, .3, .69, .08, '#8fd6d2', 28); [s.bola(.45 * math.cos(q * 1.3), d - 1 + .4 * math.sin(q * 1.3), .4, .07, ('#ff8fb4', '#ffffff')[q % 2], 8, .1, .5) for q in range(6)]
    for x in (-2.7, 2.7): s.torno(x, d - .8, [(.17, 0), (.24, .3), (.16, .62), (.2, .68)], '#8fb39a', 18); [s.tubo([(x, d - .8, .6), (x + .2 * math.cos(q), d - .8 + .2 * math.sin(q), 1.7 + .2 * math.sin(q * 2))], .012, '#a8875f', 4) for q in range(7)]
    with s.en(giro=-90):  # camilla
        s.caja(0, d - 1.1, .55, 2.0, .8, .16, '#ffffff', b_=.06, base=True); s.caja(0, d - 1.1, .2, 1.7, .6, .35, '#c9a57a', b_=.03, base=True); s.caja(-.75, d - 1.1, .71, .38, .6, .12, '#cfe3cf', b_=.05); s.caja(.5, d - 1.1, .7, .7, .82, .04, '#8fb39a'); [s.tubo([(.0 + k * .02, d - 1.35 + k * .17, .77), (.34 + k * .02, d - 1.35 + k * .17, .77)], .06, '#ffffff', 10) for k in range(3)]
        for x in (-2.2, 2.2): s.pliegues(x - .55, x + .55, .05, 2.75, d - .2, '#ffffff'); s.cuadro(0, 1.6, 1.3, .7, d, '#cfe3cf', '#c9a57a'); s.placa([(.3 * math.cos(t), 1.98 + .12 * math.sin(t)) for t in (6.2832 * k / 24 for k in range(24))], d - .08, .02, '#8a8f86'); s.placa([(.2 * math.cos(t), 2.17 + .08 * math.sin(t)) for t in (6.2832 * k / 24 for k in range(24))], d - .08, .02, '#a3a89c')
    with s.en(giro=90):
        s.caja(0, d - .4, 0, 2.6, .6, .8, '#c9a57a', b_=.03); [s.tubo([(-.9 + k * .3, d - .65, .88 + q * .13), (-.9 + k * .3, d - .15, .88 + q * .13)], .062, ('#ffffff', '#cfe3cf', '#f3d9cf')[q % 3], 10) for k in range(3) for q in range(3)]
        for k, (r, z) in enumerate(((.17, .86), (.13, .97), (.09, 1.05))): s.bola(.35, d - .4, z, r, ('#7d847c', '#8f968c', '#a3a89c')[k], 14, 0, .42)
        for x in (.75, .95, 1.12): s.cil(x, d - .4, .8, .05, .1 + (x - .7) * .4, '#fff3dc', 10); s.torno(x, d - .4, [(.018, .92 + (x - .7) * .4), (.022, .96 + (x - .7) * .4), (0, 1.03 + (x - .7) * .4)], '#ffb84d', 6, 1)
        s.foco(.95, d - .7, 1.2, '#ffc97a', .5, 2.5); ovalo(s, 0, 1.9, .5, .5, d, '#c9a57a'); s.planta(2.3, d - .6, 1.7, '#e9e2d2'); s.planta(-2.3, d - .6, 1.5, '#8fb39a')
    with s.en(giro=180): [s.caja(x, d - .04, 0, .06, .06, 2.4, '#c9a57a') for x in (-1.2, -.4, .4, 1.2)]; [s.caja(0, d - .04, z, 2.46, .06, .06, '#c9a57a') for z in (.03, .8, 1.6, 2.38)]; s.panio(-1.2, 1.2, .05, 2.4, d - .015, '#fffaf0', 3, 4, .75); s.planta(2.3, d - .6, 1.6, '#e9e2d2'); s.reposera(-2.5, d - 1.1, 0, '#cfe3cf', '#c9a57a')
    for x in (-1.9, 1.9):
        for y in (-1.9, 1.9): s.torno(x, y, [(.0, 2.02), (.2, 2.1), (.26, 2.25), (.2, 2.4), (.05, 2.46)], '#fff1d0', 14, 1); s.cil(x, y, 2.46, .008, .54, '#8a6a4c', 4); s.foco(x, y, 1.95, '#ffe6b8', .45, 4)

def aeropuerto(s):
    s.suelo(lambda p: '#d3dce2' if (math.floor(p.x) + math.floor(p.y)) % 2 else '#dde5ea', 14, .5, 0, 8, borde=(-9, 9, -7, 6)); d = 6
    # Pista detrás del vidrio
    s.suelo(lambda p: '#ffffff' if abs(p.y - 17) < .25 and math.floor(p.x / 3) % 2 else '#8f9aa6' if p.y < 25 else '#8fc46a', 70, 3, -1.5, 6, borde=(-70, 70, 6.2, 70))
    with s.en(-2, 19, -1.5, 90, 1.25):  # avión genérico
        P = [(0, -7), (.55, -6.6), (.95, -5.6), (1.1, -4), (1.1, 3), (.8, 5), (.25, 7), (0, 7.1)]
        with s.en(0, 0, 2.2, 0, 1, -90): s.torno(0, 0, [(r, z) for r, z in P], '#ffffff', 18)
        s.tubo([(1.06, y, 2.45) for y in (-5, 4.6)], .1, '#ff7f9f', 4); s.tubo([(-1.06, y, 2.45) for y in (-5, 4.6)], .1, '#ff7f9f', 4)
        for l in (-1, 1): s.cara([(l * .9, -1.6, 1.9), (l * 6.6, 1.6, 2.4), (l * 6.6, 2.4, 2.4), (l * .9, 1.2, 1.9)], '#d9e2ea', doble=True); s.tubo([(l * 2.8, -1.3, 1.45), (l * 2.8, .5, 1.45)], .42, '#ff7f9f', 12); s.cara([(l * .3, 5.2, 2.6), (l * 2.4, 6.6, 2.8), (l * 2.4, 7.1, 2.8), (l * .2, 6.6, 2.6)], '#d9e2ea', doble=True); [s.caja(l * 1.09, -4.2 + k * .62, 2.62, .05, .26, .3, '#5f8fb0') for k in range(13)]
        s.placa([(0, 0), (0, 0), (0, 0)], 0, .01, '#fff000') if False else None; s.cara([(0, 4.9, 3.0), (0, 6.9, 5.2), (0, 7.5, 5.2), (0, 7.0, 2.6)], '#ff7f9f', doble=True); [s.cil(k, y, 0, .14, 1.4, '#6d7682', 8) for k, y in ((0, -4.6), (-.9, .8), (.9, .8))]
    for x in range(-9, 10, 3): s.caja(x, d, 0, .14, .2, 5, '#ffffff'); s.tubo([(x, d, 5), (x, 0, 5.8), (x, -7, 5)], .07, '#ffffff', 7)
    for z in (0, 2.5, 5): s.caja(0, d, z, 18, .16, .12, '#ffffff')
    def fila(x, y, g, c):
        with s.en(x, y, 0, g): s.caja(0, 0, .36, 2.4, .1, .08, '#7d8894', base=True); [s.caja(k, 0, 0, .06, .5, .36, '#7d8894') for k in (-1, 1)]; [s.caja(-.9 + k * .6, -.06, .43, .54, .5, .08, c, b_=.03, base=True) or s.caja(-.9 + k * .6, .2, .5, .54, .07, .45, c, b_=.03, base=True) for k in range(4)]
    fila(-2.2, 4.2, 180, '#4fb8c4'); fila(2.2, 4.2, 180, '#4fb8c4'); fila(-4.3, -.6, 90, '#ff7f9f'); fila(4.3, .8, -90, '#ff7f9f')
    def valija(x, y, g, c, k=1.0):
        with s.en(x, y, 0, g, k): s.caja(0, 0, .07, .46, .27, .68, c, b_=.07, base=True); [s.caja(q, -.14, .14, .03, .02, .54, osc(c, .85)) for q in (-.12, 0, .12)]; [s.bola(i, j, .035, .035, '#2b2f3a', 6) for i in (-.17, .17) for j in (-.09, .09)]; s.tubo([(-.11, .08, .74), (-.11, .08, 1.05), (.11, .08, 1.05), (.11, .08, .74)], .014, '#c9ced4', 5)
    valija(1.0, 2.7, 15, '#ff7f9f', 1.1); valija(1.6, 2.9, -10, '#ffc83d', .85); valija(-3.2, 1.5, 70, '#8a7bd8'); valija(3.3, -1.2, -60, '#4fb8c4')
    with s.en(giro=180):
        s.panio(-9, 9, 0, 5, 7, '#f7f3ee', 14, 5); s.caja(0, 6.4, 2.7, 4.6, .25, 1.15, '#2b3244', b_=.04, base=True); [s.caja(-2.0 + c * [.0, .95, 2.6][q] if False else -1.75 + q * 1.35, 6.26, 2.85 + f * .22, (.7, 1.1, .5)[q], .02, .1, ('#ffd34d', '#ffffff', '#7dff9c' if f % 2 else '#ffb36b')[q], 1) for q in range(3) for f in range(4)]; [s.cil(x, 6.4, 3.85, .02, 1.2, '#7d8894', 5) for x in (-1.9, 1.9)]
        for x in (-2.6, 0, 2.6): s.caja(x, 6.0, 0, 1.9, .6, 1.05, '#4fb8c4', b_=.04); s.caja(x, 6.0, 1.05, 2.0, .7, .05, '#ffffff', base=True); s.caja(x, 5.95, 1.1, .4, .05, .28, '#2b3244'); s.persona(x + .1, 6.55, .1, 0, '#2f4f8a')
        for x in (-1.3, 1.3): [s.torno(x, y, [(.16, 0), (.15, .03), (.025, .05), (.025, .95), (.04, 1.0)], '#7d8894', 10) for y in (3.4, 4.7)]; s.tubo([(x, 3.4, .92), (x, 4.7, .92)], .025, '#ff7f9f', 5)
    for l in (-1, 1): s.caja(l * 9, -.5, 0, .1, 13, 5, '#f7f3ee') ; [s.caja(l * 8.85, y, 1.0, .1, 2.2, 1.6, ('#ffc83d', '#ff9cc0', '#8fd0c4')[k], .35) for k, y in enumerate((-4, -.8, 2.4))]; [s.planta(l * 7.9, y, 1.7, '#ffffff') for y in (-2.4, .8)]
    for x, y in ((-6.2, 3), (6.4, 3.4), (-6, -3.4), (5.8, -4)): s.persona(x, y, 0, s.r.uniform(0, 360)); valija(x + .4, y, 20, s.r.choice(['#8a7bd8', '#ffc83d']))
    for y in (-4, 0, 4): s.foco(0, y, 4.6, '#ffffff', .4, 7)

def europa(s):
    def piso(p):
        k = (math.floor(p.y / .35) % 2) * .25; return mez('#cdbba3', '#b9a58c', (math.floor((p.x + k) / .5) * 7 + math.floor(p.y / .35) * 3) % 5 / 5) if abs(p.x) < 3.6 else '#d9cbb5'
    s.suelo(piso, 40, .35, 0, 7); C = ['#f2c49b', '#f7e3b4', '#e8a48f', '#cfdcc4', '#f4d3c4', '#d9c4dc']
    def casa(x, y, a, h, c, g):
        with s.en(x, y, 0, g):
            s.caja(0, 1.5, 0, a, 3, h, c); s.caja(0, 1.5, h, a + .3, 3.3, .18, '#fff6e8'); s.cara([(-a / 2 - .2, -.2, h + .18), (a / 2 + .2, -.2, h + .18), (a / 2 + .2, 1.5, h + 1.5), (-a / 2 - .2, 1.5, h + 1.5)], '#c96a4e'); n = max(2, round(a / 1.5)); T = s.r.choice(['#e2667f', '#4f9a8c', '#e8a53d', '#5f86c4'])
            for i in range(n):
                X = -a / 2 + a * (i + .5) / n
                for j in range(int((h - 2.6) / 1.75) + 1):
                    Z = 3.0 + j * 1.75
                    if Z + 1.2 > h: break
                    s.caja(X, -.02, Z, .66, .08, 1.15, '#8fb9c9'); s.caja(X, -.04, Z + 1.15, .86, .12, .09, '#fff6e8'); [s.caja(X + l * .47, -.05, Z, .26, .06, 1.15, T, b_=.01) for l in (-1, 1)]; s.caja(X, -.14, Z - .2, .85, .24, .16, '#b8734e'); [s.bulto(X + k * .24, -.17, Z + .03, .12, s.r.choice(['#ff5d7f', '#ff8fb4', '#ffffff', '#ffb52e']), n=7) for k in (-1, 0, 1)]
                if i % 2 == 0: s.caja(X, -.03, 0, .85, .1, 2.0, osc(T, .8), b_=.02); s.caja(X, -.05, 2.0, 1.05, .14, .12, '#fff6e8')
                else: s.caja(X, -.03, .7, 1.05, .1, 1.35, '#8fb9c9'); s.toldo(X, -.02, 2.45, 1.35, T)
    for l in (-1, 1):
        y = -15
        while y < 17: a = s.r.uniform(3.2, 4.6); casa(l * 5.4, y + a / 2, a, s.r.uniform(5.2, 8.2), s.r.choice(C), -90 * l); y += a + .02
    casa(-3.2, 20, 4.5, 7, C[1], 0); casa(3.6, 20, 4.8, 6, C[0], 0); s.caja(.3, 21, 0, 2.4, 2.4, 9.5, '#f4e6cf'); s.torno(.3, 21, [(1.75, 9.5), (.0, 13)], '#c96a4e', 4); s.placa([(.3 + .7 * math.cos(t), 8.2 + .7 * math.sin(t)) for t in (6.2832 * k / 24 for k in range(24))], 19.75, .06, '#ffffff'); s.caja(.3, 19.73, 8.2, .06, .02, .5, '#3b3a3a'); casa(0, -18, 9, 7, C[4], 180)
    s.torno(-.2, 9.5, [(1.7, 0), (1.75, .5), (1.55, .5), (1.5, .35)], '#d9cfc0', 26, cierra=False); s.cil(-.2, 9.5, .3, 1.52, .08, '#7fcfe0', 26); s.torno(-.2, 9.5, [(.25, .3), (.16, 1.2), (.75, 1.45), (.8, 1.52), (.12, 1.55), (.1, 2.1), (.3, 2.25), (0, 2.4)], '#d9cfc0', 18)
    for x, y in ((-2.7, 3.4), (2.7, 3.9), (-2.7, -3.6), (2.6, -3.2)): s.mesa(x, y, .38); s.silla(x, y - .65, 180, '#c98f5e', '#8a6a4c'); s.silla(x, y + .65, 0, '#c98f5e', '#8a6a4c'); s.cil(x, y, .74, .04, .09, '#ffffff', 8)
    s.sombrilla(-3.0, 4.9, '#e2667f', '#fff6e8', 2.4, 1.0); s.sombrilla(3.0, -4.6, '#4f9a8c', '#fff6e8', 2.4, 1.0)
    for x, y in ((-2.0, 6.4), (2.0, 7.2), (-2.4, -1.4), (2.5, 1.2), (-2, -7), (2, -8)): s.farol(x, y, 3.0, prende=.5)
    with s.en(2.5, 2.3, 0, 78):  # bicicleta
        for x in (-.5, .5): s.aro(x, 0, .33, .31, .022, '#3b3a3a', 22, 5, eje='y'); [s.tubo([(x, 0, .33), (x + .3 * math.cos(q), 0, .33 + .3 * math.sin(q))], .005, '#c9c4cf', 3) for q in range(6)]
        [s.tubo(P, .02, '#8fd0c4', 6) for P in ([(-.5, 0, .33), (-.18, 0, .72), (.35, 0, .72), (0, 0, .33), (-.5, 0, .33)], [(0, 0, .33), (-.2, 0, .82)], [(.5, 0, .33), (.36, 0, .92)])]; s.caja(-.21, 0, .82, .22, .12, .05, '#8a5a3c', b_=.02, base=True); s.tubo([(.36, -.24, .95), (.36, .24, .95)], .016, '#8a5a3c', 5); s.caja(.62, 0, .72, .24, .3, .2, '#c98f5e', base=True); [s.bulto(.62, k, .97, .1, c, n=7) for k, c in ((-.08, '#ff8fb4'), (.08, '#ffffff'))]
    for x, y in ((-.9, 6.8), (1.0, 13), (-1.2, -7.6)): s.persona(x, y, 0, s.r.uniform(0, 360))
    s.cielo_nubes(8, 46, (12, 22))

def otono(s):
    H = ['#e8762c', '#d9522b', '#f2a83a', '#c23f2e', '#f5c14e', '#e08a3c']
    def piso(p):
        c = .9 * math.sin(p.y * .32); q = abs(p.x - c); return mez('#d9b083', '#c99c6e', (math.sin(p.x * 5) + math.sin(p.y * 4)) * .25 + .5) if q < 1.7 else mez('#b9803c', '#a86a34', (math.sin(p.x * 2.3 + p.y) + math.sin(p.y * 1.7)) * .25 + .5)
    s.suelo(piso, 50, .45, 0, 8, nitido=False)
    for i in range(62):
        a, r = s.r.uniform(0, 6.283), 4.4 + 24 * (i / 62) ** 1.1; x, y = r * math.cos(a), r * math.sin(a)
        if abs(x - .9 * math.sin(y * .32)) < 2.2: x += 3.4 * (1 if x > 0 else -1)
        s.arbol(x, y, s.r.uniform(4.6, 7), s.r.choice(H), '#6d4a38', s.r.uniform(1.0, 1.4), 7 if r < 14 else 4)
    for x, y in ((-2.7, 4.2), (2.9, 4.8), (-3.0, -3.8), (3.1, -3.3)): s.tubo([(x, y, 0), (x + .06, y, 1.8), (x - .1, y, 3.4), (x + .1, y, 5)], [.22, .17, .13, .06], '#6d4a38', 9); s.tubo([(x, y, 2.4), (x + .7, y - .2, 3.3)], [.07, .03], '#6d4a38', 6); [s.bulto(x + s.r.uniform(-1.1, 1.1), y + s.r.uniform(-.8, .8), s.r.uniform(3.7, 5.2), s.r.uniform(.6, .85), s.r.choice(H)) for _ in range(6)]
    def hoja(x, y, z, g, k, c):
        with s.en(x, y, z, g, k, s.r.uniform(-20, 20) if z < .1 else s.r.uniform(-80, 80)): s.cara([(0, -.07, 0), (.045, 0, .008), (0, .09, 0), (-.045, 0, .008)], c, .15, doble=True, parte=False)
    for i in range(620): a, r = s.r.uniform(0, 6.283), .5 + 8.5 * s.r.random() ** .8; hoja(r * math.cos(a), r * math.sin(a), .012, s.r.uniform(0, 360), s.r.uniform(.8, 1.5), s.r.choice(H))
    for i in range(70): a, r = s.r.uniform(0, 6.283), s.r.uniform(2.3, 7); hoja(r * math.cos(a), r * math.sin(a), s.r.uniform(.5, 3.6), s.r.uniform(0, 360), 1.2, s.r.choice(H))
    with s.en(1.9, 3.5, 0, -25): s.caja(0, 0, .4, 1.6, .42, .07, '#9c6a48', b_=.02, base=True); s.caja(0, .24, .62, 1.6, .06, .34, '#9c6a48', b_=.02, base=True); [s.caja(k, .05, 0, .09, .42, .4, '#4b3a34') for k in (-.62, .62)]
    s.farol(-1.9, 5.2, 3.0); s.farol(2.0, -5.0, 3.0); s.foco(-1.9, 4.9, 2.8, '#ffd9a0', .4, 4)
    for x, y, k in ((-2.4, 2.9, .24), (-2.0, 3.15, .17), (-2.75, 2.6, .15), (2.6, -2.7, .22)):
        for q in range(8): a = q * .7854; s.bola(x + k * .5 * math.cos(a), y + k * .5 * math.sin(a), k * .75, k * .62, '#f0812c', 8, 0, 1.15)
        s.cil(x, y, k * 1.35, k * .12, k * .45, '#5d7a3a', 6)
    for x, y, k in ((-3.8, 1.2, .35), (3.9, 1.7, .5), (3.6, -1, .3)): s.bulto(x, y, k * .4, k, '#a39a92', n=8)

def nieve(s):
    def alt(x, y): r = math.hypot(x, y); return max(0, r - 5) * .02 + max(0, y - 10) * .22 + (.25 * math.sin(x * .3) * math.sin(y * .25) if r > 7 else 0)
    K = [i * .6 for i in range(12)]
    while K[-1] < 50: K.append(K[-1] * 1.3)
    K = [-k for k in K[:0:-1]] + K
    for a, b in zip(K, K[1:]):
        for c, d in zip(K, K[1:]): s.cara([(a, c, alt(a, c)), (b, c, alt(b, c)), (b, d, alt(b, d)), (a, d, alt(a, d))], '#f6faff', parte=False)
    for x, y, h, r in ((-22, 50, 20, 16), (4, 58, 26, 20), (28, 52, 18, 15), (-46, 20, 16, 14), (46, 14, 18, 15), (-30, -44, 15, 15), (12, -54, 19, 18), (42, -34, 14, 14)):
        n = 11; f = [s.r.uniform(.85, 1.15) for _ in range(n)]
        for i in range(n):
            P = lambda i, k, z: (x + r * f[i % n] * k * math.cos(6.2832 * i / n), y + r * f[i % n] * k * math.sin(6.2832 * i / n), z); zig = lambda i: h * (.5 + .09 * (i % 2)); q = lambda i: 1 - zig(i) / h; s.cara([P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, q(i + 1), zig(i + 1)), P(i, q(i), zig(i))], '#8fa3c4'); s.cara([P(i, q(i), zig(i)), P(i + 1, q(i + 1), zig(i + 1)), (x, y, h)], '#ffffff', parte=False)
    for i in range(54):
        a, r = s.r.uniform(0, 6.283), s.r.uniform(6.5, 26); x, y = r * math.cos(a), r * math.sin(a)
        if y > 5 and abs(x + y * .1) < 3.4: continue
        with s.en(0, 0, alt(x, y) - .1): s.pino(x, y, s.r.uniform(2.6, 5.2), s.r.choice(['#2f7a5c', '#3a8a68', '#2a6b58']), '#ffffff')
    with s.en(-6.4, 8.5, alt(-6.4, 8.5) - .1, 32):  # refugio
        s.caja(0, 0, 0, 5, 3.6, 2.4, '#b8794e'); [s.caja(0, -1.82, .25 + k * .36, 5.05, .04, .04, '#8a5636') for k in range(6)]; s.placa([(-2.5, 2.4), (2.5, 2.4), (0, 4.6)], -1.8, 3.6, '#b8794e')
        for l in (-1, 1): s.cara([(l * 3.1, -2.4, 1.95), (0, -2.4, 4.72), (0, 2.4, 4.72), (l * 3.1, 2.4, 1.95)], '#ffffff', doble=True); s.cara([(l * 3.1, -2.42, 1.75), (0, -2.42, 4.52), (0, -2.42, 4.74), (l * 3.1, -2.42, 1.97)], '#ffffff', doble=True)
        s.caja(0, -1.84, 0, .95, .08, 1.95, '#7a4530'); [s.caja(x, -1.84, .9, .9, .08, .85, '#ffe2a0', .9) or s.caja(x, -1.88, .8, 1.1, .16, .1, '#ffffff') for x in (-1.6, 1.6)]; s.caja(0, -1.84, 2.85, .8, .08, .7, '#ffe2a0', .9); s.caja(1.4, .4, 3.2, .55, .55, 1.6, '#8f8a92'); s.caja(1.4, .4, 4.8, .65, .65, .12, '#ffffff')
    for k, (x, y) in enumerate(((4.6, 6), (5.4, 15), (6.2, 26))):  # aerosilla
        z = alt(x, y); s.cil(x, y, z - .3, .13, 6, '#5f7f9c', 9); s.caja(x, y, z + 5.6, 2.2, .18, .16, '#5f7f9c', base=True)
    for l in (-1, 1):
        P = [(4.6 + l, 6 - 12, 5.2), (4.6 + l, 6, alt(4.6, 6) + 5.7), (5.4 + l, 15, alt(5.4, 15) + 5.7), (6.2 + l, 26, alt(6.2, 26) + 5.7), (7 + l, 40, alt(7, 40) + 5)]; s.tubo(P, .025, '#3b4a5a', 4)
        for t in (.15, .5, .85): q = [P[1][i] + (P[2][i] - P[1][i]) * t for i in range(3)]; s.tubo([q, (q[0], q[1], q[2] - 1.3)], .02, '#3b4a5a', 4); s.caja(q[0], q[1], q[2] - 1.75, .9, .4, .06, '#ff5d6e', base=True); s.caja(q[0], q[1] + .2, q[2] - 1.7, .9, .05, .45, '#ff5d6e', base=True)
    for x, y, c, g in ((-1.9, 3.3, '#ff5d8f', 8), (-1.55, 3.4, '#ffc83d', -5), (2.0, 3.2, '#36b5c9', 6), (2.4, 3.3, '#8a5cf0', -8)):
        with s.en(x, y, 0, 0, 1, 6, g): s.caja(0, 0, -.1, .11, .03, 1.75, c, b_=.012); s.tubo([(0, 0, 1.6), (0, -.03, 1.72), (0, -.1, 1.8)], [.05, .045, .02], c, 6)
    s.caja(2.2, 3.4, .75, 1.3, .07, .08, '#b8794e', base=True); [s.cil(x, 3.4, 0, .04, .8, '#b8794e', 7) for x in (1.6, 2.8)]
    for z, r in ((.38, .42), (.98, .31), (1.44, .22)): s.bola(-3.4, 2.0, z, r, '#ffffff', 16)
    s.torno(-3.4, 2.0, [(.1, 1.63), (.1, 1.66), (.26, 1.63)][:0] or [(.26, 1.6), (.26, 1.63), (.16, 1.64), (.15, 1.9)], '#3b3157', 16); s.aro(-3.4, 2.0, 1.25, .21, .05, '#ff5d6e', 16, 7); s.tubo([(-3.25, 1.83, 1.45), (-3.1, 1.65, 1.44)], [.03, .005], '#ff8f3d', 6); [s.bola(-3.27 + k, 1.83 - k * .9 * 0, 1.52, .022, '#17141c', 6) for k in (-.06, .06)]
    for i in range(90): a, r = s.r.uniform(0, 6.283), s.r.uniform(2.4, 12); s.bola(r * math.cos(a), r * math.sin(a), s.r.uniform(.4, 5), .024, '#ffffff', 4, 1)
    for x, y in ((-1.2, 13), (1.4, 18), (3.2, -5), (-3.4, -4.4)): s.persona(x, y, alt(x, y), s.r.uniform(0, 360))
    s.cielo_nubes(7, 60, (20, 30))
TODAS = {'gimnasio': gimnasio, 'tenis': tenis, 'estudio': estudio, 'videoclip': videoclip, 'camarin': camarin, 'peluqueria': peluqueria, 'spa': spa, 'aeropuerto': aeropuerto, 'europa': europa, 'otono': otono, 'nieve': nieve}
