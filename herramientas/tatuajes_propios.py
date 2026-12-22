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
