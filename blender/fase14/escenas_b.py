"""Dormitorio, shopping, disco, pileta, yate, centro de noche, terraza, cafetería, pasillo, campus y oficina."""
from taller import *

def tablas(a='#e3bd8f', b='#d3a878', w=.22):
    return lambda p: mez(a, b, (math.floor(p.x / w) * 7 % 5) / 5)
def baldosas(a, b, k=.5): return lambda p: a if (math.floor(p.x / k + .01) + math.floor(p.y / k + .01)) % 2 else b

def dormitorio(s):
    a, b, h = 9, 9, 3; s.cuarto(a, b, h, ['#f7b7d2', '#cdb8f0', '#f7b7d2', '#bfe3f2'], tablas('#f0d9c4', '#e6cab0'), '#fffafc', '#ffffff', .3)
    s.torno(0, 0, [(1.75, 0), (1.75, .015)], '#ffffff', 44); s.torno(0, 0, [(1.45, 0), (1.45, .02)], '#ff8fbd', 44); s.torno(0, 0, [(1.1, 0), (1.1, .025)], '#ffe3ef', 44)
    d = 4.5  # fondo: cama, pósters propios y luces
    s.caja(-1.5, d - 1.1, .12, 1.7, 2.1, .3, '#ffffff', b_=.04, base=True); s.caja(-1.5, d - 1.1, .4, 1.62, 2.0, .24, '#ff9cc4', b_=.09); s.caja(-1.5, d - .06, 0, 1.8, .12, 1.25, '#ffffff', b_=.05); s.caja(-1.5, d - 1.75, .42, 1.66, .7, .26, '#c9a6f2', b_=.08)
    for x, c in ((-1.95, '#ffffff'), (-1.1, '#fff0a8')):
        with s.en(x, d - .45, .62, 0, 1, -28): s.caja(0, 0, 0, .62, .16, .4, c, b_=.07, base=True)
    s.corazon(-1.5, d - .62, .9, .2, '#ff4f93', e=.14)
    s.caja(.15, d - .3, 0, .55, .5, .6, '#ffffff', b_=.03); s.torno(.15, d - .3, [(.09, .6), (.03, .64), (.03, .86)], '#c9a6f2', 12); s.torno(.15, d - .3, [(.2, .84), (.13, 1.1)], '#ffe6a6', 16, 1); s.foco(.15, d - .6, 1.1, '#ffe0a0', .5, 3)
    s.caja(1.75, d - .35, .72, 1.7, .62, .06, '#ffffff', b_=.02, base=True); [s.caja(1.75 + k, d - .35, 0, .06, .5, .72, '#ffffff') for k in (-.78, .78)]  # escritorio con monitor de tubo
    s.caja(1.6, d - .32, .82, .52, .44, .42, '#f1ede4', b_=.05, base=True); s.panio(1.4, 1.8, .89, 1.17, d - .545, lambda p: mez('#5cc8ff', '#b58cff', (p.z - .89) / .28), 2, 2, 1); s.caja(1.6, d - .56, .78, .5, .16, .03, '#e4dfd4'); s.silla(1.75, d - 1.2, 180, '#ff8fbd', '#c9c4cf')
    for x, z, c, e in ((.1, 1.55, '#8fd8ff', 'e'), (.95, 1.7, '#fff0a8', 'c'), (1.8, 1.55, '#ffc1dc', 'e'), (2.65, 1.68, '#c9f0c4', 'c')):
        s.panio(x - .32, x + .32, z, z + .86, d - .02, c, 2, 2); (s.estrella if e == 'e' else s.corazon)(x, d - .05, z + .43, .21, '#ff4f93' if e == 'c' else '#8a5cf0', e=.02)
    for i in range(26): x = -4.2 + i * .335; s.bola(x, d - .08, 2.72 - .13 * abs(math.sin(i * .62)), .035, ('#ffd34d', '#ff7ab0', '#7fd4ff', '#b58cff')[i % 4], 7, 1)
    with s.en(giro=-90): s.ventana(0, .95, 1.9, 1.35, d, lambda p: mez('#ffd9e8', '#8fd0ff', (p.z - .95) / 1.35), cortina='#ffffff'); s.sofa(-2.6, d - .7, 0, '#8fd8ff', 1.5, '#ff8fbd'); s.planta(2.3, d - .5, 1.3, '#ff8fbd')
    with s.en(giro=90):  # ropero abierto y espejo
        s.caja(-1.9, d - .35, 0, 1.9, .65, 2.2, '#ffffff', b_=.03); [s.caja(-1.9 + k, d - .7, .1, .86, .05, 2.0, '#ffe3ef', b_=.02) for k in (-.46, .46)]; [s.bola(-1.9 + k, d - .75, 1.1, .035, '#ff4f93', 8) for k in (-.1, .1)]
        s.placa([(1 + .5 * math.cos(t), 1.15 + .95 * math.sin(t)) for t in (6.2832 * k / 36 for k in range(36))], d - .08, .06, '#ff8fbd'); s.placa([(1 + .43 * math.cos(t), 1.15 + .88 * math.sin(t)) for t in (6.2832 * k / 36 for k in range(36))], d - .1, .01, lambda p: mez('#d5ecf5', '#ffffff', max(0, min(1, (p.z + p.x - .6) / 2.4))), .6)
        s.bulto(2.6, d - .8, .4, .55, '#ffd34d', ach=.75, ruido=.05)
    with s.en(giro=180):
        s.caja(-1.6, d - .25, 0, 2.2, .4, 1.3, '#ffffff', b_=.03); [s.caja(-2.55 + i * .16, d - .42, .75, .12, .24, s.r.uniform(.3, .42), ('#ff7ab0', '#7fd4ff', '#ffd34d', '#b58cff', '#8fdcae')[i % 5]) for i in range(12)]; s.caja(-2.2, d - .3, 1.3, .55, .3, .34, '#d9d4e4', b_=.05); [s.torno(-2.2 + k, d - .47, [(.09, 1.42), (.02, 1.5)], '#4b4454', 10) for k in (-.13, .13)]; s.caja(1.8, d - .06, 0, 1.05, .1, 2.15, '#ffffff', b_=.02); s.bola(1.45, d - .16, 1.05, .045, '#d9b26a', 8)
    for x in (-2, 2):
        for y in (-2, 2): s.lampara(x, y, 2.6, '#fff4e0', .13, h, .4)

def shopping(s):
    R = 10
    def piso(p): r = math.hypot(p.x, p.y); return '#fbf4ec' if (math.floor(p.x) + math.floor(p.y)) % 2 else '#f1e6da'
    s.torno(0, 0, [(3.3, .006), (2.8, .006)], '#f4c3a4', 48, cierra=False); s.suelo(piso, 14, .5, 0, 8, borde=(-7.5, 7.5, -7.5, 7.5)); P = ['#ff8fb4', '#7fcfd6', '#ffc56e', '#b79cf0']
    for i, w, d in s.lados(15, 15):
        for piso_ in (0, 3.6):
            for k, x in enumerate((-5, 0, 5)):
                c = P[(i + k + (piso_ > 0)) % 4]; z = piso_; dd = d if z else 5.6
                s.panio(x - 2.5, x + 2.5, z, z + 3.6, dd, '#fdf6ee', 5, 4); s.panio(x - 1.95, x + 1.95, z + .3, z + 2.35, dd - .03, lambda p: mez('#fff0d8', '#ffffff', (p.z % 3.6) / 2.4), 4, 3, .72); s.caja(x, dd - .12, z + 2.45, 4.1, .24, .62, c, b_=.04)
                (s.estrella if (i + k) % 3 == 0 else s.corazon if (i + k) % 3 == 1 else lambda *a, **q: s.bola(a[0], a[1], a[2], a[3] * .8, a[4], 14, .3))(x, dd - .29, z + 2.76, .21, '#ffffff', .4)
                for l in (-2.1, 2.1): s.caja(x + l, dd - .1, z, .26, .22, 2.5, '#ffffff', b_=.03)
                if not z:  # maniquíes y bolsos en vidriera
                    for q in (-1.05, .95):
                        g = s.r.choice(P + ['#ffffff', '#3b3157']); s.cil(x + q, dd - .35, 0, .3, .2, '#ffffff', 20); s.cil(x + q, dd - .35, .2, .015, .75, '#c9b9a8', 6); s.torno(x + q, dd - .35, [(.32, .55), (.13, 1.12), (.17, 1.36), (.11, 1.5), (.045, 1.54), (.045, 1.62)], g, 14); s.bola(x + q, dd - .35, 1.72, .1, '#f3e7da', 12, ach=1.2)
                    s.caja(x, dd - .3, 0, .6, .4, .5, '#ffffff', b_=.03); s.caja(x, dd - .3, .5, .34, .16, .24, P[(i + k + 2) % 4], b_=.03); s.aro(x, dd - .3, .74, .09, .012, P[(i + k + 2) % 4], 12, 5, 0, 'y', 0, 180)
        s.caja(0, 5.35, 3.35, 15, .5, .28, '#ffffff'); s.tubo([(-5.2, 5.15, 4.55), (5.2, 5.15, 4.55)], .04, '#d9b26a', 8); s.panio(-5.2, 5.2, 3.65, 4.5, 5.16, '#cfe8ee', 10, 1, .5)
        with s.en(giro=45): s.planta(0, 5.2, 1.8, '#ffffff'); s.torno(0, 5.2, [(.5, 0), (.55, .32), (.45, .34)], '#d9a18a', 20)
    for x in range(-3, 4):  # techo de vidrio
        s.caja(x * 2.4, 0, 7.4, .14, 15, .16, '#ffffff', base=True); s.caja(0, x * 2.4, 7.4, 15, .14, .16, '#ffffff', base=True)
    s.cara([(-7.5, -7.5, 7.6), (-7.5, 7.5, 7.6), (7.5, 7.5, 7.6), (7.5, -7.5, 7.6)], '#bfe6fa', 1, parte=False)
    for g in (30, 150, 210, 330):
        with s.en(giro=g): s.caja(0, 3.5, .32, 1.6, .45, .12, '#d9a878', b_=.04, base=True); [s.caja(k, 3.5, 0, .1, .4, .32, '#ffffff') for k in (-.6, .6)]

def disco(s):
    def piso(p): i, j = math.floor(p.x / .8 + .5), math.floor(p.y / .8 + .5); return ('#ff3f9c', '#6a4bff', '#1fb8ff', '#ffb52e', '#b03cff')[(i * 2 + j * 3) % 5]
    n = 6
    for i in range(-n, n + 1):
        for j in range(-n, n + 1): c = piso(V((i * .8, j * .8, 0))); s.cara([(i * .8 - .385, j * .8 - .385, 0), (i * .8 + .385, j * .8 - .385, 0), (i * .8 + .385, j * .8 + .385, 0), (i * .8 - .385, j * .8 + .385, 0)], osc(c, .62 + .38 * s.r.random()), 1, parte=False)
    s.suelo('#17101f', 9, .8, -.004, 6, borde=(-5.6, 5.6, -5.6, 5.6))
    for i, w, d in s.lados(11.2, 11.2):
        s.panio(-d, d, 0, 5, d, lambda p: mez('#4a2170', '#170d26', p.z / 4.5), 14, 7)
        for x in (-4.6, -2.3, 2.3, 4.6): s.neon([(x, d - .08, .2), (x, d - .08, 3.7)], ('#ff4fa8', '#3fd0ff')[(i + int(abs(x))) % 2], .035, f=.45)
    d = 5.6
    s.caja(0, d - 1.1, 0, 3.6, 1.0, .5, '#2b1c40', b_=.04); s.caja(0, d - 1.3, .5, 2.3, .55, .95, '#4b2f78', b_=.05); s.neon([(-1.1, d - 1.6, .62), (1.1, d - 1.6, .62)], '#ff4fa8', .025); s.neon([(-1.1, d - 1.6, 1.32), (1.1, d - 1.6, 1.32)], '#3fd0ff', .025)  # cabina
    for x in (-.65, .65): s.cil(x, d - 1.3, 1.45, .24, .03, '#17101f', 24); s.cil(x, d - 1.3, 1.48, .08, .01, '#ffb52e', 14, luz=.6)
    s.persona(0, d - .85, .45, 0, '#ffb52e')
    for x in (-2.7, 2.7):
        s.caja(x, d - .7, 0, 1.0, .8, 2.3, '#17101f', b_=.05)
        for z, r in ((.55, .33), (1.3, .33), (1.95, .18)): s.aro(x, d - 1.12, z, r, .035, '#5a4a78', 22, 6, 0, 'y'); s.placa([(x + r * .85 * math.cos(t), z + r * .85 * math.sin(t)) for t in (6.2832 * k / 20 for k in range(20))], d - 1.11, .01, '#33264a')
    s.cil(0, 1.2, 4.0, .01, 1.0, '#8d8396', 5)  # bola de espejos
    m = 14
    for j in range(m):
        for i in range(24):
            A = lambda i, j: (.48 * math.cos(6.2832 * i / 24) * math.cos(math.pi * (j / m - .5)), 1.2 + .48 * math.sin(6.2832 * i / 24) * math.cos(math.pi * (j / m - .5)), 3.6 + .48 * math.sin(math.pi * (j / m - .5))); s.cara([A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1)], s.r.choice(['#ffffff', '#d9d4ff', '#ffb8dc', '#a8e4ff', '#8d86b0', '#6d6690']), .9, parte=False)
    for i, w, d in s.lados(11.2, 11.2):
        if i == 0: continue
        for x in (-3.4, -1.2, 1.2, 3.4): s.persona(x + s.r.uniform(-.3, .3), d - 1.1 + s.r.uniform(-.4, .3), 0, s.r.uniform(-60, 60))
        if i == 2: s.caja(0, d - .3, 0, 3, .3, 2.5, '#2b1c40'); [s.cil(-1.2 + k * .2, d - .52, .95 + (k % 2) * .55, .04, .28, ('#ff4fa8', '#3fd0ff', '#ffb52e', '#8fdc7a')[k % 4], 8, .02, .8) for k in range(13)]
    for i in range(140): a, z = s.r.uniform(0, 6.283), s.r.uniform(.5, 4.4); x, y = 5.5 * math.cos(a) * 1.0, 5.5 * math.sin(a); k = max(abs(x), abs(y)); x, y = x / k * 5.55, y / k * 5.55; s.bola(x, y, z, .035, s.r.choice(['#ffffff', '#ffb8dc', '#a8e4ff']), 5, 1)
    s.foco(0, 0, 4, '#c08cff', .8, 7)

def pileta(s):
    def piso(p):
        if 3.0 < p.y < 11 and -9 < p.x < 9: return mez('#8ff0ee', '#35bfe0', min(1, (p.y - 3) / 6))
        return '#8cc56a' if not (abs(p.x) < 13 and -7 < p.y < 15) else '#f6ede2' if (math.floor(p.x) + math.floor(p.y)) % 2 else '#eadccb' if abs(p.x) < 13 and -7 < p.y < 15 else '#8cc56a'
    s.suelo(piso, 60, .5, 0, 13); s.caja(0, 2.95, 0, 18.6, .35, .09, '#ffffff', b_=.02); s.caja(0, 11.1, 0, 18.6, .35, .09, '#ffffff')
    for x in (-9.1, 9.1): s.caja(x, 7, 0, .35, 8.4, .09, '#ffffff')
    for i in range(26): s.caja(s.r.uniform(-8.5, 8.5), s.r.uniform(3.5, 10.6), .008, s.r.uniform(.5, 1.6), .06, .008, '#e2ffff', .6)
    for x, y, c, c2 in ((-1.7, 5.2, '#ff6fa3', '#ffffff'), (2.1, 6.4, '#ffc83d', '#ff8f3d')):  # inflables
        for k in range(8): s.aro(x, y, .1, .42, .14, c if k % 2 else c2, 6, 9, 0, 'z', k * 45, k * 45 + 45.01)
    with s.en(4.4, 5.0, 0, 200): s.bulto(0, 0, .2, .5, '#ff8fbd', ach=.5, ruido=.02); s.tubo([(0, -.4, .3), (0, -.55, .7), (0, -.45, 1.05), (0, -.65, 1.12)], [.12, .09, .09, .06], '#ff8fbd', 10); s.bola(0, -.55, 1.1, .12, '#ff8fbd', 10); s.tubo([(0, -.62, 1.1), (0, -.78, 1.0)], [.05, .02], '#33264a', 6)
    for l in (-.25, .25): s.tubo([(3.2 + l, 2.7, 0), (3.2 + l, 2.7, .8), (3.2 + l, 3.0, .95), (3.2 + l, 3.3, .7), (3.2 + l, 3.3, 0)], .025, '#dfe7ea', 8)
    s.caja(-4.6, 11.8, 0, .5, 1, 1.0, '#ffffff'); s.caja(-4.6, 10.8, 1.0, .55, 2.6, .08, '#36b5c9', base=True)
    for x, y, g, c in ((-3.6, 1.6, 90, '#ff8fbd'), (-3.6, -1, 90, '#ffd34d'), (3.9, .6, -90, '#7fd4ff'), (3.9, -1.8, -90, '#ffffff'), (-1.6, -3.9, 180, '#b79cf0'), (1.6, -3.9, 180, '#ff9f6e')): s.reposera(x, y, g, c)
    for x, y, c in ((-4.3, .3, '#ff6fa3'), (4.6, -.6, '#36b5c9'), (0, -4.6, '#ffb52e')): s.sombrilla(x, y, c)
    for x, y in ((-5.8, 12.5), (-1.5, 13), (3.4, 12.6), (7.5, 13), (-10.5, 5), (10.7, 6), (-9, -3), (9.4, -4), (-4, -8), (4.5, -8)): s.palmera(x, y, s.r.uniform(3.8, 5.4), hojas=9)
    for i in range(-9, 10): s.bulto(i * 1.4, 14.6, .5, .95, s.r.choice(['#4f9a4a', '#63ad52', '#458c55']), ach=.8, n=9); s.bulto(i * 1.6, -9.4, .5, 1.0, s.r.choice(['#4f9a4a', '#63ad52', '#458c55']), ach=.8, n=9)
    s.edificio(0, -14, 15, 4, 4.8, '#ffffff', '#8fd4e8', 180); s.edificio(0, 21, 18, 4, 7.6, '#ffd9c4', '#8fd4e8'); s.cielo_nubes(8)

def yate(s):
    s.suelo(lambda p: mez('#2fb3d6', '#1c86c0', min(1, math.hypot(p.x, p.y) / 40)), 70, 2, -1.6, 8, nitido=False)
    B = [(-3.1, -7), (3.1, -7), (3.2, 0), (2.8, 4), (1.7, 7.2), (0, 9.2), (-1.7, 7.2), (-2.8, 4), (-3.2, 0)]; n = 30
    def ancho(y): return 3.15 if y < 0 else max(.04, 3.2 * math.sqrt(max(0, 1 - (y / 9.2) ** 2.2)))
    for j in range(-14, 19):
        y0, y1 = j * .5, j * .5 + .5
        if y1 > 9.2: break
        for k in range(n): u, v = -1 + 2 * k / n, -1 + 2 * (k + 1) / n; c = mez('#d9a56e', '#c8915b', (k * 7 % 5) / 5); s.cara([(u * ancho(y0), y0, 0), (v * ancho(y0), y0, 0), (v * ancho(y1), y1, 0), (u * ancho(y1), y1, 0)], c, parte=False)
        for l in (-1, 1): a, b = ancho(y0) * l, ancho(y1) * l; P = [(a, y0, 0), (b, y1, 0), (b, y1, .22), (a, y0, .22)]; s.cara(P, '#ffffff', doble=True, parte=False); s.cara([(a, y0, .2), (b, y1, .2), (b * .8, y1, -1.7), (a * .8, y0, -1.7)], '#ffffff', doble=True, parte=False)
    for z, r in ((1.0, .03), (.6, .015)):
        for l in (-1, 1): s.tubo([(l * ancho(y), y, z) for y in [-6.5 + .55 * i for i in range(29) if -6.5 + .55 * i < 9.1]], r, '#f3f7f8', 6)
    for y in [-6.5 + 1.3 * i for i in range(12)]:
        for l in (-1, 1): s.cil(l * ancho(y), y, .2, .02, .8, '#f3f7f8', 6)
    s.caja(0, 5.1, 0, 2.6, 1.7, .32, '#ffffff', b_=.12); s.caja(0, 5.1, .32, 2.4, 1.5, .14, '#ffb3c9', b_=.06)  # solárium de proa
    for x in (-.7, .7): s.caja(x, 5.7, .46, .8, .28, .16, '#ffffff', b_=.07)
    s.cil(0, 8.2, 0, .03, 1.7, '#ffffff', 6); s.cara([(0, 8.2, 1.65), (.75, 8.25, 1.5), (0, 8.2, 1.25)], '#ff5d8f', doble=True)
    s.caja(0, -5.1, 0, 4.6, 2.6, 1.2, '#ffffff', b_=.15); s.caja(0, -5.1, 1.2, 4.3, 2.4, .8, '#29485e', b_=.1); s.caja(0, -5.1, 2.0, 4.9, 3.4, .16, '#ffffff', b_=.06, base=True); s.caja(0, -5.4, 2.16, 2.2, 1.6, .55, '#ffffff', b_=.12); s.cil(0, -5.6, 2.7, .035, 1.6, '#ffffff', 6); s.aro(0, -5.6, 3.6, .35, .04, '#e8eef0', 16, 6, eje='z'); [s.caja(x, -3.78, .4, .7, .05, .5, '#8fd4e8', .5) for x in (-1.5, 0, 1.5)]
    s.sofa(-2.35, 1.2, 90, '#ffffff', 1.7, '#36b5c9'); s.sofa(2.35, 1.2, -90, '#ffffff', 1.7, '#ff8fbd'); s.aro(2.6, -2.4, .75, .3, .07, '#ff6b52', 20, 8, eje='x')
    s.mesa(-2.2, -1.2, .36, .55); s.cil(-2.2, -1.2, .55, .04, .16, '#ffd34d', 10, .06, .3); s.cil(-2.05, -1.1, .55, .04, .16, '#ff7ab0', 10, .06, .3)
    for x, y, k in ((-24, 36, 5), (14, 44, 6.5), (30, 28, 4.5), (-34, -14, 5), (20, -38, 6)):  # islas
        s.bulto(x, y, -1.8, k, '#5aa45e', ach=.42, ruido=.2); s.bulto(x, y, -1.9, k * 1.25, '#f3dfae', ach=.12, ruido=.06); 
        for i in range(3): s.palmera(x + s.r.uniform(-k, k) * .5, y - k * .9, 4, hojas=7, k=1.2)
    for x, y in ((-13, 27), (9, 24), (-20, -18), (16, 6)):
        with s.en(x, y, -1.5, s.r.uniform(0, 360)): s.placa([(-1.4, 0), (1.5, 0), (2, .55), (-1.7, .55)], -.3, .6, '#ffffff'); s.cara([(.05, 0, .7), (1.6, 0, .9), (.05, 0, 4.2)], '#ffffff', .4, doble=True); s.cara([(-.05, 0, .7), (-.05, 0, 3.7), (-1.3, 0, .9)], s.r.choice(['#ff8f6b', '#ffd34d', '#7fcfd6']), .4, doble=True)
    s.cielo_nubes(10)

def centro(s):
    def piso(p):
        if 3.4 < p.y < 9.6: return '#fff0c8' if abs(p.y - 6.5) < .09 and math.floor(p.x / 1.1) % 2 else '#f0ecf5' if abs(p.x) < 1.9 and math.floor(p.y / .45) % 2 else '#373148'
        return '#6d6484' if (math.floor(p.x / .9) + math.floor(p.y / .9)) % 2 else '#645b7a'
    s.suelo(piso, 45, .45, 0, 10); s.caja(0, 3.4, 0, 80, .16, .1, '#8d84a5')
    N = ['#ff4fa8', '#3fd0ff', '#ffb52e', '#7dff9c', '#b58cff']; V_ = ['#ffd98a', '#ffe9b8', '#3b3157', '#3b3157', '#8fd0ff', '#ffb3c7']
    for lado, d in ((0, 13), (180, 8)):
        with s.en(giro=lado):
            x = -26
            while x < 26:
                a = s.r.uniform(3.6, 5.2); h = s.r.uniform(6, 13) if lado == 0 else s.r.uniform(5, 9); s.edificio(x + a / 2, d, a - .1, 4, h, s.r.choice(['#4b3a78', '#5a3a6e', '#39406f', '#6a3f66']), V_, 0, '#2c2447', 1, .92, 1.35); c = s.r.choice(N)
                s.caja(x + a / 2, d - 2.06, .1, a * .8, .1, 2.0, '#fff1cf', .8); s.caja(x + a / 2, d - 2.3, 2.15, a * .85, .5, .4, c, .75); s.foco(x + a / 2, d - 3, 1.7, c, .8, 5); k = s.r.randrange(4)
                if k == 0: s.estrella(x + a / 2, d - 2.4, 3.5, .6, s.r.choice(N), 1)
                elif k == 1: s.corazon(x + a / 2, d - 2.4, 3.5, .55, s.r.choice(N), 1)
                elif k == 2: [s.neon([(x + a * .85, d - 2.35, 2.9 + j * .6), (x + a * .85, d - 2.35, 3.3 + j * .6)], s.r.choice(N), .09, f=.2) for j in range(4)]
                else: s.aro(x + a / 2, d - 2.35, 3.5, .55, .07, s.r.choice(N), 24, 6, 1, 'y'); s.aro(x + a / 2, d - 2.35, 3.5, .33, .05, s.r.choice(N), 20, 6, 1, 'y')
                x += a
    for x, y, c, l in ((-5.2, 5, '#ffcf3d', 1), (3.6, 8, '#ff5d6e', -1), (9.5, 5, '#5fc4e0', 1), (-12, 8, '#d9d4e4', -1)):  # autos genéricos
        with s.en(x, y, 0, 0 if l > 0 else 180):
            s.caja(0, 0, .22, 3.6, 1.55, .55, c, b_=.16, base=True); s.caja(-.1, 0, .72, 2.0, 1.35, .55, '#2b3350', b_=.2); s.caja(-.1, 0, 1.2, 1.5, 1.2, .08, c, b_=.03); [s.caja(1.78, k, .45, .08, .28, .16, '#fff6cf', 1) for k in (-.5, .5)]; [s.caja(-1.79, k, .47, .06, .28, .13, '#ff3f4f', 1) for k in (-.5, .5)]
            for i in (-1.1, 1.1):
                for k in (-.78, .78): s.aro(i, k, .32, .24, .09, '#17141c', 14, 7, eje='y'); s.aro(i, k, .32, .1, .06, '#c9c4cf', 10, 5, eje='y')
    for x in (-7.5, -2.9, 2.9, 7.5): s.farol(x, 3.0, 3.4); s.foco(x, 2.7, 3.1, '#ffe2a8', .8, 5)
    for x in (-6, -2, 2, 6): s.farol(x, -4.4, 3.3); s.foco(x, -4, 3, '#ffd9a0', .7, 5)
    for x, y in ((-4.4, 2.9), (4.6, 2.8), (-3.4, -4.2), (3.6, -4.6), (.5, -5), (-8, 2.4)): s.persona(x, y, 0, s.r.uniform(0, 360))
    for i in range(70): a, e = s.r.uniform(0, 6.28), s.r.uniform(.3, 1.2); s.bola(60 * math.cos(a) * math.cos(e), 60 * math.sin(a) * math.cos(e), 60 * math.sin(e), .13, '#ffffff', 4, 1)
    s.bola(-14, 48, 27, 2.6, '#fff3cf', 18, 1)

def terraza(s):
    s.suelo(tablas('#c99a6e', '#b98a5f', .16), 9, .4, 0, 7, borde=(-6, 6, -6, 6)); Z = -9
    for i, w, d in s.lados(12, 12):
        s.panio(-6, 6, .1, .95, d - .05, '#d4e6ea', 6, 1, .35); s.tubo([(-6, d - .05, 1.0), (6, d - .05, 1.0)], .035, '#ffffff', 8); [s.cil(x, d - .05, 0, .025, 1.0, '#ffffff', 6) for x in range(-6, 7, 2)]
        for x in (-4.4, -2.9, 2.9, 4.4): s.caja(x, d - .55, 0, 1.2, .45, .45, '#f7efe6', b_=.03); [s.bulto(x + k, d - .55, .62, .28, s.r.choice(['#5a9c50', '#6cb05a', '#c96aa0', '#e88fb8']), n=8) for k in (-.35, 0, .35)]
        for k in range(8):  # ciudad abajo al atardecer
            x = -28 + k * 8 + s.r.uniform(-2, 2); h = s.r.uniform(4, 16); s.edificio(x, d + s.r.uniform(14, 26), 6, 5, h, s.r.choice(['#b77a9c', '#a0709f', '#c98a90', '#8d6aa6']), ['#ffe2a8', '#ffc58a', '#8a6296', '#7d5a90'], 0, None, .8, .85, 1.7)
    for x in (-3.6, 3.6):
        for y in (-3.6, 3.6): s.caja(x, y, 0, .12, .12, 2.9, '#ffffff')
    for y in (-3.6, 3.6): s.caja(0, y, 2.85, 7.5, .12, .16, '#ffffff', base=True)
    for i in range(9): s.caja(-3.6 + i * .9, 0, 3.0, .07, 7.8, .14, '#ffffff', base=True)
    for l in range(-3, 4):
        for i in range(17): t = i / 16; x, y, z = -3.6 + 7.2 * t, l * 1.2, 2.82 - .35 * math.sin(math.pi * t); s.bola(x, y, z, .045, '#fff0b8', 7, 1)
        s.tubo([(-3.6 + 7.2 * t / 8, l * 1.2, 2.86 - .35 * math.sin(math.pi * t / 8)) for t in range(9)], .008, '#4b3a50', 3); s.foco(0, l * 1.2, 2.4, '#ffdca0', .32, 4.5)
    s.sofa(-1.3, 4.3, 0, '#f6d6c8', 2.0, '#d9708a'); s.mesa(.9, 3.6, .42, .45, '#ffffff'); s.cil(.85, 3.6, .45, .05, .2, '#ffd98a', 10, luz=1); s.foco(.85, 3.4, .8, '#ffc56e', .4, 2); s.silla(2.0, 3.7, -40, '#e9a08f')
    s.sofa(-4.1, -.6, 90, '#f6d6c8', 1.9, '#e8b04d'); s.sofa(4.1, .4, -90, '#f6d6c8', 1.9, '#8fb9c9'); s.mesa(-1.6, -3.6); s.silla(-2.4, -3.6, 90); s.silla(-.8, -3.6, -90); s.mesa(1.9, -3.8); s.silla(1.1, -3.8, 90); s.silla(2.7, -3.8, -90); s.planta(3.1, 3.2, 1.6, '#d98a6e'); s.planta(-3.1, 3.0, 1.4, '#ffffff'); s.planta(-3.2, -3.1, 1.5, '#d98a6e')
    s.bola(6, 60, 6, 5.5, '#ffe3a0', 24, 1); s.cielo_nubes(7, 50, (12, 22), (2.5, 4.5), '#ffd0bf')

def cafeteria(s):
    a, b, h = 10, 9.4, 3.2; s.cuarto(a, b, h, ['#ffe0d2', '#fdf3e4', '#bfe0d8', '#fdf3e4'], baldosas('#fffaf3', '#a9d6cc', .45), '#fffaf3', '#ffffff', .45); d = b / 2
    s.caja(0, d - 1.25, 0, 4.8, .7, 1.0, '#8fd0c4', b_=.04); [s.caja(-2.2 + k * .4, d - 1.61, .1, .05, .03, .8, '#ffffff') for k in range(12)]; s.caja(0, d - 1.25, 1.0, 5.0, .85, .07, '#fffaf3', b_=.02, base=True)
    s.caja(1.4, d - 1.25, 1.07, 1.5, .55, .5, '#d8eef0', .3, .03); [s.torno(.9 + k * .33, d - 1.5, [(.1, 1.1), (.12, 1.2), (.07, 1.3)], ('#ff9cc0', '#fff0d0', '#a8623c', '#ffd34d')[k], 10) for k in range(4)]
    s.caja(-1.5, d - 1.2, 1.07, .75, .5, .5, '#e2667f', b_=.06); s.caja(-1.5, d - 1.47, 1.14, .5, .04, .1, '#f3f0ec'); [s.cil(-1.68 + k * .18, d - 1.3, 1.57, .055, .1, '#ffffff', 10) for k in range(3)]; s.persona(-.3, d - .65, .1, 0, '#fffaf3')
    for z in (1.75, 2.25):
        s.caja(0, d - .16, z, 4.4, .3, .05, '#c98f5e', base=True)
        for k in range(16): x = -2.05 + k * .275; q = s.r.randrange(3); c = s.r.choice(['#ff9cc0', '#8fd0c4', '#ffd98a', '#ffffff', '#c98f5e']); s.cil(x, d - .16, z + .05, .07, s.r.uniform(.14, .26), c, 10) if q else s.torno(x, d - .16, [(.05, z + .05), (.08, z + .15)], c, 10)
    s.placa([(-.95 + (.2 * math.cos(t) if False else 0) + x, z) for x, z in ((0, 2.62), (1.9, 2.62), (1.9, 3.05), (0, 3.05))], d - .04, .03, '#e2667f'); s.texto('CAFÉ', 0, d - .09, 2.7, .27, '#ffffff', .8)
    for x in (-1.6, 0, 1.6): s.torno(x, d - 1.9, [(.2, 2.05), (.06, 2.28)], '#e2667f', 16); s.bola(x, d - 1.9, 2.08, .08, '#fff0c4', 10, 1); s.cil(x, d - 1.9, 2.28, .008, .92, '#4b3a3a', 4); s.foco(x, d - 1.95, 1.9, '#ffe6b8', .55, 3.5)
    for x in (-2.1, -.9, 2.3): s.torno(x, d - 2.05, [(.17, 0), (.15, .03), (.03, .05), (.03, .66)], '#c9c4cf', 12); s.torno(x, d - 2.05, [(.18, .66), (.2, .7), (.18, .76)], '#ff9cc0', 16)
    for g, w in ((-90, a / 2), (90, a / 2)):
        with s.en(giro=g):
            s.ventana(-1.7, .95, 2.4, 1.7, w, lambda p: mez('#fff2dc', '#a8dcf5', (p.z - .95) / 1.7)); s.ventana(1.7, .95, 2.4, 1.7, w, lambda p: mez('#fff2dc', '#a8dcf5', (p.z - .95) / 1.7))
            for x in (-1.7, 1.7): s.mesa(x, w - 1.3, .42, .72); s.silla(x - .75, w - 1.3, 90, '#ff9cc0'); s.silla(x + .75, w - 1.3, -90, '#8fd0c4'); s.cil(x, w - 1.3, .72, .05, .09, '#ffffff', 10); s.torno(x + .18, w - 1.2, [(.12, .72), (.13, .74)], '#ffffff', 14)
    with s.en(giro=180): s.caja(0, d - .06, 0, 1.3, .1, 2.3, '#ffffff', b_=.02); s.panio(-.48, .48, .5, 2.1, d - .13, '#bfe6fa', 2, 3, .8); s.cuadro(-2.4, 1.2, .9, 1.1, d, '#ffd98a'); s.corazon(-2.4, d - .08, 1.8, .26, '#e2667f'); s.cuadro(2.4, 1.2, .9, 1.1, d, '#ff9cc0'); s.estrella(2.4, d - .08, 1.8, .3, '#fffaf3'); s.planta(3.6, d - .6, 1.5, '#ffffff'); s.planta(-3.7, d - .6, 1.5, '#e2667f')

def pasillo(s):
    a, b, h = 7.2, 16, 3.3; s.cuarto(a, b, h, ['#fdf3dc', '#fdf3dc', '#fdf3dc', '#fdf3dc'], lambda p: '#f1f4f4' if (math.floor(p.x / .5) + math.floor(p.y / .5)) % 2 else '#e2e9ea', '#ffffff', None, .5)
    for l in (-1, 1): s.caja(l * 1.75, 0, 0, .12, 16, .006, '#ffd34d')
    for l in (-1, 1):
        with s.en(giro=-90 * l):
            for i in range(-9, 10):
                x = i * .56
                if (i * l) % 7 == 5: s.caja(x, 3.42, 0, .52, .1, 2.1, '#8fc4d6'); continue
                c = '#ff7f9f' if (i // 3) % 2 else '#4fb8c4'; s.caja(x, 3.33, .08, .53, .5, 1.95, c, b_=.02); [s.caja(x, 3.07, 1.62 + k * .08, .26, .02, .03, osc(c, .6)) for k in range(4)]; s.caja(x + .17, 3.06, 1.0, .05, .05, .16, '#f1ede4'); s.caja(x - .02, 3.07, 1.33, .15, .015, .09, '#fffaf0')
            for i in range(-2, 3): s.cuadro(i * 2.3, 2.3, 1.5, .55, 3.6, ('#ffd98a', '#cfe8ee', '#ffd0dc', '#d5f0c9', '#e0d4f7')[i + 2], '#c98f5e'); (s.estrella if i % 2 else s.corazon)(i * 2.3, 3.53, 2.62, .16, '#ff5d8f'); s.caja(i * 2.3 + .45, 3.54, 2.5, .3, .02, .2, '#ffffff')
    for g in (0, 180):
        with s.en(giro=g):
            d = 8; s.caja(0, d - .08, 0, 2.7, .14, 2.5, '#3f7f9c', b_=.02)
            for l in (-1, 1): s.caja(l * .63, d - .18, .04, 1.2, .08, 2.35, '#5fb0c9', b_=.02); s.panio(l * .63 - .35, l * .63 + .35, 1.25, 2.1, d - .24, '#e9f7ff', 2, 2, .9); s.caja(l * .16, d - .28, 1.0, .06, .08, .35, '#f1ede4')
            s.caja(0, d - .14, 2.6, 1.0, .1, .28, '#4fae6a', .7); s.placa([(-.15, 2.7), (.1, 2.7), (.1, 2.66), (.25, 2.74), (.1, 2.82), (.1, 2.78), (-.15, 2.78)], d - .22, .02, '#ffffff', 1); s.texto('BAILE DE PRIMAVERA', 0, d - 1.5, 2.72, .2, '#ff5d8f', .3)
            for i in range(22): x = -3.4 + i * .32; s.cara([(x, 4.2, 3.1), (x + .32, 4.2, 3.1), (x + .16, 4.2, 2.78)], ('#ff7f9f', '#ffd34d', '#4fb8c4', '#ffffff')[i % 4], .15, doble=True)
    for y in range(-6, 7, 3): s.caja(0, y, 3.22, 1.5, .4, .08, '#ffffff', 1, base=True); s.foco(0, y, 3.0, '#fffaf0', .55, 5)
    for x, y, g in ((-2.75, 5.2, 70), (2.7, 4.2, -80), (2.75, -4.5, -100), (-2.7, -5.4, 100)): s.persona(x, y, 0, g)
    s.torno(-3.0, 2.0, [(.2, 0), (.24, .7), (.2, .72)], '#4fae6a', 16)

def campus(s):
    def piso(p):
        r = math.hypot(p.x, p.y)
        if r < 3.2 or abs(p.x) < 1.5 or (abs(p.y) < 1.3): return '#ecd9c0' if (math.floor(p.x) + math.floor(p.y)) % 2 else '#e2ccb0'
        return mez('#86c65f', '#76b854', (math.floor(p.x / 1.5) * 3 + math.floor(p.y / 1.5) * 5) % 4 / 4)
    s.suelo(piso, 60, .5, 0, 9)
    with s.en(0, 17, 0):  # edificio con columnas y reloj
        s.caja(0, 1.5, 0, 20, 5, 6, '#c9705a'); s.caja(0, 1.5, 6, 20.6, 5.6, .35, '#fff6ea'); [s.caja(0, -1.4 - k * .35, 0, 7.4 + k * .5, .4 + .7 * 0 + .35, .6 - k * .2, '#f1e6d6') for k in range(3)]; [s.torno(x, -1.4, [(.32, .6), (.24, .75), (.2, 4.6), (.32, 4.8)], '#fff6ea', 14) for x in (-2.9, -1, 1, 2.9)]; s.caja(0, -1.3, 4.8, 7, 1.3, .35, '#fff6ea', base=True); s.placa([(-3.6, 5.15), (3.6, 5.15), (0, 6.9)], -1.9, 1.4, '#fff6ea'); s.placa([(-2.5, 5.35), (2.5, 5.35), (0, 6.55)], -1.93, .02, '#e8b48f')
        s.caja(0, 1.5, 6.3, 2.3, 2.3, 3.2, '#c9705a'); s.caja(0, 1.5, 9.5, 2.7, 2.7, .25, '#fff6ea'); s.torno(0, 1.5, [(1.5, 9.75), (.15, 11.6), (0, 12.6)], '#5fa39a', 4 * 4); s.placa([(.75 * math.cos(t), 8 + .75 * math.sin(t)) for t in (6.2832 * k / 28 for k in range(28))], .3, .05, '#fff6ea'); s.caja(.0, .27, 8, .07, .03, .55, '#4b3a3a'); s.caja(.2, .27, 7.97, .45, .03, .07, '#4b3a3a')
        for x in (-8.3, -6.6, -4.9, 4.9, 6.6, 8.3):
            for z in (1.0, 3.6): s.caja(x, -1.02, z, 1.0, .08, 1.6, '#8fc9de'); s.caja(x, -1.06, z - .1, 1.2, .2, .1, '#fff6ea'); s.caja(x, -1.06, z + 1.6, 1.2, .16, .12, '#fff6ea')
        s.caja(0, -.97, .6, 1.7, .1, 2.7, '#7a4a35')
    s.edificio(-19, 2, 14, 5, 6.5, '#d98a6e', '#8fc9de', 90); s.edificio(19, -2, 14, 5, 6.5, '#d98a6e', '#8fc9de', -90); s.edificio(0, -20, 18, 5, 5.5, '#e0a27f', '#8fc9de', 180)
    for x, y in ((-4.3, 6), (4.4, 7), (-7, 10.5), (7.4, 11), (-9, 4), (9.5, 3), (-5, -5), (5.4, -6), (-10, -7), (10, -9), (-3.5, -11), (4, -12)): s.arbol(x, y, s.r.uniform(3.6, 4.8), s.r.choice(['#5aa84c', '#6cb851', '#4d9a50']))
    for g in (28, 152, 208, 332):
        with s.en(giro=g): s.caja(0, 3.7, .38, 1.6, .42, .07, '#a86f47', b_=.02, base=True); s.caja(0, 3.92, .6, 1.6, .06, .32, '#a86f47', b_=.02, base=True); [s.caja(k, 3.75, 0, .08, .4, .4, '#4b5a5a') for k in (-.6, .6)]
    for x, y in ((-1.9, 4.6), (1.9, 4.6), (-1.9, -4.6), (1.9, -4.6)): s.farol(x, y, 2.9, prende=.4)
    for x, y in ((-1.0, 8.6), (.6, 9.4), (-5.4, 1), (5.8, -.4), (.8, -7.6), (-3, 7)): s.persona(x, y, 0, s.r.uniform(0, 360))
    for i in range(40): a, r = s.r.uniform(0, 6.28), s.r.uniform(4, 8); x, y = r * math.cos(a), r * math.sin(a); abs(x) > 1.8 and abs(y) > 1.6 and s.flor(x, y, s.r.choice(['#ff8fbd', '#ffffff', '#ffd34d']), .18, .9)
    s.cielo_nubes(8)

def oficina(s):
    a, b, h = 11, 10, 3.1; s.cuarto(a, b, h, ['#eef2f5', '#dfe9ef', '#eef2f5', '#f6e3d3'], lambda p: mez('#8f9fb5', '#8595ab', (math.floor(p.x) + math.floor(p.y)) % 2), '#ffffff', '#ffffff', .4); d = 5
    s.panio(-4.6, 4.6, .5, 2.8, d - .02, lambda p: mez('#ffe9d2', '#8fcdf2', min(1, (p.z - .5) / 2)), 12, 5, .95)
    for x in range(-4, 5):  # ciudad detrás del vidrio
        w = .9; z = s.r.uniform(.4, 1.5); s.panio(x * 1.0 - .4, x * 1.0 + .4, .5, .5 + z, d - .03, mez('#a8c4dc', '#c4d8e8', s.r.random()), 2, 3, .95); [s.panio(x + k - .06, x + k + .06, .6 + q * .25, .72 + q * .25, d - .035, '#eaf6ff', 1, 1, 1) for k in (-.2, .1) for q in range(int(z / .28))]
    for x in (-4.6, -2.3, 0, 2.3, 4.6): s.caja(x, d - .07, .45, .08, .1, 2.4, '#4b5a6b')
    s.caja(0, d - .07, .42, 9.3, .12, .08, '#4b5a6b'); s.caja(0, d - .07, 2.8, 9.3, .12, .08, '#4b5a6b')
    def puesto(x, y, g, c):
        with s.en(x, y, 0, g):
            s.caja(0, 0, .7, 1.6, .75, .05, '#fffaf3', b_=.015, base=True); [s.caja(k, 0, 0, .06, .7, .7, '#c98f5e') for k in (-.74, .74)]; s.caja(0, .12, .82, .62, .05, .4, '#2b2f3a', b_=.015, base=True); s.panio(-.28, .28, .85, 1.18, .09, lambda p: mez('#7fd4ff', '#b79cf0', (p.z - .85) / .33), 1, 1, .95); s.cil(0, .15, .75, .03, .08, '#2b2f3a', 6); s.caja(0, -.15, .75, .42, .14, .02, '#d9dee4'); s.cil(.55, -.05, .75, .045, .1, c, 10); s.caja(-.55, 0, .75, .25, .32, .06, c); s.caja(.55, .05, 0, .4, .55, .62, '#ffffff', b_=.02)
            with s.en(0, -.75, 0, 180): s.torno(0, 0, [(.28, 0), (.05, .08), (.03, .42)], '#4b5a6b', 10); s.caja(0, 0, .42, .48, .46, .08, c, b_=.03, base=True); s.caja(0, .22, .55, .44, .06, .55, c, b_=.03, base=True)
    puesto(-2.0, 3.6, 0, '#e58aa5'); puesto(1.9, 3.6, 0, '#5fb0a5'); puesto(-4.0, 0.4, 90, '#e8b04d'); puesto(4.0, .8, -90, '#7f9fcf'); puesto(-1.9, -3.8, 180, '#5fb0a5'); puesto(1.9, -3.8, 180, '#e58aa5')
    with s.en(giro=-90): s.caja(0, 5.35, .4, 3.2, .25, 2.0, '#ffffff', b_=.02); [s.caja(-1.45 + k * .19, 5.2, .5 + q * .62, .13, .2, s.r.uniform(.34, .5), s.r.choice(['#e58aa5', '#7f9fcf', '#e8b04d', '#5fb0a5', '#4b5a6b'])) for k in range(16) for q in range(3) if s.r.random() < .8]; s.planta(-2.6, 5, 1.6, '#ffffff'); s.planta(2.6, 5, 1.6, '#e8b04d')
    with s.en(giro=90): s.panio(-1.5, 1.5, 1.0, 2.3, 5.46, '#ffffff', 3, 2); [s.caja(-1.1 + k * .37, 5.43, 1.2, .24, .03, .2 + .12 * k, ('#e58aa5', '#7f9fcf', '#5fb0a5')[k % 3]) for k in range(6)]; s.planta(2.4, 5, 1.7, '#5fb0a5'); s.torno(-2.5, 5, [(.17, 0), (.17, .95)], '#ffffff', 14); s.torno(-2.5, 5, [(.15, .95), (.17, 1.0), (.17, 1.35), (.1, 1.42)], '#a8dcf5', 14, .3)
    with s.en(giro=180): s.caja(0, 4.95, 0, 1.1, .08, 2.2, '#c98f5e', b_=.02); s.cuadro(-2.6, 1.2, 1.4, .95, 5, '#ffd0b0'); s.cuadro(2.6, 1.2, 1.4, .95, 5, '#cfe3f0')
    for x in (-3, 0, 3):
        for y in (-2.4, 2.4): s.caja(x, y, 3.04, 1.2, .3, .05, '#ffffff', 1, base=True); s.foco(x, y, 2.9, '#ffffff', .42, 4.5)
TODAS = {'dormitorio': dormitorio, 'shopping': shopping, 'disco': disco, 'pileta': pileta, 'yate': yate, 'centro': centro, 'terraza': terraza, 'cafeteria': cafeteria, 'pasillo': pasillo, 'campus': campus, 'oficina': oficina}
