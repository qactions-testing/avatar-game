#!/usr/bin/env python3
"""Dibuja los tatuajes propios como SVG. Uso: python3 herramientas/tatuajes_propios.py <carpeta>
Negro es la línea; rojo, verde y azul puros son las tintas 1, 2 y 3, que en el juego toman cualquier color."""
import sys, math, random
OUT = sys.argv[1]
S = 'fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"'
R, G, B = '#f00', '#0f0', '#00f'
f = lambda v: f'{v:.1f}'
def guardar(n, c, w=1000, h=1000): open(f'{OUT}/{n}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{c}</svg>\n')
def linea(d, g=8, c='#000', r='none'): return f'<path d="{d}" fill="{r}" stroke="{c}" stroke-width="{g}" stroke-linecap="round" stroke-linejoin="round"/>'
def relleno(d, c='#000'): return f'<path d="{d}" fill="{c}"/>'
def disco(x, y, r, c='#000'): return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{c}"/>'
def aro(x, y, r, g=6, c='#000', fondo='none'): return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{fondo}" stroke="{c}" stroke-width="{g}"/>'
def girar(c, a, x=500, y=500): return f'<g transform="rotate({f(a)} {x} {y})">{c}</g>'
def espejo(c, w=1000): return c + f'<g transform="translate({w} 0) scale(-1 1)">{c}</g>'
def pol(ps, cierra=True): return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in ps) + ('Z' if cierra else '')
def petalo(r0, r1, a, x=500, y=500): m = (r0 + r1) / 2; return f'M{x} {f(y-r0)}C{f(x+a)} {f(y-r0-(r1-r0)*.35)} {f(x+a)} {f(y-r0-(r1-r0)*.7)} {x} {f(y-r1)}C{f(x-a)} {f(y-r0-(r1-r0)*.7)} {f(x-a)} {f(y-r0-(r1-r0)*.35)} {x} {f(y-r0)}Z'
def ronda(c, n, a0=0): return ''.join(girar(c, a0 + i * 360 / n) for i in range(n))
def hoja(x, y, a, l, w, g=6, nervio=True, r='none'):
    c = f'M0 0C{f(l*.3)} {f(-w)} {f(l*.75)} {f(-w*.8)} {l} 0C{f(l*.75)} {f(w*.8)} {f(l*.3)} {f(w)} 0 0Z'
    return f'<g transform="translate({f(x)} {f(y)}) rotate({f(a)})">{linea(c, g, r=r)}' + (linea(f'M0 0L{f(l*.78)} 0', g * .6) if nervio else '') + '</g>'

# --- Tradicional americano ---
ala = 'M430 470C300 430 170 300 60 90C200 130 330 190 420 270C500 340 540 420 520 500Z'
plumas = ''.join(linea(d, 11) for d in ('M150 175C250 260 340 330 440 400', 'M115 150C190 280 300 400 430 455', 'M250 190C330 250 410 320 470 400'))
g = linea('M560 560C640 700 700 800 690 950C640 880 600 830 560 790C570 860 560 900 530 960C500 860 470 740 440 610Z', 16, r=B)
g += linea('M540 640C590 730 620 790 650 850M500 650C520 740 530 800 530 860', 9)
g += linea('M600 500C760 420 880 300 950 110C830 150 700 210 620 300C560 370 530 430 540 500Z', 16, r=B) + ''.join(linea(d, 11) for d in ('M860 210C780 310 700 390 610 450', 'M760 230C690 290 630 350 580 420', 'M905 170C850 300 760 410 640 480'))
g += linea(ala, 16, r=B) + plumas
g += linea('M330 330C290 330 230 350 170 395C220 400 260 410 290 430C300 520 370 620 470 660C560 690 620 630 610 560C600 480 520 400 440 360C410 340 370 330 330 330Z', 16, r=B)
g += linea('M290 430C300 520 370 620 470 660C550 685 600 640 605 590C540 600 470 570 420 510C390 470 340 430 290 430Z', 14, r='#fff') + relleno('M292 425C300 480 330 530 372 562C390 520 380 470 350 430Z', R) + linea('M292 425C300 480 330 530 372 562C390 520 380 470 350 430', 11)
g += disco(318, 382, 15) + linea('M170 395C200 395 240 396 275 402', 9) + linea('M430 590C450 585 465 575 475 565M480 625C500 620 515 610 525 598', 8)
guardar('golondrina', g)
cor = 'M500 850C260 680 110 520 130 330C145 200 280 130 390 190C440 215 480 260 500 310C520 260 560 215 610 190C720 130 855 200 870 330C890 520 740 680 500 850Z'
g = linea(cor, 18, r=R) + linea('M205 300C215 250 255 225 300 225', 14, '#fff') + ''.join(linea(f'M{800-i*22} {300+i*34}C{820-i*24} {370+i*30} {780-i*26} {450+i*24} {720-i*28} {520+i*20}', 9) for i in range(4))
cinta = 'M95 545C210 470 360 560 500 540C640 520 760 430 905 480L905 610C760 560 640 650 500 670C360 690 210 600 95 675Z'
g += linea('M95 560L30 640L110 690L70 800L230 720L215 625Z', 15, r=G) + linea('M905 500L975 560L905 640L960 740L790 690L790 585Z', 15, r=G) + linea(cinta, 17, r=G)
g += linea('M130 640C230 590 330 645 430 655M570 640C680 610 760 560 870 585', 6) + ''.join(f'<path d="{estre}" fill="#000"/>' for estre in [pol([(x + (30 if i % 2 == 0 else 12) * math.sin(i * math.pi / 5), y - (30 if i % 2 == 0 else 12) * math.cos(i * math.pi / 5)) for i in range(10)]) for x, y in ((300, 580), (500, 605), (700, 562))])
g += ''.join(linea(f'M{500+x} {y0}L{500+x*1.5:.0f} {y1}', 11) for x, y0, y1 in ((0, 235, 130), (-60, 175, 90), (60, 175, 90), (-150, 130, 60), (150, 130, 60)))
guardar('corazon_cinta', g)

# --- Ornamental ---
g = disco(500, 500, 14) + aro(500, 500, 34, 5) + ronda(linea(petalo(40, 118, 26), 6), 12) + ronda(relleno(petalo(48, 92, 9)), 12)
g += aro(500, 500, 128, 5) + ronda(disco(500, 354, 7), 24) + ronda(linea(petalo(152, 262, 44), 7) + linea(petalo(162, 236, 24), 4) + relleno(petalo(172, 214, 10)), 12, 15)
g += ronda(linea(petalo(190, 318, 40), 6) + ''.join(linea(f'M500 {500-r}L{500+s*13} {500-r-14}', 3) for r in (240, 256, 272, 288) for s in (1, -1)), 12) + aro(500, 500, 330, 4) + aro(500, 500, 342, 7)
g += ronda(linea('M500 158C530 120 556 112 590 122', 6) + linea('M500 158C470 120 444 112 410 122', 6) + relleno(petalo(356, 408, 13)) + disco(500, 76, 8) + disco(500, 54, 5) + disco(500, 37, 3), 12) + ronda(linea(petalo(350, 436, 34), 5) + disco(500, 116, 6), 12, 15)
guardar('mandala', g)
g = disco(500, 60, 9) + linea(petalo(0, 120, 34, 500, 210), 6) + relleno(petalo(24, 84, 12, 500, 210))
for a, l in ((38, 150), (70, 190)): g += girar(linea(petalo(0, l, 34, 500, 230), 6) + linea(petalo(18, l * .78, 17, 500, 230), 4), a, 500, 230) + girar(linea(petalo(0, l, 34, 500, 230), 6) + linea(petalo(18, l * .78, 17, 500, 230), 4), -a, 500, 230)
def cadena(x0, y0, x1, y1, cae, n=17):
    r = ''
    for i in range(n + 1): t = i / n; r += disco(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + cae * 4 * t * (1 - t), 5.5 if i % 4 else 9)
    return r
m = cadena(310, 175, 60, 120, 60) + cadena(330, 215, 95, 210, 110) + cadena(60, 120, 95, 210, 0, 5) + linea(petalo(-10, 60, 16, 60, 105), 5) + cadena(500, 345, 330, 215, 90, 15) + cadena(500, 420, 270, 262, 150, 21) + disco(270, 262, 10) + linea('M270 275C250 310 250 340 270 372C290 340 290 310 270 275Z', 5) + disco(270, 388, 5)
g += espejo(m) + aro(500, 270, 26, 6) + disco(500, 270, 10) + linea('M500 300C440 345 440 400 500 450C560 400 560 345 500 300Z', 7) + linea('M500 325C468 352 468 390 500 420C532 390 532 352 500 325Z', 4) + relleno('M500 345C485 360 485 382 500 398C515 382 515 360 500 345Z')
g += disco(500, 474, 9) + linea('M500 490C470 540 476 600 500 660C524 600 530 540 500 490Z', 6) + relleno('M500 520C488 550 490 590 500 622C510 590 512 550 500 520Z') + ''.join(disco(500, 684 + i * 22, 7 - i) for i in range(5))
guardar('esternon', g, 1000, 800)
g = ''.join(f'<rect x="0" y="{y}" width="1600" height="{h}"/>' for y, h in ((20, 8), (36, 3), (281, 3), (292, 8)))
for i in range(16):
    x = 50 + i * 100; g += linea(f'M{x-50} 160C{x-25} 90 {x+25} 90 {x+50} 160C{x+25} 230 {x-25} 230 {x-50} 160Z', 5) + relleno(f'M{x} 128L{x+16} 160L{x} 192L{x-16} 160Z') + disco(x - 50, 70, 6) + disco(x - 50, 250, 6) + disco(x, 66, 3.5) + disco(x, 254, 3.5) + linea(f'M{x-50} 160L{x-50} 90M{x-50} 160L{x-50} 230', 3) + aro(x - 50, 160, 11, 4, fondo='#fff')
guardar('banda', g, 1600, 320)

# --- Geométrico ---
g = aro(500, 500, 430, 7) + aro(500, 500, 452, 3) + '<clipPath id="c"><circle cx="500" cy="500" r="418"/></clipPath><g clip-path="url(#c)">' + aro(500, 330, 95, 6) + ''.join(linea(f'M{500-math.sqrt(max(0,90**2-(y-330)**2)):.0f} {y}H{500+math.sqrt(max(0,90**2-(y-330)**2)):.0f}', 4) for y in range(252, 420, 14))
def monte(ps, luz, paso, c=''):
    x, y = ps; b = 760; s = f'<path d="M{x-luz} {b}L{x} {y}L{x+luz} {b}Z" fill="#fff"/>'
    for i in range(1, int(luz / paso)): t = i * paso / luz; s += linea(f'M{x+luz*t:.0f} {y+(b-y)*t:.0f}L{x+luz*t*.42-30:.0f} {b}', 3.4)
    return s + linea(f'M{x-luz} {b}L{x} {y}L{x+luz} {b}', 9) + linea(f'M{x} {y}L{x-28} {y+(b-y)*.25:.0f}L{x+14} {y+(b-y)*.42:.0f}L{x-34} {b}', 5)
g += monte((250, 470), 230, 15) + monte((760, 440), 260, 15) + monte((500, 360), 290, 14) + f'<rect x="0" y="760" width="1000" height="300" fill="#fff"/>' + linea('M60 762H940', 8) + ''.join(linea(f'M{500-w} {y}H{500+w}', 5) for y, w in ((792, 270), (818, 200), (844, 140), (870, 84), (894, 34))) + '</g>' + ''.join(girar(linea('M500 34V8', 5), a) for a in range(0, 360, 15))
guardar('montana', g)
# Zorro de triángulos: media cara y su espejo
V = dict(o=(150, 70), oi=(330, 250), oe=(130, 330), f=(500, 300), c=(120, 480), ce=(330, 420), m=(250, 640), n=(500, 560), h=(420, 760), p=(500, 850), oj=(300, 480), oj2=(410, 520), q=(410, 640), oc=(200, 200))
T = [('o', 'oi', 'oc'), ('o', 'oc', 'oe'), ('oc', 'oi', 'oe'), ('oi', 'f', 'ce'), ('oe', 'oi', 'ce'), ('oe', 'ce', 'c'), ('f', 'n', 'ce'), ('ce', 'n', 'oj2'), ('ce', 'oj', 'c'), ('oj', 'oj2', 'q'), ('c', 'oj', 'm'), ('oj', 'q', 'm'), ('oj2', 'n', 'q'), ('m', 'q', 'h'), ('q', 'n', 'p'), ('q', 'p', 'h')]
tono = {0: R, 2: None, 1: R, 3: R, 4: R, 5: R, 6: R, 7: R, 8: R}
g = ''
for i, t in enumerate(T): g += linea(pol([V[k] for k in t]), 7, r=(tono.get(i) or 'none'))
g += relleno(pol([V['ce'], V['oj'], V['oj2']])) + relleno(pol([(460, 790), (500, 770), (500, 850), (470, 830)]))
g += ''.join(linea(f'M{170+i*18:.0f} {225+i*4:.0f}L{150+i*12:.0f} {300-i*4:.0f}', 4) for i in range(7))
guardar('zorro', espejo(g))
random.seed(4); g = aro(500, 520, 250, 8) + linea(pol([(500, 60), (930, 805), (70, 805)]), 9) + linea(pol([(500, 120), (878, 775), (122, 775)]), 3.5)
g += relleno('M500 290A230 230 0 1 0 500 750A300 300 0 0 1 500 290Z')
for i in range(1500):
    a = random.uniform(-1.5, 1.5); r = 232 * math.sqrt(random.random()); x = 500 + r * math.cos(a); y = 520 + r * math.sin(a); d = (x - 460) / 260
    if random.random() > d ** .7: g += disco(x, y, random.uniform(2, 3.6))
g += ''.join(girar(linea(f'M500 {520-268}V{520-268-(46 if a%30==0 else 24)}', 5), a, 500, 520) for a in range(0, 360, 10)) + disco(500, 905, 11) + disco(465, 905, 6) + disco(535, 905, 6)
guardar('eclipse', g)

# --- Minimalista ---
g = ''.join(linea(pol([(60 + i * 4, y - 34 * math.sin(i * 4 / 880 * 6 * math.pi)) for i in range(221)], False), 11) for y in (90, 175, 260))
guardar('olas', g, 1000, 350)
E1 = [(90, 420), (250, 300), (400, 330), (540, 210), (700, 250), (860, 90), (640, 420), (780, 500)]
g = ''.join(linea(f'M{a[0]} {a[1]}L{b[0]} {b[1]}', 4.5) for a, b in [(E1[i], E1[j]) for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (4, 6), (6, 7))])
def astro(x, y, r): return f'<path d="M{x} {y-r}Q{x+r*.14:.1f} {y-r*.14:.1f} {x+r} {y}Q{x+r*.14:.1f} {y+r*.14:.1f} {x} {y+r}Q{x-r*.14:.1f} {y+r*.14:.1f} {x-r} {y}Q{x-r*.14:.1f} {y-r*.14:.1f} {x} {y-r}Z" stroke="#fff" stroke-width="10" paint-order="stroke"/>'
g += ''.join(astro(x, y, r) for (x, y), r in zip(E1, (34, 22, 30, 24, 46, 34, 22, 40))) + disco(180, 160, 6) + disco(480, 480, 6) + disco(900, 330, 6) + disco(330, 120, 4)
guardar('constelacion', g, 1000, 600)
g = ''
for i, k in enumerate((-.7, -.25, 1, .25, .7)):
    x, r = 130 + i * 185, (52, 66, 84, 66, 52)[i]; g += aro(x, 120, r, 6); s = 1 if k > 0 else -1; k = abs(k)
    if k == 1: g += disco(x, 120, r)
    else: h = [i * math.pi / 40 for i in range(41)]; g += relleno(pol([(x + s * r * math.sin(a), 120 - r * math.cos(a)) for a in h] + [(x + s * r * k * math.sin(a), 120 - r * math.cos(a)) for a in h[::-1]]))
guardar('fases', g, 1000, 240)
g = linea('M110 560C300 520 600 420 890 110', 9)
for i in range(9): t = .08 + i * .1; x = 110 * (1-t)**3 + 900 * t * (1-t)**2 + 1800 * t*t * (1-t) + 890 * t**3; y = 560 * (1-t)**3 + 1560 * t * (1-t)**2 + 1260 * t*t * (1-t) + 110 * t**3; a = -12 - 34 * t; g += hoja(x, y, a - 48, 150 - i * 7, 30, 8, False) + hoja(x, y, a + 48, 150 - i * 7, 30, 8, False)
guardar('rama', g + hoja(885, 115, -46, 96, 24, 8, False), 1000, 700)

# --- Motivos inspirados en estilos de distintos pueblos: geometría textil y arquitectónica, sin símbolos sagrados ---
u = 40; g = ''.join(f'<rect x="0" y="{y}" width="1600" height="16"/>' for y in (0, 464))
def escalera(x, y, filas, c): return ''.join(f'<rect x="{x-w*u/2:.0f}" y="{y+i*u}" width="{w*u}" height="{u+1}" fill="{c}"/>' for i, w in enumerate(filas))
for i in range(4): x = 200 + i * 400; g += escalera(x, 60, (1, 3, 5, 7, 9, 7, 5, 3, 1), '#000') + escalera(x, 140, (1, 3, 5, 3, 1), '#fff') + escalera(x, 180, (1, 3, 1), R) + escalera(x - 200, 60, (5, 3, 1), R) + escalera(x - 200, 300, (1, 3, 5), R)
g += escalera(1600, 60, (5, 3, 1), R) + escalera(1600, 300, (1, 3, 5), R)
guardar('guarda_pampa', g, 1600, 480)
g = ''.join(f'<rect x="0" y="{y}" width="1600" height="18"/>' for y in (0, 382)); u = 36
for i in range(4):
    x = i * 400 + 8; g += ''.join(f'<rect x="{x+k*u}" y="{330-(k+1)*u}" width="{u+1}" height="{(k+1)*u+30}"/>' for k in range(5)) + linea(f'M{x+5*u+16} 344V66H{x+376}V250H{x+262}V156H{x+318}', 32).replace('round', 'butt', 1).replace('stroke-linejoin="round"', 'stroke-linejoin="miter"')
guardar('greca', g, 1600, 400)
# Luna para las acuarelas
g = relleno('M640 130A390 390 0 1 0 640 870A470 470 0 0 1 640 130Z') + ''.join(astro(x, y, r) for x, y, r in ((690, 380, 70), (820, 560, 40), (610, 610, 30)))
guardar('luna', g)

# ===== Fase 18 =====
def estrella(x, y, r, r2, n, c='#000', a0=0): return pol([(x + (r if i % 2 == 0 else r2) * math.sin(a0 + i * math.pi / n), y - (r if i % 2 == 0 else r2) * math.cos(a0 + i * math.pi / n)) for i in range(2 * n)])
def mover(c, x, y, k=1, a=0): return f'<g transform="translate({f(x)} {f(y)}) rotate({f(a)}) scale({k})">{c}</g>'
CORAZON = 'M0 95C-95 30 -110 -10 -95 -48C-78 -88 -25 -88 0 -45C25 -88 78 -88 95 -48C110 -10 95 30 0 95Z'
PICA = 'M0 -95C30 -55 95 -25 92 22C88 62 40 68 14 38C16 66 24 82 40 95H-40C-24 82 -16 66 -14 38C-40 68 -88 62 -92 22C-95 -25 -30 -55 0 -95Z'
def puntos_en(x0, x1, y0, y1, dens, k, r=(2, 3.6)):
    """Sombra de puntitos: `dens(x, y)` de 0 a 1."""
    z = random.Random(k); s = ''
    for _ in range(9000):
        x, y = z.uniform(x0, x1), z.uniform(y0, y1)
        if z.random() < dens(x, y): s += disco(x, y, z.uniform(*r))
    return s

# --- Tradicional americano ---
def dado(caras):
    t, i, d = 'M0 -200L175 -110L0 -20L-175 -110Z', 'M-175 -110L0 -20V190L-175 90Z', 'M175 -110L0 -20V190L175 90Z'; s = linea(t, 13, r='#fff') + linea(i, 13, r=R) + linea(d, 13, r='#000')
    e = lambda x, y, m, c: f'<ellipse transform="matrix({m} {x} {y})" rx="17" ry="17" fill="{c}"/>'
    pos = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    for (u, v) in pos[caras[0]]: s += e(48 * (u - v), -110 + 25 * (u + v), '.95 .45 -.95 .45', '#000')
    for (u, v) in pos[caras[1]]: s += e(-87 + 46 * u, 38 + 23 * u + 52 * v, '.85 .45 0 1', '#fff')
    for (u, v) in pos[caras[2]]: s += e(87 + 46 * u, 38 - 23 * u + 52 * v, '.85 -.45 0 1', '#fff')
    return s
guardar('dados', mover(dado((5, 3, 1)), 285, 370, 1.12, -12) + mover(dado((2, 6, 5)), 690, 480, 1.12, 14) + ''.join(linea(d, 11) for d in ('M90 90L50 40M200 60L190 5M830 130L870 80M930 230L985 205M120 700L70 745M260 740L245 800')), 1000, 820)
g = ''
for i in range(5):
    a = i * 72; g += girar(relleno('M500 500L500 40L612 346Z') + linea('M500 500L500 40L612 346Z', 11), a) + girar(linea('M500 500L500 40L388 346Z', 11, r=R), a)
guardar('estrella_nautica', aro(500, 500, 478, 9) + g)
g = linea('M330 560C340 380 420 210 610 110C640 280 660 420 650 600', 17, G) + linea('M330 560C340 380 420 210 610 110C640 280 660 420 650 600', 9)
g += linea('M610 110C520 40 380 40 280 130C390 190 520 190 610 110Z', 14, r=G) + linea('M590 112C500 100 420 105 340 130M480 78L450 104M520 150L480 110M430 160L410 118', 8) + linea('M610 110C700 60 800 80 860 160C770 190 680 180 610 110Z', 14, r=G) + linea('M635 115C700 112 760 125 815 150', 8)
for x, y, r in ((320, 710, 165), (670, 750, 165)):
    g += f'<path d="M{x} {y-r+35}C{x+60} {y-r-25} {x+r} {y-r+20} {x+r} {y}C{x+r} {y+r*.75} {x+r*.5} {y+r} {x} {y+r}C{x-r*.5} {y+r} {x-r} {y+r*.75} {x-r} {y}C{x-r} {y-r+20} {x-60} {y-r-25} {x} {y-r+35}Z" fill="{R}" stroke="#000" stroke-width="16"/>' + relleno(f'M{x+r-18} {y-20}C{x+r-14} {y+90} {x+90} {y+r-10} {x-30} {y+r-14}C{x+50} {y+r-50} {x+110} {y+60} {x+r-18} {y-20}Z') + linea(f'M{x-105} {y+5}C{x-108} {y-50} {x-85} {y-85} {x-50} {y-95}', 20, '#fff') + disco(x - 100, y + 45, 11, '#fff')
guardar('cerezas', g, 1000, 960)
def carta(sig, c, n): return f'<rect x="-170" y="-250" width="340" height="500" rx="34" fill="#fff" stroke="#000" stroke-width="14"/>' + mover(relleno(sig, c), 0, 0, 1.15) + (mover(linea(sig, 10), 0, 0, 1.15) if c == R else '') + ''.join(girar(mover(relleno(sig, c), -122, -145, .26) + linea('M-140 -186L-122 -226L-104 -186M-133 -200H-111', 9, c), a, 0, 0) for a in (0, 180))
guardar('naipes', mover(carta(PICA, '#000', 0), 340, 420, 1.1, -17) + mover(carta(CORAZON, R, 0), 640, 440, 1.1, 13) + ''.join(linea(d, 11) for d in ('M880 110L925 55M940 200L990 175M100 90L60 40')), 1000, 850)
g = aro(500, 500, 420, 18, fondo='#000') + relleno('M150 420C170 270 280 160 420 130C330 200 230 300 190 440Z', '#fff') + aro(520, 470, 185, 10, fondo='#fff') + aro(520, 415, 56, 34) + aro(520, 528, 68, 36) + puntos_en(560, 900, 520, 900, lambda x, y: .16 if 350 < math.hypot(x - 500, y - 500) < 402 else 0, 3).replace('#000', '#fff')
g += ''.join(girar(relleno('M500 78C470 30 505 0 490 -50C540 -20 560 30 540 82Z', R) + linea('M500 78C470 30 505 0 490 -50C540 -20 560 30 540 82', 12), a) for a in (-64, -40, -16, 8, 32, 56))
guardar('bola_ocho', mover(g, 0, 70), 1000, 1010)

# --- Japonés ---
def escamas(w, h, r):
    s = ''; fila = 0; y = 0
    while y < h + r:
        x = (fila % 2) * r
        while x < w + r: s += ''.join(aro(x, y + r, q * r, 7 if q == 1 else 5, fondo='#fff') for q in (1, .72, .44)) + disco(x, y + r, r * .17); x += 2 * r
        y += r * .5; fila += 1
    return s
def abre(x, y, r, a): a = math.radians(a); return x + r * math.sin(a), y - r * math.cos(a)
P = [(500, 760)]; ab = 74
sector = lambda r0, r1: 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in [abre(500, 760, r1, a) for a in range(-ab, ab + 1, 2)] + [abre(500, 760, r0, a) for a in range(ab, -ab - 1, -2)]) + 'Z'
g = f'<clipPath id="ab"><path d="{sector(270, 640)}"/></clipPath><g clip-path="url(#ab)"><path d="{sector(270, 640)}" fill="{R}"/>' + disco(660, 330, 120, '#fff') + mover(escamas(1100, 260, 62), -40, 470) + '</g>' + linea(sector(270, 640), 14)
for i in range(13): a = -ab + i * 2 * ab / 12; (x0, y0), (x1, y1), (x2, y2) = abre(500, 760, 0, a), abre(500, 760, 270, a), abre(500, 760, 640, a); g += linea(f'M{f(x0)} {f(y0)}L{f(x1)} {f(y1)}', 13) + linea(f'M{f(x1)} {f(y1)}L{f(x2)} {f(y2)}', 5)
g += aro(500, 760, 20, 10, fondo='#fff') + linea('M500 780C470 830 540 850 505 905', 9) + relleno('M490 900H522L540 985H474Z', R) + linea('M490 900H522L540 985H474ZM498 910L492 980M510 910L516 980', 6)
guardar('abanico', mover(g, 500, 500, .76).replace('scale(0.76)', 'scale(0.76) translate(-500 -540)'))
g = f'<clipPath id="q"><rect x="10" y="10" width="1580" height="400"/></clipPath><g clip-path="url(#q)">' + mover(escamas(1680, 420, 80), -40, 0) + '</g>' + ''.join(f'<rect x="0" y="{y}" width="1600" height="16"/>' for y in (0, 404))
guardar('olas_japonesas', g, 1600, 420)

# --- Blackwork ---
g = f'<rect x="0" y="70" width="1600" height="120"/><rect x="0" y="330" width="1600" height="60"/>' + ''.join(f'<rect x="0" y="{y}" width="1600" height="8"/>' for y in (40, 212, 300, 412)) + ''.join(relleno(pol([(x, 226), (x + 40, 256), (x, 286), (x - 40, 256)])) for x in range(40, 1600, 80)) + puntos_en(0, 1600, 425, 560, lambda x, y: ((560 - y) / 140) ** 2 * .75, 9, (3, 5))
guardar('brazalete_macizo', g, 1600, 570)

# --- Ornamental ---
g = ''
for i, y in enumerate(range(90, 1500, 175)):
    k = .62 + .38 * math.sin(math.pi * (i + 1) / 9.5); m = linea('M0 -72C34 -40 34 40 0 72C-34 40 -34 -40 0 -72Z', 7) + relleno('M0 -40C16 -20 16 20 0 40C-16 20 -16 -20 0 -40Z')
    for s in (1, -1): m += f'<g transform="scale({s} 1)">' + linea('M30 0C70 -60 130 -62 150 -20C160 10 128 28 112 6', 7) + linea('M36 14C70 60 110 62 128 44', 5) + linea('M44 -22C80 -92 150 -96 196 -58', 4) + disco(166, 22, 7) + disco(184, 2, 5) + disco(207, -52, 6) + '</g>'
    g += mover(m, 230, y, round(k, 3)) + (disco(230, y + 88, 8) if y < 1400 else '')
g += disco(230, 8, 7) + ''.join(disco(230, 1420 + 95 + j * 24, 8 - 1.5 * j) for j in range(5))
guardar('columna', g, 460, 1640)
g = ''.join(f'<rect x="0" y="{y}" width="1600" height="{h}"/>' for y, h in ((60, 9), (78, 4), (180, 4), (194, 9)))
for x in range(0, 1601, 100): g += linea(f'M{x} 203C{x+4} 270 {x+30} 300 {x+50} 300C{x+70} 300 {x+96} 270 {x+100} 203', 7) + linea(f'M{x+18} 203C{x+22} 250 {x+36} 272 {x+50} 272C{x+64} 272 {x+78} 250 {x+82} 203', 4) + relleno(petalo(0, 42, 9, x + 50, 258)) + disco(x + 50, 322, 7) + disco(x, 226, 5) + ''.join(linea(f'M{x+i} 82L{x+i+50} 180M{x+i+50} 82L{x+i} 180', 3) for i in (0, 50)) + disco(x + 25, 131, 6) + disco(x + 75, 131, 6)
lazo = 'M800 130C740 20 600 0 560 60C530 130 580 220 640 220C700 220 760 180 800 130Z'; g += linea(lazo, 10, r='#fff') + f'<g transform="translate(1600 0) scale(-1 1)">{linea(lazo, 10, r="#fff")}</g>' + ''.join(linea(d, 6) for d in ('M770 128C710 90 650 80 610 95M770 138C710 165 660 175 625 165', 'M830 128C890 90 950 80 990 95M830 138C890 165 940 175 975 165')) + linea('M785 150C750 230 700 300 640 370L700 372L712 420C770 340 800 250 812 160ZM815 150C850 230 900 300 960 370L900 372L888 420C830 340 800 250 788 160Z', 9, r='#fff') + f'<rect x="762" y="92" width="76" height="80" rx="22" fill="#fff" stroke="#000" stroke-width="10"/>'
guardar('liga', g, 1600, 430)

# --- Geométrico ---
def hexa(x, y, r): return [(x + r * math.sin(math.radians(a)), y - r * math.cos(math.radians(a))) for a in range(0, 360, 60)]
g = ''; z = random.Random(5)
for q in range(-3, 4):
    for r in range(-3, 4):
        if abs(q + r) > 3: continue
        x, y = 500 + 122 * (q + r / 2), 500 + 105.6 * r; d = max(abs(q), abs(r), abs(q + r)); H = hexa(x, y, 70)
        if d == 3 and (q * 5 + r * 3) % 4 == 0: continue
        g += linea(pol(H), 6 if d < 3 else 4)
        if d == 0: g += relleno(pol(hexa(x, y, 54)))
        elif d == 1: g += relleno(pol([H[(r - q) % 6], H[((r - q) + 1) % 6], H[((r - q) + 2) % 6], (x, y)])) + linea(pol(hexa(x, y, 46)), 3)
        elif d == 2: g += ''.join(disco(x + a, y + b, 3.4) for a in range(-42, 43, 14) for b in range(-42, 43, 14) if abs(a) + abs(b) * .6 < 44)
        else: g += linea(f'M{f(x)} {f(y)}L{f(H[0][0])} {f(H[0][1])}M{f(x)} {f(y)}L{f(H[2][0])} {f(H[2][1])}M{f(x)} {f(y)}L{f(H[4][0])} {f(H[4][1])}', 3)
guardar('panal', g)
A, w = 420, 92; p = lambda r, a: (500 + r * math.sin(math.radians(a)), 560 - r * math.cos(math.radians(a)))
V0 = [p(A, a) for a in (0, 120, 240)]; ap = lambda k, u, v: tuple(V0[k][i] + u * (V0[(k + 1) % 3][i] - V0[k][i]) + v * (V0[(k + 2) % 3][i] - V0[k][i]) for i in (0, 1)); e = .125; g = ''
for k, modo in enumerate(('negro', 'puntos', 'rayas')):
    brazo = [ap(k, *q) for q in ((0, e), (e, 0), (1 - e, 0), (2 * e, 1 - 3 * e), (2 * e, 1 - 4 * e), (1 - 3 * e, e))]
    g += f'<clipPath id="i{k}"><path d="{pol(brazo)}"/></clipPath>' + linea(pol(brazo), 9, r='#000' if modo == 'negro' else '#fff') + (f'<g clip-path="url(#i{k})">' + (puntos_en(0, 1000, 0, 1000, lambda x, y: .5, 2, (2.6, 4.2)) if modo == 'puntos' else ''.join(linea(f'M{x} 0L{x-300} 1000', 5) for x in range(0, 1400, 17))) + '</g>' if modo != 'negro' else '')
g += aro(500, 560, 432, 4) + ''.join(disco(*p(462, a), 7) for a in range(0, 360, 30))
guardar('triangulos', g, 1000, 1040)

# --- Trazo fino ---
def espiga_lavanda(x, y, a, l, k):
    z = random.Random(k); s = linea(f'M0 0C{l*.02:.0f} {-l*.35:.0f} {-l*.03:.0f} {-l*.7:.0f} 0 {-l}', 4)
    for i in range(9):
        yy = -l * (.52 + .055 * i); t = 1 - i * .07
        for b in (-62, -28, 28, 62): s += f'<g transform="translate(0 {yy:.0f}) rotate({b + z.uniform(-8, 8):.0f}) scale({t:.2f})">' + linea('M0 0C-13 -12 -12 -34 0 -46C12 -34 13 -12 0 0Z', 3.5, r='#fff') + linea('M0 -12V-34', 2) + '</g>'
    return mover(s, x, y, 1, a) + ''.join(mover(hoja(0, -l * h, b, l * .22, l * .024, 3.5), x, y, 1, a) for h, b in ((.12, -58), (.2, -122), (.3, -62), (.38, -118)))
g = ''.join(espiga_lavanda(500 + dx, 960, a, l, i) for i, (dx, a, l) in enumerate(((-14, -24, 760), (14, 25, 740), (-6, -9, 880), (8, 9, 860)))) + linea('M440 800C480 826 520 826 560 800M440 816C480 842 520 842 560 816', 4) + linea('M556 806C620 760 660 790 610 822C590 834 570 826 556 810C590 860 620 880 640 930M556 814C570 860 580 890 575 940', 4)
guardar('lavanda', g)
def margarita(x, y, r, n, k, g0=4): z = random.Random(k); return mover(''.join(f'<g transform="rotate({i * 360 / n + z.uniform(-5, 5):.0f}) scale({z.uniform(.88, 1.06):.2f})">' + linea(f'M0 {-r*.2:.0f}C{r*.24:.0f} {-r*.5:.0f} {r*.2:.0f} {-r*.95:.0f} 0 {-r}C{-r*.2:.0f} {-r*.95:.0f} {-r*.24:.0f} {-r*.5:.0f} 0 {-r*.2:.0f}Z', g0, r='#fff') + linea(f'M0 {-r*.34:.0f}V{-r*.74:.0f}', 2.2) + '</g>' for i in range(n)) + aro(0, 0, r * .24, g0, fondo='#fff') + ''.join(disco(r * .17 * math.sqrt(j / 16) * math.cos(j * 2.4), r * .17 * math.sqrt(j / 16) * math.sin(j * 2.4), 2.6) for j in range(16)), x, y)
tallos = [(330, 330), (520, 210), (690, 360), (430, 470), (590, 500), (200, 480), (820, 210), (240, 180)]
g = ''.join(linea(f'M{x} {y}C{x*.6+200:.0f} {y+260} {480+(x-500)*.1:.0f} 700 {500-(x-500)*.22:.0f} 960', 4) for x, y in tallos)
for x, y in ((820, 210), (240, 180)): g += ''.join(mover(linea('M0 0C-10 -14 -9 -34 0 -44C9 -34 10 -14 0 0Z', 3.5, r='#fff'), x + (8 if i % 2 else -8), y + i * 17 - 40, 1, 40 if i % 2 else -40) for i in range(9))
g += hoja(420, 640, -150, 210, 30, 4) + hoja(570, 650, -28, 220, 30, 4) + hoja(455, 730, -165, 170, 24, 4) + hoja(545, 735, -12, 170, 24, 4) + margarita(330, 330, 118, 13, 1) + margarita(690, 360, 122, 14, 2) + margarita(520, 205, 108, 12, 3) + margarita(430, 480, 86, 11, 4) + margarita(595, 505, 92, 11, 5) + margarita(200, 485, 62, 9, 6)
g += linea('M430 790C480 815 520 815 572 790M430 806C480 832 520 832 572 806M572 796C640 740 690 780 628 816C606 826 586 816 572 800M430 798C360 750 316 790 376 818C400 828 418 814 430 802', 4)
guardar('ramo', g)

# --- Minimalista ---
guardar('avion_papel', linea('M930 90L420 330L540 400L930 90L620 600L540 400', 9) + linea('M540 400L552 560L640 470', 9) + '<path d="M500 460C420 560 300 520 250 600C200 690 310 720 300 640C290 560 150 590 70 700" fill="none" stroke="#000" stroke-width="7" stroke-dasharray="2 24" stroke-linecap="round"/>', 1000, 760)
guardar('latido', linea('M20 210H250L285 160L320 210H370L405 300L455 50L505 330L535 210H600C590 150 640 110 680 150C720 110 780 150 764 210C750 260 700 300 680 318C660 300 625 270 610 232M775 210H980', 9), 1000, 380)
g = linea('M150 100H850', 8) + linea('M850 100L790 62M850 100L790 138', 8) + ''.join(linea(f'M{150+i*26} 100L{112+i*26} 56M{150+i*26} 100L{112+i*26} 144', 6) for i in range(6)) + relleno(pol([(500, 100), (530, 78), (560, 100), (530, 122)])) + ''.join(disco(x, 100, 9) for x in (462, 598))
guardar('flecha', g, 1000, 200)
g = aro(400, 400, 210, 9) + ''.join(girar(linea('M400 150V60' if i % 2 == 0 else 'M400 150C420 125 380 105 400 80', 8), i * 22.5, 400, 400) for i in range(16)) + relleno('M400 200A200 200 0 0 1 400 600A260 260 0 0 0 400 200Z') + linea('M300 370C315 350 345 350 360 370M330 460C350 480 380 484 405 470', 7) + linea('M385 372C400 395 402 420 384 430', 6) + ''.join(disco(x, y, 5, '#fff') for x, y in ((540, 330), (560, 420), (520, 500)))
guardar('sol_luna', g, 800, 800)
g = linea('M40 420L250 150L330 250L480 60L640 270L720 180L960 420', 9) + linea('M210 200L245 230L275 195L300 220M430 125L470 165L505 125L540 150M695 210L722 240L752 218', 6) + aro(800, 90, 46, 7) + linea('M150 470H860M260 505H720M390 540H620', 6)
guardar('montes', g, 1000, 570)
guardar('corazon_trazo', linea('M60 640C220 640 330 560 440 400C540 250 520 110 420 110C320 110 280 230 360 330C440 430 560 500 620 600C660 470 860 380 850 220C840 100 700 80 640 200C590 310 640 480 760 580C830 630 900 640 960 636', 10), 1000, 720)

# --- Acuarela ---
guardar('sierra', relleno(pol([(90, 720), (300, 390), (360, 470), (520, 190), (640, 400), (720, 310), (930, 720)])) + ''.join(relleno(pol(q), '#fff') for q in ([(520, 190), (455, 304), (500, 340), (528, 300), (560, 350), (590, 312)], [(300, 390), (262, 450), (298, 474), (322, 446), (338, 441)], [(720, 310), (690, 345), (716, 380), (742, 356), (752, 368)])) + ''.join(relleno(pol([(x, 720 - h), (x - h * .22, 722), (x + h * .22, 722)])) for x, h in ((130, 150), (180, 110), (840, 170), (890, 120), (790, 100))))
guardar('trazo_corazon', ''.join(linea(d, a, '#000') for d, a in (('M500 330C430 170 220 170 190 340C165 500 330 640 480 780', 30), ('M500 336C570 160 790 180 810 350C825 490 640 620 474 790', 16), ('M250 300C270 250 320 235 360 245', 8))))

# --- Chicano ---
llama = 'M0 0C-60 -40 -80 -110 -40 -180C-34 -140 -10 -130 -4 -160C-10 -230 20 -270 50 -310C44 -240 100 -200 92 -120C108 -130 116 -150 114 -172C146 -110 120 -40 60 0Z'
g = mover(relleno(llama, G) + linea(llama, 13) + mover(linea(llama, 14, r=R), 14, 0, .55), 465, 330, 1.12)
g += linea('M500 860C250 690 120 560 135 415C150 290 320 260 410 340C450 375 485 380 500 330C515 380 550 375 590 340C680 260 850 290 865 415C880 560 750 690 500 860Z', 16, r=R)
esp = lambda x, y, a: mover(relleno('M-9 0L0 -46L9 0Z'), x, y, 1, a)
g += linea('M150 500C280 570 400 470 520 540C640 610 760 520 850 540', 24) + linea('M150 540C270 480 390 600 520 520C640 450 760 600 850 500', 24) + linea('M150 500C280 570 400 470 520 540C640 610 760 520 850 540M150 540C270 480 390 600 520 520C640 450 760 600 850 500', 8, '#fff') + ''.join(esp(x, y, a) for x, y, a in ((220, 505, -20), (300, 560, 200), (380, 505, 14), (470, 560, 170), (560, 495, 10), (650, 575, 190), (720, 520, -12), (790, 565, 165)))
g += relleno('M330 640C300 690 330 720 330 720C330 720 360 690 330 640Z') + relleno('M600 680C570 740 600 770 600 770C600 770 630 740 600 680Z') + linea('M205 400C215 350 255 325 300 330', 14, '#fff') + ''.join(girar(linea('M500 60V10' if i % 2 else 'M500 60V-20', 7), a, 500, 560) for i, a in enumerate((-66, -52, -38, -24, 24, 38, 52, 66)))
guardar('corazon_llamas', mover(g, 0, 50), 1000, 940)

# --- Motivos inspirados en estilos de distintos pueblos ---
cu = linea('M0 0C60 -20 120 -90 100 -160C160 -150 200 -110 190 -50C240 -60 280 -20 270 30C210 30 120 50 0 0Z', 7, r=B) + linea('M20 -6C90 -20 150 -60 150 -110M40 0C120 0 180 -10 230 -4', 5)
q1 = ''.join(girar(mover(cu, 500, 500, 1.25, -45 + 0) , a) for a in (0, 90, 180, 270)) + ''.join(girar(linea(petalo(30, 235, 44), 7, r=B) + relleno(petalo(70, 180, 14)), a) for a in (45, 135, 225, 315)) + aro(500, 500, 40, 8, fondo='#fff') + disco(500, 500, 15)
q1 = ''.join(girar(linea('M500 455C545 360 610 350 690 380C650 300 700 250 760 240C740 320 700 400 545 500Z', 7, r=B) + linea('M520 470C580 410 640 400 700 345', 5) + linea('M500 440C470 330 480 230 500 130C520 230 530 330 500 440Z', 7, r=B) + relleno('M500 380C492 320 494 270 500 220C506 270 508 320 500 380Z') + disco(500, 105, 11) + linea('M455 160C440 110 400 90 360 100C385 130 410 170 455 160ZM545 160C560 110 600 90 640 100C615 130 590 170 545 160Z', 6), a) for a in (0, 90, 180, 270)) + aro(500, 500, 52, 9, fondo='#fff') + ronda(relleno(petalo(18, 44, 8)), 8)
esq = linea('M60 60H330C330 200 200 330 60 330Z', 8) + linea('M90 90H285C280 190 190 280 90 285Z', 5, r=B) + relleno('M110 110C190 110 190 190 110 190Z') + ''.join(disco(*c, 8) for c in ((356, 90), (90, 356), (258, 258)))
guardar('azulejo', '<rect x="16" y="16" width="968" height="968" fill="none" stroke="#000" stroke-width="14"/><rect x="40" y="40" width="920" height="920" fill="none" stroke="#000" stroke-width="5"/>' + ''.join(girar(esq, a) for a in (0, 90, 180, 270)) + q1)
# Rosa de ocho puntas en punto de tejido: cada cuadrado es un punto
u = 34; P8 = {(i + 1, j + 1) for i in range(5) for j in range(i + 1, i + 7)}
cel = lambda a, b, c: f'<rect x="{500 + a * u - u / 2 + 1.5:.1f}" y="{500 + b * u - u / 2 + 1.5:.1f}" width="{u - 3}" height="{u - 3}" fill="{c}"/>'
g = ''.join(cel(sx * a, sy * b, '#000') for i, j in P8 for a, b in ((i, j), (j, i)) for sx in (1, -1) for sy in (1, -1)) + cel(0, 0, R)
g += ''.join(cel(sx * a, sy * b, R) for a, b in ((9, 9), (10, 9), (9, 10), (10, 10), (11, 11), (8, 10), (10, 8), (9, 11), (11, 9)) for sx in (1, -1) for sy in (1, -1)) + ''.join(cel(a, b, R) for k in range(9, 13) for t in range(-(k - 9), k - 8) if abs(t) <= 12 - k + 1 for a, b in ((t, k), (t, -k), (k, t), (-k, t)))
guardar('estrella_tejida', g)
def est8(r, r2, a0=0): return estrella(500, 500, r, r2, 8, a0=a0)
g = linea(est8(470, 392), 8) + ronda(linea(pol([(500, 96), (548, 190), (500, 284), (452, 190)]), 8, r=B), 8) + ronda(linea(pol([(500, 150), (520, 190), (500, 230), (480, 190)]), 4, r='#fff'), 8) + ronda(relleno(pol([(500, 306), (530, 236), (500, 292), (470, 236)])), 8) + ronda(linea(pol([(500, 110), (560, 170), (500, 200), (440, 170)]), 6, r='#000'), 8, 22.5) + ronda(linea(pol([(500, 215), (540, 262), (500, 310), (460, 262)]), 7, r=G), 8, 22.5) + linea(est8(188, 144), 8, r='#fff') + relleno(est8(140, 70)) + linea(est8(78, 44, .39), 5, '#000', '#fff') + disco(500, 500, 18)
guardar('mosaico', g)
u = 20; DIB = ['....X....', '...XRX...', '..XRRRX..', '.XRRXRRX.', 'XRRXXXRRX', '.XRRXRRX.', '..XRRRX..', '...XRX...', '....X....']; GAL = ['X.......X', 'XX.....XX', '.XX...XX.', '..XXRXX..', '...RRR...', '..XXRXX..', '.XX...XX.', 'XX.....XX', 'X.......X']
def punto(x, y, c): a = 2.5; return linea(f'M{x+a} {y+a}L{x+u-a} {y+u-a}M{x+u-a} {y+a}L{x+a} {y+u-a}', 6.5, c)
g = ''
for n in range(8):
    M8 = (DIB, GAL)[n % 2]
    for j, fila in enumerate(M8):
        for i, c in enumerate(fila):
            if c != '.': g += punto(n * 200 + 10 + i * u, 100 + j * u, '#000' if c == 'X' else R)
for i in range(80): g += punto(i * 20, 40, '#000') + punto(i * 20, 320, '#000') + (punto(i * 20, 60, R) + punto(i * 20, 300, R) if i % 4 in (1, 2) else '') + (punto(i * 20, 20, '#000') + punto(i * 20, 340, '#000') if i % 4 == 0 else '')
guardar('punto_cruz', g, 1600, 380)
LL = ['..XX...........', '.XXX...........', '..XX...........', '..XX...........', '..XX..........X', '..XXXXXXXXXXXXX', '..XXXRRXRRXXXX.', '...XXRRXRRXXX..', '...XXXXXXXXXX..', '...XX.....XX...', '...XX.....XX...', '...XX.....XX...', '...XX.....XX...']; u = 22; g = ''.join(f'<rect x="0" y="{y}" width="1600" height="{h}" fill="{c}"/>' for y, h, c in ((0, 14, '#000'), (24, 22, R), (56, 8, '#000'), (396, 8, '#000'), (414, 22, R), (446, 14, '#000')))
for n in range(4):
    for j, fila in enumerate(LL):
        for i, c in enumerate(fila):
            if c != '.': g += f'<rect x="{n * 400 + 6 + i * u}" y="{88 + j * u}" width="{u + .6}" height="{u + .6}" fill="{"#000" if c == "X" else R}"/>'
    g += ''.join(f'<rect x="{n * 400 + 366 - (k if k < 6 else 11 - k) * 7}" y="{104 + k * 21}" width="{14 * (k if k < 6 else 11 - k) + 6}" height="21.6" fill="{R if k % 3 == 1 else "#000"}"/>' for k in range(12))
guardar('llamas', g, 1600, 460)
hueco = lambda d: relleno(d, '#fff')
g = relleno('M60 60H940V640C900 700 860 700 820 640C780 700 740 700 700 640C660 700 620 700 580 640C540 720 460 720 420 640C380 700 340 700 300 640C260 700 220 700 180 640C140 700 100 700 60 640Z', R) + ''.join(hueco(f'M{x} 84h34v34h-34z') for x in range(84, 900, 66)) + ''.join(hueco(f'M{x} 600l18 -30l18 30l-18 30z') for x in range(84, 890, 80))
flo = ronda(hueco(petalo(46, 150, 40, 500, 350)), 8).replace('500 500)', '500 350)') + aro(500, 350, 26, 12, '#fff')
g += flo + ''.join(f'<g transform="translate({x} 350) scale({s} 1)">' + hueco('M0 0C40 -50 90 -70 150 -60C140 -10 90 30 0 0Z') + hueco('M10 30C60 40 110 70 120 130C70 130 20 100 10 30Z') + hueco('M0 -40C20 -90 10 -140 -30 -180C-50 -120 -40 -70 0 -40Z') + '</g>' for x, s in ((690, 1), (310, -1))) + ''.join(hueco(f'M{x} {y}l22 -26l22 26l-22 26z') for x, y in ((90, 200), (866, 200), (90, 500), (866, 500), (300, 190), (656, 190), (300, 520), (656, 520)))
g += linea('M0 60C300 40 700 40 1000 60', 8)
guardar('papel_picado', g, 1000, 720)
