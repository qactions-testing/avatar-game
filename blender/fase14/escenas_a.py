"""Playa, alfombra roja, pasarela y probador."""
from taller import *

def playa(s):
    arena, mar = '#f6dfae', '#27b9cf'
    def piso(p):  # paseo de baldosas claras; más allá, arena y mar
        if -3.2 < p.y < 3.2: return '#efe6dc'
        if p.y >= 13: t = min(1, (p.y - 13) / 14); return mez('#7fe0dc', mar, t)
        return arena
    s.suelo(piso, 70, .5, 0, 7, nitido=False)
    for y in (3.25, -3.25): s.caja(0, y, 0, 60, .3, .12, '#ddd0c2')
    for i in range(-22, 22):
        for j in range(-3, 3): (i + j) % 2 and s.cara([(i, j, .004), (i + 1, j, .004), (i + 1, j + 1, .004), (i, j + 1, .004)], '#e2d4c5')
    # Baranda
    for i in range(-14, 15):
        s.caja(i * 1.5, 3.1, .1, .12, .12, 1.0, '#f4f6f6', b_=.02); s.bola(i * 1.5, 3.1, 1.16, .085, '#ffffff', 10)
        for k in range(1, 5): s.cil(i * 1.5 + k * .3, 3.1, .2, .02, .75, '#e8eeef', 6)
    for z, r in ((.95, .035), (.2, .028)): s.tubo([(-21, 3.1, z), (21, 3.1, z)], r, '#ffffff', 8)
    for x, y, h in ((-3.4, 5.2, 5.2), (4.2, 5.8, 4.6), (-7.5, 6.5, 5.8), (9, 6.2, 5.4), (15, 8, 5.6), (-14, 7.5, 5)): s.palmera(x, y, h)
    for x, y, c in ((-1.4, 8.6, '#ff5d8f'), (2.2, 9.8, '#ffb52e'), (6.3, 9, '#36b5c9'), (-5.4, 10.4, '#8c6bdc'), (-10, 9, '#ff7a45')):  # sombrillas
        s.cil(x, y, 0, .035, 2.0, '#fbfbfb', 8)
        for i in range(12): a, b = 6.2832 * i / 12, 6.2832 * (i + 1) / 12; s.cara([(x, y, 2.35), (x + 1.25 * math.cos(a), y + 1.25 * math.sin(a), 1.88), (x + 1.25 * math.cos(b), y + 1.25 * math.sin(b), 1.88)], c if i % 2 else '#ffffff', doble=True)
        with s.en(x + .9, y - .5, 0, 12): s.caja(0, 0, .22, .6, 1.5, .08, '#ffffff', base=True); s.cara([(-.3, .3, .3), (.3, .3, .3), (.3, .95, .75), (-.3, .95, .75)], c, doble=True); [s.caja(i, j, 0, .05, .05, .24, '#d9d2c8') for i in (-.26, .26) for j in (-.6, .6)]
    for i in range(14): x = s.r.uniform(-50, 50); y = s.r.uniform(17, 48); s.caja(x, y, .01, s.r.uniform(1.5, 4), .12, .02, '#c9f5f2')
    with s.en(-17, 42, 0, 20): s.placa([(-2, 0), (2, 0), (2.7, .9), (-2.6, .9)], 0, .5, '#ffffff'); s.cara([(-.1, 0, 1), (-.1, 0, 6.4), (-2.1, 0, 1.3)][::-1], '#ff5d8f', .4, doble=True); s.cara([(.1, 0, 1), (2.4, 0, 1.3), (.1, 0, 6)], '#ffffff', .4, doble=True)
    # Del otro lado, la costanera
    P = ['#ffd6c9', '#fff1c9', '#cfeadf', '#d9d6f5', '#ffe0ea', '#cfe6f5']
    for i in range(13):
        x = (i - 6) * 5.2; h = s.r.choice([5, 6.5, 8, 9.5]); c = P[i % 6]; s.caja(x, -13, 0, 4.7, 4, h, c)
        with s.en(giro=180):
            for k in range(int(h / 1.6) - 1):
                for m in (-1.3, 0, 1.3): s.caja(-x + m, 10.98, 1.9 + k * 1.6, .8, .06, 1.0, '#7fb9cc'); s.caja(-x + m, 10.9, 1.82 + k * 1.6, .95, .16, .08, '#ffffff')
            s.caja(-x, 10.6, .0, 3.6, .9, 1.25, '#f7f2ea'); [s.cara([(-x - 1.9 + q * .475, 11, 1.75), (-x - 1.9 + q * .475, 9.9, 1.35), (-x - 1.425 + q * .475, 9.9, 1.35), (-x - 1.425 + q * .475, 11, 1.75)], '#ffffff' if q % 2 else osc(P[(i + 2) % 6], .82), doble=True) for q in range(8)]
    for i in range(-5, 6): s.palmera(i * 4.4 + 1.5, -6.3, s.r.uniform(4, 5))
    s.cielo_nubes(11)

def alfombra(s):
    def piso(p): return '#c4122f' if abs(p.x) < 1.75 else '#2a2430' if (round(p.x) + round(p.y)) % 2 else '#332c3a'
    s.suelo(piso, 40, .25, 0, 6)
    for x in (-1.75, 1.75): s.caja(x, 0, 0, .06, 60, .012, '#e2b659')
    # Muro de prensa con estrellas y lunas propias
    s.caja(0, 4.3, 0, 7.4, .25, 3.5, '#f7efe6', b_=.04); s.caja(0, 4.2, 3.35, 7.7, .5, .22, '#d9a441', b_=.05); s.caja(0, 4.2, 0, 7.7, .5, .16, '#d9a441', b_=.05)
    for i in range(9):
        for j in range(4):
            x, z = (i - 4) * .8 + (.4 if j % 2 else 0), .62 + j * .72
            if abs(x) > 3.5: continue
            if (i + j) % 2: s.placa([(x + (.17 if k % 2 == 0 else .07) * math.sin(-k * math.pi / 5), z + (.17 if k % 2 == 0 else .07) * math.cos(k * math.pi / 5)) for k in range(10)], 4.15, .02, '#d9a441')
            else: s.placa([(x + .15 * math.cos(a), z + .15 * math.sin(a)) for a in (math.radians(40 + 280 * q / 12) for q in range(13))] + [(x + .055 + .115 * math.cos(a), z + .115 * math.sin(a)) for a in (math.radians(300 - 240 * q / 10) for q in range(11))], 4.15, .02, '#c4122f')
    for l in (-1, 1):  # postes con soga
        for i in range(-6, 7):
            y = i * 1.7; x = l * 2.55; s.torno(x, y, [(.17, 0), (.17, .03), (.03, .06), (.03, .95), (.06, .97), (.06, 1.0), (0, 1.06)], '#e2b659', 14); s.tubo([(x, y + 1.7 * t, .9 - .30 * math.sin(math.pi * t)) for t in (k / 8 for k in range(9))], .035, '#8e0f2b', 8)
        for i in range(-5, 6):  # fotógrafos: flashes sobre trípode
            y, x = i * 1.35 + .3, l * s.r.uniform(3.5, 4.3); [s.tubo([(x, y, 1.25), (x + .3 * math.cos(a), y + .3 * math.sin(a), 0)], .015, '#6d6675', 5) for a in (0, 2.1, 4.2)]
            with s.en(x, y, 1.28, 90 * l): s.caja(0, 0, 0, .3, .2, .22, '#17141c', b_=.03, base=True); s.tubo([(0, .08, .11), (0, .3, .11)], .08, '#2b2733', 12); s.caja(0, .06, .25, .2, .08, .13, '#fff6d8', 1 if i % 2 else 0)
        for i in range(6):  # reflectores
            y = -8 + i * 3.6; x = l * 7; s.cil(x, y, 0, .07, 4.2, '#4b4454', 8)
            with s.en(x, y, 4.3, 90 * l, 1, -35): s.torno(0, 0, [(.24, 0), (.36, .5)], '#4b4454', 14); s.cil(0, 0, .5, .32, .02, '#fff3cf', 14, luz=1)
            s.foco(x * .8, y, 4, '#ffe2a8', .5, 7)
    for i in range(26):  # ciudad de noche
        with s.en(giro=i * 360 / 26 + 4): h = s.r.uniform(5, 14); s.caja(0, 26, 0, 5.2, 4, h, '#3b3157'); [s.caja(a, 23.97, 1.4 + b * 1.15, .55, .05, .6, s.r.choice(['#ffd98a', '#ffb3c7', '#9fd3ff']), 1) for a in (-1.8, -.6, .6, 1.8) for b in range(int(h / 1.2) - 1) if s.r.random() < .55]
    s.foco(0, 1.5, 3.4, '#fff0d4', .75, 5)

def pasarela(s):
    def piso(p): return '#fbf6f2' if abs(p.x) < 1.6 else '#2b2331'
    s.suelo(piso, 14, .3, 0, 9, borde=(-7, 7, -9, 6))
    for x in (-1.6, 1.6): s.caja(x, -1.5, 0, .07, 15, .05, '#ffd9ec', 1)
    for i, w, d in s.lados(14, 12):
        if i in (1, 3):
            s.panio(-9, 9, 0, 5, d, lambda p: mez('#51305e', '#22182c', p.z / 5), 20, 8)
    # Telón del fondo: tablas curvas y pantalla
    for i in range(48):
        a = (i - 24) * .29; y0, y1 = 5.6 + .12 * math.cos(i * math.pi), 5.6 - .12 * math.cos(i * math.pi); s.cara([(a, y0, 0), (a + .29, y1, 0), (a + .29, y1, 4.8), (a, y0, 4.8)], '#e9d5ec' if i % 2 else '#f6e9f5')
    s.panio(-7, 7, 0, 5, -9, '#22182c', 14, 6) if False else None
    s.placa([(1.55 * math.cos(t), 1.9 + 1.55 * math.sin(t)) for t in (6.2832 * k / 48 for k in range(48))], 5.2, .1, lambda p: mez('#ff86bd', '#ffd0a0', max(0, min(1, p.z / 3.4))), 1, '#ffffff')
    s.aro(0, 5.15, 1.9, 1.72, .045, '#ffffff', 48, 8, 1, 'y'); s.foco(0, 4.2, 2, '#ff9cc8', .8, 5)
    for l in (-1, 1):  # bancos y público de siluetas suaves
        for f in range(3):
            for i in range(9):
                x, y, z = l * (2.55 + f * .85), -5.5 + i * 1.05, f * .28
                if f: s.caja(x, y, 0, .85, 1.05, z, '#3a2f43')
                c = s.r.choice(['#e8709f', '#7a63c9', '#f1a65a', '#4fa5b8', '#d9d0dc', '#c9465d']); s.caja(x + l * .1, y, z, .42, .45, .42, '#6b5878', b_=.05); s.torno(x + l * .1, y, [(.17, z + .42), (.21, z + .7), (.17, z + .92), (.06, z + .97), (.05, z + 1.02)], c, 12); s.bola(x + l * .1, y, z + 1.14, .125, s.r.choice(['#f0c6a4', '#c98f66', '#8d5a3b', '#e6ae86']), 12); s.bulto(x + l * .13, y, z + 1.18, .135, s.r.choice(['#2b1c1a', '#5e3a22', '#c99a52', '#171216']), n=9, ruido=.05)
    for i in range(7):  # parrilla de luces
        y = 4.5 - i * 1.9
        for z in (4.55, 4.8): s.tubo([(-6.5, y, z), (6.5, y, z)], .03, '#8d8396', 6)
        for x in (-2.6, -.9, .9, 2.6):
            with s.en(x, y, 4.5, 0, 1, 180 + 14 * (1 if x < 0 else -1) * 0, 0): s.torno(0, 0, [(.10, 0), (.15, .3)], '#1b1620', 12); s.cil(0, 0, .3, .13, .015, '#fff4e4', 12, luz=1)
        s.foco(0, y, 4.1, '#fff1e6', .42, 5.5)

def probador(s):
    a, b, h = 9, 9, 3.1
    def piso(p): return mez('#e9cfae', '#dcbc95', (math.floor(p.x / .3) * 7 % 5) / 5)
    s.cuarto(a, b, h, '#f8dfe0', piso, '#fffaf6', '#ffffff', .3)
    s.torno(0, 0, [(1.7, .0), (1.7, .015)], '#fbf3ea', 40)
    for i, w, d in s.lados(a, b):
        if i in (0, 2):  # cabinas con cortina
            for x in (-3, 0, 3):
                s.caja(x - 1.15, d - .7, 0, .12, 1.4, 2.5, '#ffffff', b_=.02); s.caja(x + 1.15, d - .7, 0, .12, 1.4, 2.5, '#ffffff', b_=.02); s.caja(x, d - 1.36, 2.4, 2.42, .12, .16, '#ffffff', b_=.02); s.tubo([(x - 1.1, d - 1.3, 2.34), (x + 1.1, d - 1.3, 2.34)], .02, '#d9b26a', 6)
                n, x0, x1 = (30, x - 1.08, x + 1.08) if x else (12, x - 1.08, x - .45); c = '#e58aa5' if x else '#e58aa5'
                for k in range(n): u, v = x0 + (x1 - x0) * k / n, x0 + (x1 - x0) * (k + 1) / n; f = lambda q: d - 1.3 + .045 * math.cos(q * math.pi); s.cara([(u, f(k), .08), (v, f(k + 1), .08), (v, f(k + 1), 2.32), (u, f(k), 2.32)], c, doble=True)
                if not x: s.panio(-.4, .9, .35, 2.2, d - .02, lambda p: mez('#dfeef3', '#ffffff', p.z / 2.4), 3, 4); s.caja(.25, d - .35, 0, .9, .4, .45, '#fff3ea', b_=.05); s.lampara(.25, d - .7, 2.35, techo=2.9, r=.1, f=.5)
        else:  # percheros y espejo
            for x in (-2.4, 2.4):
                for k in (-.8, .8): s.cil(x + k, d - .7, 0, .02, 1.65, '#d9b26a', 8); s.caja(x + k, d - .7, 0, .06, .5, .03, '#d9b26a')
                s.tubo([(x - .85, d - .7, 1.65), (x + .85, d - .7, 1.65)], .018, '#d9b26a', 8)
                for k in range(13):
                    c = s.r.choice(['#f2a7b8', '#fbd9a5', '#a9d3cf', '#c7b5e6', '#ffffff', '#e2667f', '#7f9fcf']); q = x - .7 + k * .115; L = s.r.uniform(.65, 1.05); s.aro(q, d - .7, 1.68, .035, .006, '#bfa06a', 8, 4, eje='x'); P = [(-.06, 1.58), (.06, 1.58), (.2, 1.48), (.19 + .06 * L, 1.55 - L), (-.19 - .06 * L, 1.55 - L), (-.2, 1.48)]
                    s.cara([(q + .02, d - .7 + u, v) for u, v in P], c, doble=True); s.cara([(q - .025, d - .7 + u, v) for u, v in P], osc(c, .93), doble=True)
            s.placa([(.72 * math.cos(t), 1.25 + 1.12 * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))], d - .09, .08, '#d9b26a'); s.placa([(.66 * math.cos(t), 1.25 + 1.06 * math.sin(t)) for t in (6.2832 * k / 40 for k in range(40))], d - .1, .01, lambda p: mez('#cfe3ea', '#f6fbfc', max(0, min(1, (p.z + p.x) / 2.6))), .55)
    for x in (-3.2, 3.2): s.planta(x, 2.6, 1.3, '#ffffff')
    s.torno(-2.9, -2.6, [(.42, 0), (.45, .1), (.45, .36), (.4, .42)], '#e9a7b6', 24); s.torno(2.9, -2.6, [(.42, 0), (.45, .1), (.45, .36), (.4, .42)], '#a9cfc9', 24)
    for x in (-2, 0, 2):
        for y in (-2, 2): s.lampara(x, y, 2.6, techo=h, f=.42)
TODAS = {'playa': playa, 'alfombra': alfombra, 'pasarela': pasarela, 'probador': probador}
