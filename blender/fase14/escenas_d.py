"""Flores, parque de diversiones, festival, carpa roja, bowling, casamiento, hotel tropical, desierto y burbujas."""
from taller import *
from escenas_b import tablas, baldosas

def flores(s):
    alt = lambda x, y: max(0, math.hypot(x, y) - 7) * .05 + (.9 * math.sin(x * .11 + 1) * math.sin(y * .13) if math.hypot(x, y) > 12 else 0)
    K = [i * .6 for i in range(12)]
    while K[-1] < 55: K.append(K[-1] * 1.3)
    K = [-k for k in K[:0:-1]] + K; F = ['#ff8fbd', '#c79cf0', '#ffd34d', '#ff7f6b', '#ffffff']
    def color(p): r = math.hypot(p.x, p.y); q = abs(p.x - .7 * math.sin(p.y * .35)); return '#d9b98c' if q < 1.0 else mez('#7fc255', '#6db34c', .5 + .5 * math.sin(p.x * 2 + p.y)) if r < 13 else mez(F[int(abs(p.y * .16 + p.x * .02)) % 5], '#7fc255', .35)
    for a, b in zip(K, K[1:]):
        for c, d in zip(K, K[1:]): s.cara([(a, c, alt(a, c)), (b, c, alt(b, c)), (b, d, alt(b, d)), (a, d, alt(a, d))], [rgb(color(V(q))) for q in ((a, c, 0), (b, c, 0), (b, d, 0), (a, d, 0))], parte=False)
    for i in range(760):
        a, r = s.r.uniform(0, 6.283), 1.7 + 11 * s.r.random() ** .75; x, y = r * math.cos(a), r * math.sin(a)
        if abs(x - .7 * math.sin(y * .35)) < 1.25: continue
        with s.en(0, 0, alt(x, y)): s.flor(x, y, F[int(abs(y * .55 + math.sin(x))) % 5] if s.r.random() < .75 else s.r.choice(F), s.r.uniform(.28, .5), 1.25 if r < 7 else 2.0)
    for i in range(260):
        a, r = s.r.uniform(0, 6.283), s.r.uniform(1.6, 6); x, y = r * math.cos(a), r * math.sin(a)
        if abs(x - .7 * math.sin(y * .35)) > 1.05: [s.cara([(x + k * .03, y, 0), (x + k * .03 + .02, y, 0), (x + k * .07, y + .02, s.r.uniform(.14, .3))], '#5fa63f', .1, doble=True, parte=False) for k in (-1, 0, 1)]
    with s.en(5.5, 17, alt(5.5, 17), -14):  # molino
        s.torno(0, 0, [(1.7, 0), (1.15, 5)], '#ffffff', 10); s.torno(0, 0, [(1.35, 5), (.1, 6.4)], '#d9705a', 10); s.caja(0, -1.6, 0, .9, .3, 1.8, '#8a5a3c')
        for q in range(4):
            a = q * math.pi / 2 + .5; u, w = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); s.cara([(u[0] * t + w[0] * k, -1.75, 4.9 + u[1] * t + w[1] * k) for t, k in ((.3, 0), (3.6, 0), (3.6, .75), (.3, .75))], '#fff6ea', .2, doble=True); s.tubo([(0, -1.72, 4.9), (u[0] * 3.7, -1.72, 4.9 + u[1] * 3.7)], .05, '#8a5a3c', 5)
    for x, y in ((-8, 13), (-11, 9), (12, 8), (-6, -13), (9, -12), (15, -4), (-15, -3), (-2, 24)):
        with s.en(0, 0, alt(x, y)): s.arbol(x, y, s.r.uniform(3.8, 5), s.r.choice(['#5aa84c', '#ff9cc0', '#6cb851']))
    for l in (-1, 1):
        for i in range(-5, 6): s.caja(l * 3.4, i * 1.7, 0, .1, .1, .85, '#ffffff', b_=.02); s.caja(l * 3.4, i * 1.7 + .85, .3, .05, 1.7, .09, '#ffffff', base=True); s.caja(l * 3.4, i * 1.7 + .85, .6, .05, 1.7, .09, '#ffffff', base=True)
    for i in range(14):  # mariposas
        a, r = s.r.uniform(0, 6.283), s.r.uniform(2, 4.5)
        with s.en(r * math.cos(a), r * math.sin(a), s.r.uniform(.7, 2.2), s.r.uniform(0, 360)): c = s.r.choice(F[:4]); [s.cara([(0, 0, 0), (l * .1, .06, .07), (l * .11, -.03, .06), (l * .04, -.06, .02)], c, .4, doble=True) for l in (-1, 1)]
    s.cielo_nubes(9)

def parque(s):
    s.suelo(lambda p: '#f0d9c0' if (math.floor(p.x) + math.floor(p.y)) % 2 else '#e8cdb0', 50, .5, 0, 9); C = ['#ff6f91', '#ffc83d', '#4fc0c9', '#9c7bff', '#ff9f5c']
    x0, y0, z0, R = -3.2, 17, 7.2, 6.2  # vuelta al mundo
    for l in (-.7, .7):
        s.aro(x0, y0 + l, z0, R, .1, '#ffffff', 36, 6, .2, 'y'); s.aro(x0, y0 + l, z0, R * .55, .06, '#ff6f91', 28, 5, .2, 'y'); [s.tubo([(x0, y0 + l, z0), (x0 + R * math.cos(q * .5236), y0 + l, z0 + R * math.sin(q * .5236))], .045, C[q % 5], 4) for q in range(12)]; [s.tubo([(x0, y0 + l * 1.6, z0), (x0 + k, y0 + l * 2.4, 0)], .16, '#ffffff', 7) for k in (-3, 3)]; [s.bola(x0 + R * math.cos(q * .2618), y0 + l - .12, z0 + R * math.sin(q * .2618), .11, '#fff3c0', 6, 1) for q in range(24)]
    for q in range(12): a = q * .5236; s.caja(x0 + R * math.cos(a), y0, z0 + R * math.sin(a) - 1.0, 1.0, .9, .6, C[q % 5], b_=.12, base=True); s.torno(x0 + R * math.cos(a), y0, [(.7, z0 + R * math.sin(a) + .02), (0, z0 + R * math.sin(a) + .35)], C[(q + 2) % 5], 10); s.cil(x0 + R * math.cos(a), y0, z0 + R * math.sin(a) - .4, .03, .45, '#ffffff', 4)
    with s.en(5.4, 11.5):  # calesita
        s.cil(0, 0, 0, 3.0, .35, '#ff6f91', 24); s.cil(0, 0, .35, .6, 2.9, '#ffd98a', 14)
        for i in range(16): a, b = i * math.pi / 8, (i + 1) * math.pi / 8; c = C[0] if i % 2 else '#ffffff'; s.cara([(3.3 * math.cos(a), 3.3 * math.sin(a), 3.2), (3.3 * math.cos(b), 3.3 * math.sin(b), 3.2), (0, 0, 4.7)], c); s.cara([(3.3 * math.cos(a), 3.3 * math.sin(a), 2.85), (3.3 * math.cos(b), 3.3 * math.sin(b), 2.85), (3.3 * math.cos(b), 3.3 * math.sin(b), 3.2), (3.3 * math.cos(a), 3.3 * math.sin(a), 3.2)], '#ffc83d'); s.bola(3.32 * math.cos(a), 3.32 * math.sin(a), 3.03, .08, '#fff8dc', 6, 1)
        for i in range(8):
            with s.en(giro=i * 45): s.cil(0, 2.3, .35, .035, 2.6, '#d9b26a', 6); z = 1.05 + .2 * (i % 2); s.bola(0, 2.3, z, .3, C[i % 5] if i % 2 else '#ffffff', 10, gx=1.5, gy=.65); s.tubo([(.35, 2.3, z + .1), (.55, 2.3, z + .5), (.8, 2.3, z + .42)], [.13, .1, .06], C[i % 5] if i % 2 else '#ffffff', 7); [s.cil(k, 2.3 + l, z - .5, .04, .35, '#ffffff', 5) for k in (-.3, .3) for l in (-.09, .09)]
    def puesto(x, y, g, c, que):
        with s.en(x, y, 0, g):
            s.caja(0, 0, 0, 2.6, 1.5, 1.0, c, b_=.03); [s.caja(k, -.76, .05, .22, .03, .9, '#ffffff') for k in (-1, -.5, 0, .5, 1)]; s.caja(0, .7, 1.0, 2.6, .1, 1.5, '#fff6ea'); [s.cil(l, -.7, 1.0, .04, 1.6, '#ffffff', 6) for l in (-1.25, 1.25)]; s.toldo(0, .75, 3.0, 2.9, c, sale=1.9, cae=.5); s.foco(0, -.3, 2.1, '#ffe2a8', .5, 3)
            for i in range(5):
                q = -1 + i * .5
                if que == 0: s.bulto(q, .3, 1.45, .2, C[i], n=8); s.bola(q, .22, 1.75, .13, C[i], 9); [s.bola(q + l, .22, 1.86, .05, C[i], 6) for l in (-.1, .1)]
                elif que == 1: s.bulto(q, -.2, 1.55 + .15 * (i % 2), .22, ('#ffb3d4', '#bfe6fa')[i % 2], .2, n=8); s.cil(q, -.2, 1.05, .012, .4, '#ffffff', 4)
                else: s.torno(q, -.2, [(.08, 1.0), (.14, 1.35)], ('#ff6f91', '#ffffff')[i % 2], 8); s.bulto(q, -.2, 1.4, .15, '#fff0c0', n=7, ruido=.3)
    puesto(-4.6, 1.8, 65, C[0], 0); puesto(-4.4, -3, 115, C[2], 1); puesto(4.8, .2, -90, C[1], 2); puesto(0, -5.6, 180, C[3], 0); puesto(4.4, -4.6, -130, C[4], 1)
    P = [(18 * math.cos(t), 8 + 14 * math.sin(t) if False else 26 + 5 * math.sin(t * 2), 4 + 3.4 * math.sin(t * 3)) for t in (math.pi * k / 40 for k in range(41))]  # montaña rusa
    for l in (-.4, .4): s.tubo([(a, b + l, c) for a, b, c in P], .1, '#ff6f91', 5)
    for a, b, c in P[::2]: s.cil(a, b, 0, .08, c, '#ffffff', 5)
    for l in (-1, 1): [s.bola(l * (2.4 + .0 * i), -6 + i * .6, 3.3 - .35 * math.sin(math.pi * ((i % 6) / 6)), .055, C[i % 5], 6, 1) for i in range(22)]
    with s.en(-2.3, 3.6): [s.tubo([(0, 0, .9), (dx, dy, 2.2 + dz)], .006, '#ffffff', 3) or s.bola(dx, dy, 2.4 + dz, .2, C[i], 12, .25, 1.15) for i, (dx, dy, dz) in enumerate(((0, 0, .3), (-.3, .1, 0), (.3, .05, .05), (-.12, -.2, -.15), (.2, .25, .35)))]; s.caja(0, 0, 0, .3, .3, .9, '#ffffff', b_=.03)
    for x, y in ((2, 7), (-1.4, 8.4), (3.4, 5.4), (-5.8, 6.5), (1.6, -8), (-2.6, -4.6)): s.persona(x, y, 0, s.r.uniform(0, 360))
    for x, y in ((-2.8, 5.8), (2.7, 4.6), (-2.9, -5.6), (2.8, -3.2)): s.farol(x, y, 3.0)
    s.cielo_nubes(8, 50, (14, 24), (2.5, 5), '#ffe0d8')

def festival(s):
    s.suelo(lambda p: mez('#7fa04c', '#6f9044', (math.floor(p.x / .5) * 7 + math.floor(p.y / .5) * 3) % 5 / 5), 50, .5, 0, 9); C = ['#ff4fa8', '#ffb52e', '#3fd0ff', '#9c7bff', '#6ee7a8']
    with s.en(0, 13.5):  # escenario
        s.caja(0, 0, 0, 13, 5, 1.2, '#2b2340'); s.caja(0, -2.52, .1, 12.6, .05, .9, '#ff4fa8', .6)
        for x in (-6.2, 6.2):
            for y in (-2.2, 2.2): s.caja(x, y, 0, .4, .4, 6.6, '#8d86a0')
            s.caja(x * 1.18, -2, 1.2, 1.6, 1.2, 3.8, '#17101f', b_=.05); [s.aro(x * 1.18, -2.62, 1.8 + k * .85, .32, .035, '#5a4a78', 16, 5, 0, 'y') for k in range(4)]
        s.caja(0, 0, 6.5, 13.4, 5.6, .5, '#8d86a0', base=True); s.panio(-4.6, 4.6, 1.7, 5.9, 2.2, lambda p: mez('#ff4fa8', '#5f3bff', (p.z - 1.7) / 4.2), 14, 6, 1)
        for k in range(12): a = math.pi * k / 11; s.cara([(0, 2.1, 2.0), (4.4 * math.cos(a), 2.1, 2.0 + 3.7 * math.sin(a)), (4.4 * math.cos(a + .14), 2.1, 2.0 + 3.7 * math.sin(a + .14))], '#ffd34d', 1, doble=True)
        s.placa([(1.1 * math.cos(t), 2.0 + 1.1 * math.sin(t)) for t in (math.pi * k / 20 for k in range(21))], 2.0, .02, '#ffffff', 1)
        for i in range(9): x = -5 + i * 1.25; s.torno(x, -2.4, [(.12, 6.1), (.2, 6.45)], '#17101f', 10); c = C[i % 5]; s.bola(x, -2.4, 6.1, .13, c, 8, 1); s.foco(x, -2.6, 5.8, c, .35, 7)
        s.persona(0, -1.2, 1.2, 0, '#ffd34d', 1.1); s.persona(-2.4, -.4, 1.2, 10, '#ff4fa8', 1.1); s.persona(2.4, -.4, 1.2, -10, '#3fd0ff', 1.1); s.caja(0, .7, 1.2, 2.2, 1.4, .3, '#4b3f7a'); [s.torno(k, .5, [(.25, 1.5), (.25, 1.9)], C[i], 14) for i, k in enumerate((-.6, 0, .6))]
    for i in range(80):  # público
        x, y = s.r.uniform(-8, 8), s.r.uniform(4.2, 10)
        if abs(x) < .9 and y < 5.2: continue
        s.persona(x, y, 0, 180 + s.r.uniform(-20, 20), None, s.r.uniform(.94, 1.06)) if i < 34 else None
    for i, (x, y, c) in enumerate(((-5.4, -4, C[0]), (-1.9, -6.6, C[1]), (2.4, -6.2, C[2]), (6, -3.4, C[3]), (-8.6, 0, C[4]), (8.8, 1.4, C[1]), (0, -10, C[3]), (-6, -9, C[2]), (6, -9, C[0]))):  # carpas
        with s.en(x, y, 0, s.r.uniform(-30, 30)):
            for l in (-1, 1): s.cara([(l * 1.2, -1.3, 0), (0, -1.3, 1.6), (0, 1.3, 1.6), (l * 1.2, 1.3, 0)], c, doble=True); s.cara([(l * 1.2, -1.3, 0), (0, -1.3, 1.6), (l * .25, -1.3, 0)], osc(c, .85), doble=True)
            s.cara([(-1.2, 1.3, 0), (1.2, 1.3, 0), (0, 1.3, 1.6)], c, doble=True)
    for y0, z in ((-2.9, 3.0), (3.4, 3.2)):  # banderines y luces
        [s.cil(l * 5, y0, 0, .06, z + .2, '#fff3dc', 6) for l in (-1, 1)]
        for i in range(24): t = i / 24; Z = lambda t: z - .6 * math.sin(math.pi * t); x = -5 + 10 * t; s.cara([(x, y0, Z(t)), (x + .4, y0, Z(t + 1 / 24)), (x + .2, y0, Z(t) - .4)], C[i % 5], .3, doble=True); s.bola(x, y0, Z(t) + .05, .05, '#fff0b8', 6, 1)
    for x, y, c in ((-4.2, 2.6, C[1]), (4.3, -.8, C[0]), (-3.8, -1.2, C[2]), (4.0, 3.0, C[4])): s.cil(x, y, 0, .035, 3.2, '#fff3dc', 6); s.cara([(x, y, 3.2), (x + .75, y, 3.0), (x + .75, y, 1.6), (x, y, 1.5)], c, .2, doble=True)
    for i in range(24):
        with s.en(giro=i * 15 + 4): s.arbol(0, s.r.uniform(24, 30), s.r.uniform(4, 6), '#3f6a4c', n=4)
    s.cielo_nubes(7, 50, (12, 20), (2.5, 4), '#e8a0c4')

def carpa(s):
    n, R, h = 24, 6.4, 3.2
    s.suelo(lambda p: mez('#e2b684', '#d8a874', (math.floor(p.x / .5) * 7 + math.floor(p.y / .5) * 3) % 5 / 5), 9, .5, -.004, 7, borde=(-7, 7, -7, 7)); s.torno(0, 0, [(2.3, .0), (2.3, .012)], '#c4122f', 44); s.torno(0, 0, [(2.0, .012), (2.0, .02)], '#ffd98a', 44); s.torno(0, 0, [(1.9, .02), (1.9, .026)], '#c4122f', 44)
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; c = '#d92f3c' if i % 2 else '#fff3e4'; P = lambda g, r, z: (r * math.cos(g), r * math.sin(g), z)
        for z0, z1 in ((0, .8), (.8, 1.6), (1.6, 2.4), (2.4, h)): s.cara([P(b, R, z0), P(a, R, z0), P(a, R, z1), P(b, R, z1)][::-1] if False else [P(b, R, z0), P(a, R, z0), P(a, R, z1), P(b, R, z1)], c, .12)
        for t0, t1 in ((0, .25), (.25, .5), (.5, .75), (.75, .97)): f = lambda t: (R * (1 - t), h + 3.6 * t ** 1.25); (r0, z0), (r1, z1) = f(t0), f(t1); s.cara([P(b, r0, z0), P(a, r0, z0), P(a, r1, z1), P(b, r1, z1)], c, .12)
        for k in range(2): u, v = a + (b - a) * k / 2, a + (b - a) * (k + 1) / 2; s.cara([P(u, R - .08, h + .05), P(v, R - .08, h + .05), P((u + v) / 2, R - .08, h - .42)], '#ffc83d' if (i + k) % 2 else '#c4122f', .15, doble=True)
        s.bola(*P(a, R - .15, h + .12), .08, '#fff3c4', 8, 1)
        if i % 2 == 0: s.tubo([P(a, R - .3, h), P(a, R * .6, h + 1.0), P(a, .3, 5.6)], .012, '#fff3dc', 3); [s.bola(*P(a, R * (1 - t) - .1, h - .1 + 2.6 * t), .055, '#fff0b8', 6, 1) for t in (.15, .3, .45, .6, .75)]
    for x in (-3.4, 3.4): s.cil(x, 0, 0, .11, 5.2, '#fff3e4', 12); [s.aro(x, 0, .4 + k * .5, .115, .03, '#d92f3c', 12, 5) for k in range(9)]
    for g in range(0, 360, 60):  # gradas
        if g == 0: continue
        with s.en(giro=g):
            for f in range(3): s.caja(0, 4.7 + f * .55, 0, 3.6, .55, .35 + f * .33, ('#4f7fc4', '#ffc83d', '#4f7fc4')[f], b_=.02)
            for i in range(6): f = s.r.randrange(3); x = -1.4 + i * .56; c = s.r.choice(['#e8709f', '#7a63c9', '#f1a65a', '#4fa5b8', '#ffffff']); z = .35 + f * .33; s.torno(x, 4.75 + f * .55, [(.17, z), (.2, z + .3), (.15, z + .5), (.05, z + .56)], c, 10); s.bola(x, 4.75 + f * .55, z + .68, .12, s.r.choice(['#f0c6a4', '#c98f66', '#8d5a3b']), 9); s.bulto(x, 4.78 + f * .55, z + .73, .125, s.r.choice(['#2b1c1a', '#5e3a22', '#c99a52']), n=7, ruido=.05)
    s.pliegues(-1.9, -.75, 0, 3.1, 5.9, '#a3122a', .12); s.pliegues(.75, 1.9, 0, 3.1, 5.9, '#a3122a', .12); s.panio(-.8, .8, 0, 3.0, 6.1, '#5a0f1e', 2, 3); s.caja(0, 5.85, 3.0, 4.2, .14, .5, '#ffc83d', b_=.05, base=True); s.estrella(0, 5.75, 3.25, .22, '#c4122f')
    for x, k in ((-2.7, 1), (2.7, 1)): s.torno(x, 3.6, [(.5, 0), (.4, .5)], ['#d92f3c'], 18); [s.placa([(x + (.1 if q % 2 == 0 else .042) * math.sin(-q * math.pi / 5), .25 + (.1 if q % 2 == 0 else .042) * math.cos(q * math.pi / 5)) for q in range(10)], 3.12, .02, '#ffd98a')]; s.bola(x, 3.6, .82, .32, '#4fc0c9' if x < 0 else '#ffc83d', 16); [s.aro(x, 3.6, .82, .322, .012, '#ffffff', 20, 4, eje=e) for e in 'xy']
    s.aro(-1.6, 3.9, 1.9, .5, .05, '#ffc83d', 24, 7, .3, 'y'); s.tubo([(-1.6, 3.9, 2.4), (-1.6, 3.9, 5.4)], .012, '#fff3dc', 3); s.tubo([(1.2, 3.9, 2.1), (1.9, 3.9, 2.1)], .03, '#d9b26a', 7); [s.tubo([(x, 3.9, 2.1), (x, 3.9, 5.3)], .01, '#fff3dc', 3) for x in (1.2, 1.9)]
    for x, y in ((-3, 3), (3, 3), (-3, -3), (3, -3), (0, 0)): s.foco(x, y, 3.8, '#ffe8c4', .55, 6.5)

def bowling(s):
    a, b, h = 11, 17, 3.6; s.suelo(lambda p: mez('#e8b87c', '#dba868', (math.floor(p.x / .25) * 7 % 5) / 5) if p.y > 2.2 else '#4a3a86' if (math.floor(p.x / .5) + math.floor(p.y / .5)) % 2 else '#55449a', 12, .25, 0, 6, borde=(-5.5, 5.5, -5.5, 11.5))
    for g, w, d in ((0, 11, 11.5), (-90, 17, 5.5), (180, 11, 5.5), (90, 17, 5.5)):
        with s.en(0, 0 if g in (0, 180) else 3, 0, g): s.panio(-w / 2, w / 2, 0, h, d, lambda p: mez('#6a4bd0', '#2b1f66', p.z / 3.6), 14, 6)
    s.panio(-5.5, 5.5, 0, 0, 0, '#000000', 1, 1) if False else None
    for i in range(-2, 3):
        x = i * 2.1
        for l in (-1, 1): s.caja(x + l * .68, 6.6, .004, .2, 8.6, .006, '#3b2f5a'); s.caja(x + l * .88, 6.6, 0, .16, 8.6, .16, '#ff5da8' if i % 2 else '#3fd0ff', .35, .03)
        [s.cara([(x + k * .11 - .035, 3.6, .008), (x + k * .11 + .035, 3.6, .008), (x + k * .11, 3.85 + .05 * (2 - abs(k)), .008)], '#c4122f') for k in range(-3, 4)]
        for f in range(4):
            for q in range(f + 1): px, py = x + (q - f / 2) * .28, 10 + f * .24; s.torno(px, py, [(.035, .02), (.075, .15), (.045, .28), (.032, .33), (.048, .39), (0, .45)], ['#ffffff', '#ffffff', '#ff5d6e', '#ffffff', '#ffffff'], 10)
        s.foco(x, 9.7, 1.0, '#fff6ea', .8, 2.6)
    s.caja(0, 9.6, 1.0, 11, .25, 1.6, '#3b2a8c', b_=.03, base=True); s.neon([(-5.4, 9.42, 1.02), (5.4, 9.42, 1.02)], '#ff5da8', .035); s.neon([(-5.4, 9.42, 2.6), (5.4, 9.42, 2.6)], '#3fd0ff', .035)
    for x, c in ((-3.2, '#ffc83d'), (0, '#ff5da8'), (3.2, '#3fd0ff')): s.estrella(x, 9.42, 1.8, .5, c, 1); [s.torno(x + l * .85, 9.36, [(.06, 1.4), (.13, 1.62), (.07, 1.86), (.05, 1.95), (.08, 2.06), (0, 2.16)], '#ffffff', 9, .7) for l in (-1, 1)]
    for x in (-2.1, 0, 2.1): s.caja(x, 3.0, 2.75, 1.25, .08, .62, '#17102e', b_=.02, base=True); [s.panio(x - .55 + q * .28, x - .32 + q * .28, 2.82 + f * .27, 3.02 + f * .27, 2.95, ('#7dff9c', '#ffd34d')[f], 1, 1, 1) for q in range(4) for f in range(2)]; [s.cil(x + l * .5, 3.0, 3.35, .012, .3, '#8d86a0', 4) for l in (-1, 1)]
    for x in (-2.55, 2.55):  # devolución de bolas
        s.caja(x, 2.6, 0, .55, 1.4, .55, '#ff5da8', b_=.08); s.caja(x, 2.6, .55, .45, 1.3, .05, '#2b1f66')
        for q in range(4): s.bola(x + (.1 if q % 2 else -.1), 2.1 + q * .32, .71, .115, ('#ffc83d', '#3fd0ff', '#6ee7a8', '#c4122f')[q], 14)
    for g in (90, -90): 
        with s.en(giro=g): s.sofa(0, 3.6, 0, '#ff5da8', 2.2, '#ffc83d'); s.neon([(-3, 5.4, 2.3), (-1.5, 5.4, 2.9), (0, 5.4, 2.3), (1.5, 5.4, 2.9), (3, 5.4, 2.3)], '#3fd0ff', .035); s.torno(2.2, 4.6, [(.2, .0), (.2, .02), (.03, .04), (.03, .7)], '#8d86a0', 10); s.torno(2.2, 4.6, [(.36, .7), (.38, .74)], '#ffffff', 20)
    with s.en(giro=180):
        s.caja(0, 4.4, 0, 4.4, .7, 1.05, '#3fd0ff', b_=.04); s.caja(0, 4.4, 1.05, 4.6, .85, .06, '#ffffff', base=True); s.persona(.4, 5.0, 0, 0, '#ff5da8')
        for f in range(3): s.caja(0, 5.3, 1.3 + f * .5, 4.2, .3, .04, '#ffffff', base=True); [s.caja(-1.8 + k * .45, 5.25, 1.34 + f * .5, .26, .24, .12, ('#c4122f', '#ffffff', '#3fd0ff', '#ffc83d')[(k + f) % 4], b_=.04) for k in range(9)]
    for x in (-3, 0, 3):
        for y in (-3, 1): s.bola(x, y, 3.3, .13, '#ffe0f4', 10, 1); s.foco(x, y, 3.1, '#ffc8ec', .45, 5)

def casamiento(s):
    a, b, h = 11, 11, 4.2; s.cuarto(a, b, h, '#f9f1e6', lambda p: '#f2e6d4' if (math.floor(p.x / .55) + math.floor(p.y / .55)) % 2 else '#e9d9c2', '#fffaf2', '#ffffff', .55); d = 5.5; F = ['#ffffff', '#ffc9d6', '#f7a8b8', '#fff0dc']
    s.caja(0, 0, 0, 1.9, 10.8, .012, '#fffdf8')
    for g in (0, 90, 180, 270):
        with s.en(giro=g):
            for x in (-4.9, -2.6, 2.6, 4.9): s.torno(x, d - .1, [(.24, 0), (.24, .2), (.17, .28), (.15, 3.6), (.24, 3.75), (.24, 4.0)], '#ffffff', 14)
            s.caja(0, d - .08, 3.75, 11, .2, .2, '#ffffff'); s.caja(0, d - .06, 4.0, 11, .3, .12, '#e8cf9c')
            for x in (-3.75, 3.75): s.panio(x - .6, x + .6, .7, 3.0, d - .03, lambda p: mez('#fff3dc', '#bfe0f2', (p.z - .7) / 2.3), 2, 4, .85); [s.caja(x + l, d - .05, .7, .07, .08, 2.3, '#ffffff') for l in (-.6, 0, .6)]; [s.pliegues(x + l * .78 - .2, x + l * .78 + .2, .05, 3.3, d - .16, '#fffdf8', .1) for l in (-1, 1)]
    P = [(1.35 * math.cos(t), 4.3, 1.35 + 1.3 * math.sin(t)) for t in (math.pi * k / 14 for k in range(15))]; P = [(1.35, 4.3, 0), (1.35, 4.3, .7)] + P + [(-1.35, 4.3, .7), (-1.35, 4.3, 0)]; s.tubo(P, .05, '#ffffff', 7)  # arco de flores
    for i in range(110): k = s.r.uniform(0, len(P) - 1.01); q = int(k); t = k - q; p = [P[q][e] + (P[q + 1][e] - P[q][e]) * t for e in range(3)]; s.bulto(p[0] + s.r.uniform(-.13, .13), p[1] + s.r.uniform(-.14, .1), p[2] + s.r.uniform(-.12, .12), s.r.uniform(.07, .13), s.r.choice(F + ['#8fb98a']), n=6, ruido=.2)
    with s.en(-2.7, 3.6): s.torno(0, 0, [(.5, 0), (.5, .72), (.54, .75)], '#fffdf8', 26); [s.torno(0, 0, [(r, z), (r, z + .24)], '#ffffff', 24) or s.aro(0, 0, z + .02, r, .02, '#e8cf9c', 24, 5) for r, z in ((.36, .75), (.26, .99), (.17, 1.23))]; [s.bulto(r * math.cos(g), r * math.sin(g), z, .055, s.r.choice(F[1:3]), n=6) for r, z, g in ((.32, 1.0, 3.6), (.3, 1.02, 4.2), (.22, 1.25, 5.2), (.05, 1.5, 0), (-.03, 1.5, 1))]
    for x, y in ((3.4, 2.7), (-3.6, -2.5), (3.5, -2.8), (-3.8, .4), (3.9, .1)):
        s.torno(x, y, [(.72, 0), (.66, .72), (.7, .74)], '#fffdf8', 26); s.torno(x, y, [(.05, .74), (.03, 1.0), (.1, 1.15)], '#e8cf9c', 10); [s.bulto(x + .13 * math.cos(q * 1.05), y + .13 * math.sin(q * 1.05), 1.25 + .05 * (q % 2), .1, F[q % 4], n=6) for q in range(6)]
        for q in range(4): g = q * 90 + 45; s.silla(x + 1.0 * math.sin(math.radians(-g)) * -1 * -1, y + 1.0 * math.cos(math.radians(g)), -g + 0 if False else g, '#fffdf8', '#e8cf9c')
    for l in (-1, 1): [s.torno(l * 1.25, y, [(.13, 0), (.04, .1), (.04, .75), (.12, .85)], '#e8cf9c', 10) or [s.bulto(l * 1.25 + .09 * math.cos(q * 1.3), y + .09 * math.sin(q * 1.3), .98 + .05 * (q % 2), .1, F[q % 4], n=6) for q in range(5)] for y in (-4.4, -2.9, 2.6)]
    s.cil(0, 0, 3.3, .02, .9, '#e8cf9c', 5)  # araña
    for R, z, n in ((.8, 3.0, 12), (.45, 3.35, 8)): s.aro(0, 0, z, R, .03, '#e8cf9c', 28, 6); [s.cil(R * math.cos(q), R * math.sin(q), z, .02, .1, '#ffffff', 6) or s.bola(R * math.cos(q), R * math.sin(q), z + .15, .05, '#fff0c4', 7, 1) or s.bola(R * math.cos(q), R * math.sin(q), z - .12, .035, '#eaf6ff', 6, .7, 1.7) for q in (6.2832 * k / n for k in range(n))]
    s.foco(0, 0, 2.7, '#fff0d4', .6, 6)

def hotel(s):
    s.suelo(lambda p: '#8cc56a' if p.y > 11 or abs(p.x) > 9 or p.y < -7 else '#f0dcb8' if (math.floor(p.x) + math.floor(p.y)) % 2 else '#e8cfa6', 60, .5, 0, 11)
    P = [(3.9 * math.cos(t) * (1 + .18 * math.sin(2 * t)), 6.6 + 2.3 * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))]; s.cara([(x, y, .015) for x, y in P], '#4fd0dc', .2, parte=False); s.tubo([(x, y, .05) for x, y in P], .13, '#ffffff', 7, 0, True); [s.caja(s.r.uniform(-2.6, 2.6), s.r.uniform(5.2, 8.2), .02, s.r.uniform(.4, 1.2), .05, .006, '#d9fbfb', .6) for _ in range(14)]
    with s.en(0, 16):
        s.caja(0, 2, 0, 24, 5, 10, '#ffd2c2')
        for j in range(4):
            z = 1.0 + j * 2.35
            for i in range(-5, 6): x = i * 2.15; s.caja(x, -.52, z, 1.3, .06, 1.7, '#7fc4cc'); s.caja(x, -.95, z - .14, 1.8, .95, .12, '#ffffff', base=True); s.tubo([(x - .88, -1.4, z + .72), (x + .88, -1.4, z + .72)], .03, '#ffffff', 4); [s.caja(x + k * .22, -1.4, z, .03, .03, .72, '#ffffff') for k in range(-4, 5)]; s.r.random() < .4 and s.bulto(x + .6, -1.2, z + .25, .26, '#5a9c50', n=7)
        s.caja(0, 2, 10, 24.6, 5.6, .35, '#ffffff'); s.placa([(-3, 10.35), (3, 10.35), (2.4, 11.8), (-2.4, 11.8)], -.4, .4, '#ff7f9f'); [s.estrella(k * .85, -.44, 11.05, .3, '#ffffff', .3) for k in (-2, -1, 0, 1, 2)]
    with s.en(-4.6, .6, 0, 78):  # barra de paja
        s.caja(0, 0, 0, 2.8, .7, 1.05, '#b98a5a', b_=.03); [s.caja(-1.3 + k * .26, -.37, .02, .08, .04, 1.0, '#9c7048') for k in range(11)]; s.caja(0, -.05, 1.05, 3.0, .9, .07, '#d9a878', base=True); [s.cil(x, y, 0, .06, 2.5, '#8a6a4c', 7) for x in (-1.4, 1.4) for y in (-.5, 1.1)]
        for i in range(4): f = 1 - i * .22; z = 2.35 + i * .32; X, Y = 2.0 * f, 1.5 * f; [s.cara(q, osc('#e2bf78', .88 + .07 * i), doble=True) for q in ([(-X, .3 - Y, z), (X, .3 - Y, z), (X * .7, .3 - Y * .6, z + .5), (-X * .7, .3 - Y * .6, z + .5)], [(X, .3 + Y, z), (-X, .3 + Y, z), (-X * .7, .3 + Y * .6, z + .5), (X * .7, .3 + Y * .6, z + .5)], [(X, .3 - Y, z), (X, .3 + Y, z), (X * .7, .3 + Y * .6, z + .5), (X * .7, .3 - Y * .6, z + .5)], [(-X, .3 + Y, z), (-X, .3 - Y, z), (-X * .7, .3 - Y * .6, z + .5), (-X * .7, .3 + Y * .6, z + .5)])]
        for k, c in enumerate(('#ff7f6b', '#ffc83d', '#6ee7a8', '#ff8fbd')): x = -1 + k * .6; s.torno(x, -.15, [(.03, 1.12), (.06, 1.2), (.075, 1.4)], c, 9); s.tubo([(x, -.15, 1.35), (x + .06, -.15, 1.58)], .008, '#ffffff', 4); s.torno(x - .04, -.15, [(.1, 1.46), (0, 1.52)], '#ff5da8', 8)
        [s.torno(x, -1.0, [(.16, 0), (.03, .04), (.03, .68), (.19, .72), (.19, .77)], '#ff7f9f', 12) for x in (-.9, 0, .9)]
    for x, y, g, c in ((3.7, 2.2, -90, '#ff8fbd'), (3.7, -.2, -90, '#4fc0c9'), (-1.7, -4.1, 180, '#ffc83d'), (1.6, -4.1, 180, '#ff7f6b')): s.reposera(x, y, g, c)
    s.sombrilla(4.3, 1.0, '#ffc83d'); s.sombrilla(0, -4.7, '#4fc0c9')
    for x, y, h in ((-3.6, 4.2, 4.8), (3.8, 4.8, 5.4), (-6.5, 9.5, 5.6), (6.8, 10, 5), (-7, -3, 5), (7.2, -2.6, 5.4), (-3.6, -7, 4.6), (4, -7.4, 5.2)): s.palmera(x, y, h, hojas=10)
    for i in range(46):  # canteros tropicales
        a = 6.2832 * i / 46; r = 9.4 + s.r.uniform(-.6, 1.6); x, y = r * math.cos(a), r * math.sin(a) + 1
        if y < 11: s.bulto(x, y, .45, s.r.uniform(.5, .9), s.r.choice(['#4c9355', '#5fa85a', '#3f8a5a', '#ff5da8', '#ff8f5c']), n=8)
    for x, y in ((-2.7, 3.2), (2.8, 3.4), (-3.2, -3.0), (3.3, -3)): s.planta(x, y, 1.3, '#ffffff')
    s.edificio(0, -15, 18, 4, 4, '#ffe6c9', '#7fc4cc', 180); s.cielo_nubes(8)

def desierto(s):
    def piso(p):
        if abs(p.x) < 1.95: return '#5f5a66'
        return '#cf9560' if abs(p.x) < 2.6 else mez('#e8ac70', '#dc9a5c', .5 + .5 * math.sin(p.x * .7 + p.y * .4) * math.sin(p.y * .5))
    s.suelo(piso, 75, .65, 0, 9.1, nitido=False)
    s.caja(0, 0, .0, 3.9, 150, .012, '#5f5a66'); [s.caja(l * 1.72, 0, .012, .1, 150, .006, '#ffffff') for l in (-1, 1)]; [s.caja(0, 1.6 + i * 3.2, .012, .13, 1.7, .006, '#ffd34d') for i in range(-20, 20)]
    def meseta(x, y, r, h):
        n = 12; f = [s.r.uniform(.8, 1.2) for _ in range(n)]; P = lambda i, k, z: (x + r * f[i % n] * k * math.cos(6.2832 * i / n), y + r * f[i % n] * k * math.sin(6.2832 * i / n), z); L = [(1.35, 0, None), (1.02, h * .35, '#d9834c'), (.98, h * .55, '#c96f40'), (.95, h * .75, '#e08f55'), (.92, h, '#c4683c')]
        for (k0, z0, _), (k1, z1, c) in zip(L, L[1:]): [s.cara([P(i, k0, z0), P(i + 1, k0, z0), P(i + 1, k1, z1), P(i, k1, z1)], c) for i in range(n)]
        s.cara([P(i, .92, h) for i in range(n)], '#eba566', parte=False)
    for x, y, r, h in ((-15, 42, 7, 11), (13, 50, 9, 9), (30, 38, 7, 13), (-34, 30, 8, 9), (-26, -32, 8, 12), (18, -42, 9, 9), (42, -8, 7, 11), (-44, -4, 7, 8), (-7, 34, 1.8, 7), (9.5, 31, 1.5, 6)): meseta(x, y, r, h)
    def cactus(x, y, h):
        c = s.r.choice(['#5a9a5c', '#4c8c56']); s.torno(x, y, [(.17, 0), (.21, h * .5), (.18, h * .9), (.09, h * .98), (0, h)], c, 10); 
        for l, z in ((-1, .4), (1, .55)): s.tubo([(x, y, h * z), (x + l * .42, y, h * z), (x + l * .52, y, h * z + .16), (x + l * .52, y, h * (z + .28))], [.1, .11, .12, .09], c, 8); s.bola(x + l * .52, y, h * (z + .28), .09, c, 8)
        s.bulto(x, y - .02, h + .03, .07, '#ff7fa8', n=6)
    for x, y, h in ((-3.3, 4.4, 2.2), (3.7, 5.6, 2.7), (-5.5, 8, 2.4), (6.5, 10, 2.8), (-3.8, -3.6, 2.1), (3.6, -4.6, 2.5), (-7, -8, 2.7), (7, -1, 2.3), (-6.4, .8, 2), (5, 17, 2.5), (-8, 18, 2.8)): cactus(x, y, h)
    for x, y, k in ((-2.9, 2.6, .3), (3.1, 3.2, .42), (-4.4, 5.8, .6), (4.4, -2, .5), (-3.2, -1.6, .25), (3.2, -.6, .22)): s.bulto(x, y, k * .3, k, '#b8744a', n=8, ach=.7)
    with s.en(2.9, 4.2, 0, -8): s.cil(0, 0, 0, .04, 2.2, '#8d8794', 7); s.placa([(-.42, 1.75), (0, 1.33), (.42, 1.75), (0, 2.17)], -.06, .03, '#ffc83d', canto='#5f5a66'); s.placa([(-.05, 1.55), (.05, 1.55), (.05, 1.78), (.14, 1.78), (0, 1.98), (-.14, 1.78), (-.05, 1.78)], -.075, .012, '#3b3640')
    for i in range(-8, 9):
        y = i * 7 + 2; s.cil(-6.8, y, 0, .1, 5.6, '#8a6248', 7); s.caja(-6.8, y, 4.9, 1.8, .12, .12, '#8a6248', base=True)
        for l in (-.8, .8): s.tubo([(-6.8 + l, y + 7 * t, 5.05 - .5 * math.sin(math.pi * t)) for t in (0, .25, .5, .75, 1)], .015, '#4b3a3a', 3)
    with s.en(1.1, 15, 0, 90):  # descapotable genérico
        s.caja(0, 0, .28, 4.0, 1.65, .5, '#ff6f91', b_=.18, base=True); s.caja(-.3, 0, .76, 1.7, 1.3, .05, '#fff3e4'); s.cara([(.62, -.68, .78), (.62, .68, .78), (.4, .62, 1.2), (.4, -.62, 1.2)], '#bfe6fa', .4, doble=True); [s.caja(k, l, .74, .4, .5, .42, '#ffffff', b_=.08) for k in (-.1, -.8) for l in (-.35, .35)]; [s.aro(i, k, .33, .24, .1, '#2b2733', 14, 7, eje='y') or s.cil(i, k, .33, .01, .01, '#ffffff', 4) for i in (-1.25, 1.25) for k in (-.8, .8)]; [s.bola(-2.0, k, .56, .1, '#ff3f4f', 8, .6) for k in (-.55, .55)]
    s.bola(-20, 62, 13, 4.2, '#fff0c4', 24, 1); s.cielo_nubes(6, 55, (15, 24), (2.5, 4.5), '#fff0e2')

def burbujas(s):
    C = ['#ff8fc8', '#8fdcf5', '#c9a6f7', '#fff0a8', '#a8f0d0', '#ffffff']
    for k, (r, c) in enumerate(((3.0, '#ffd0e8'), (2.3, '#e6d4ff'), (1.6, '#ffffff'))): s.torno(0, 0, [(r, -.15 + k * .05), (r, -.10 + k * .05 - .0001)], c, 56, .6)
    for i in range(24):  # rayos suaves
        with s.en(giro=i * 15): s.cara([(-.5, 30, -6), (.5, 30, -6), (3.4, 30, 26), (-3.4, 30, 26)], '#ffd6ec' if i % 2 else '#e2d0ff', 1, parte=False)
    for i in range(88):
        g, d, z, r = s.r.uniform(0, 6.283), s.r.uniform(3.0, 11), s.r.uniform(-1.5, 6), s.r.uniform(.12, .75); r *= .55 + d / 11; x, y = d * math.cos(g), d * math.sin(g); a, b = s.r.sample(C[:5], 2); n = 18; m = 9
        for j in range(m):  # burbuja con degradé y brillo
            for q in range(n):
                P = lambda q, j: (r * math.cos(6.2832 * q / n) * math.cos(math.pi * (j / m - .5)), r * math.sin(6.2832 * q / n) * math.cos(math.pi * (j / m - .5)), r * math.sin(math.pi * (j / m - .5))); K = [P(q, j), P(q + 1, j), P(q + 1, j + 1), P(q, j + 1)]; K = K[1:] if j == 0 else K[:3] if j == m - 1 else K; s.cara([(x + u, y + v, z + w) for u, v, w in K], [mez(a, b, .5 + .5 * w / r) for u, v, w in K], 1, parte=False)
        h = -math.atan2(x, y) if False else math.degrees(math.atan2(y, x)) - 90
        with s.en(x, y, z, h): s.placa([(-r * .42 + r * .2 * math.cos(t), r * .45 + r * .13 * math.sin(t)) for t in (6.2832 * k / 12 for k in range(12))], -r * .96, .004, '#ffffff', 1); s.placa([(r * .4 + r * .07 * math.cos(t), -r * .35 + r * .07 * math.sin(t)) for t in (6.2832 * k / 8 for k in range(8))], -r * .97, .004, '#ffffff', 1)
    for i in range(110):  # destellos de cuatro puntas, de cara al centro
        g, d, z, r = s.r.uniform(0, 360), s.r.uniform(2.6, 9), s.r.uniform(-.8, 5), s.r.uniform(.05, .24)
        with s.en(giro=g): s.placa([(r * (1 if k % 2 == 0 else .22) * math.sin(-k * math.pi / 4), z + r * (1 if k % 2 == 0 else .22) * math.cos(k * math.pi / 4)) for k in range(8)], d, .003, s.r.choice(['#ffffff', '#fff6c4', '#ffffff']), 1)
    for i in range(22):
        with s.en(giro=s.r.uniform(0, 360)): (s.corazon if i % 2 else s.estrella)(0, s.r.uniform(4, 9), s.r.uniform(0, 4.6), s.r.uniform(.14, .34), s.r.choice(['#ff6fb0', '#ff9cd0', '#b58cff', '#ffd34d']), 1, .05)
TODAS = {'flores': flores, 'parque': parque, 'festival': festival, 'carpa': carpa, 'bowling': bowling, 'casamiento': casamiento, 'hotel': hotel, 'desierto': desierto, 'burbujas': burbujas}
