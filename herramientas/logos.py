#!/usr/bin/env python3
"""Arma contenido/marcas.json: 25 marcas inventadas con su logo en trazos.
Uso: python3 herramientas/logos.py <carpeta node_modules con @fontsource/*> <salida.json>   (necesita fonttools y brotli)
Las letras salen de tipografías con licencia OFL, que permite usarlas en logos; las formas están dibujadas acá con cuentas."""
import json, math, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FUENTES, SALIDA = sys.argv[1], sys.argv[2]
_f = {}
def fuente(n, peso=400):
    k = f'{n}-{peso}'
    if k not in _f: _f[k] = TTFont(f'{FUENTES}/@fontsource/{n}/files/{n}-latin-{peso}-normal.woff2')
    return _f[k]
r = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def texto(s, f, x, y, alto, color, peso=400, aire=0, ancho=None, incl=0):
    """Texto con la altura de la letra más alta en `alto`; (x, y) es arriba a la izquierda. Devuelve trazo y ancho."""
    F = fuente(f, peso); g = F.getGlyphSet(); m = F.getBestCmap(); u = 0; pos = []
    b = [1e9, 1e9, -1e9, -1e9]
    for c in s:
        n = m[ord(c)]; p = BoundsPen(g); g[n].draw(p); pos.append((n, u))
        if p.bounds: b = [min(b[0], u + p.bounds[0]), min(b[1], p.bounds[1]), max(b[2], u + p.bounds[2]), max(b[3], p.bounds[3])]
        u += g[n].width + aire * F['head'].unitsPerEm
    k = alto / (b[3] - b[1]); kx = k if ancho is None else ancho / (b[2] - b[0]); d = []
    for n, o in pos:
        q = SVGPathPen(g, ntos=r); g[n].draw(TransformPen(q, (kx, 0, incl * k, -k, x + (o - b[0]) * kx - incl * k * b[1], y + b[3] * k))); d.append(q.getCommands())
    return {'d': ''.join(d), 'c': color}, (b[2] - b[0]) * kx + incl * alto
def pol(ps, c): return {'d': 'M' + 'L'.join(f'{r(x)} {r(y)}' for x, y in ps) + 'Z', 'c': c}
def circ(x, y, R, hueco=False): s = 0 if hueco else 1; return f'M{r(x - R)} {r(y)}A{r(R)} {r(R)} 0 1 {s} {r(x + R)} {r(y)}A{r(R)} {r(R)} 0 1 {s} {r(x - R)} {r(y)}Z'
def disco(x, y, R, c): return {'d': circ(x, y, R), 'c': c}
def aro(x, y, R, g, c): return {'d': circ(x, y, R) + circ(x, y, R - g, True), 'c': c}
def estrella(x, y, R, n, k, c, a0=-90): return pol([(x + (R if i % 2 == 0 else R * k) * math.cos(math.radians(a0 + i * 180 / n)), y + (R if i % 2 == 0 else R * k) * math.sin(math.radians(a0 + i * 180 / n))) for i in range(2 * n)], c)
def caja(x, y, w, h, R, c): return {'d': f'M{r(x + R)} {r(y)}H{r(x + w - R)}A{R} {R} 0 0 1 {r(x + w)} {r(y + R)}V{r(y + h - R)}A{R} {R} 0 0 1 {r(x + w - R)} {r(y + h)}H{r(x + R)}A{R} {R} 0 0 1 {r(x)} {r(y + h - R)}V{r(y + R)}A{R} {R} 0 0 1 {r(x + R)} {r(y)}Z', 'c': c}
def petalos(x, y, R, n, g, c, a0=-90):
    d = ''
    for i in range(n):
        a = math.radians(a0 + i * 360 / n); X, Y = math.cos(a), math.sin(a); p = lambda l, t: f'{r(x + X * l - Y * t)} {r(y + Y * l + X * t)}'
        d += f'M{p(R * .12, 0)}C{p(R * .4, g)} {p(R * .85, g)} {p(R, 0)}C{p(R * .85, -g)} {p(R * .4, -g)} {p(R * .12, 0)}Z'
    return {'d': d, 'c': c}
def onda(x, y, w, a, g, n, c):
    p = [(x + w * i / 48, y + a * math.sin(i / 48 * n * 2 * math.pi)) for i in range(49)]; return pol([(X, Y - g / 2) for X, Y in p] + [(X, Y + g / 2) for X, Y in reversed(p)], c)
def pixeles(x, y, u, filas, colores): return [{'d': ''.join(f'M{r(x + i * u)} {r(y + j * u)}h{u}v{u}h-{u}Z' for j, f in enumerate(filas) for i, q in enumerate(f) if q == k), 'c': c} for k, c in colores.items()]

def armar(iso, w_iso, h_iso, s, f, alto, color, modo='debajo', sep=10, **k):
    """Isotipo más nombre, uno abajo del otro o al costado."""
    t, w = texto(s, f, 0, 0, alto, color, **k); W = max(w, w_iso) if modo == 'debajo' else w_iso + sep + w; H = h_iso + sep + alto if modo == 'debajo' else max(h_iso, alto)
    if modo == 'debajo': dx, tx, ty, dy = (W - w_iso) / 2, (W - w) / 2, h_iso + sep, 0
    else: dx, tx, ty, dy = 0, w_iso + sep, (H - alto) / 2, (H - h_iso) / 2
    t, _ = texto(s, f, tx, ty, alto, color, **k); return W, H, [*iso(dx, dy), t]
def solo(s, f, alto, color, **k): t, w = texto(s, f, 0, 0, alto, color, **k); return w, alto, [t]
def en_caja(s, f, alto, color, fondo, px, py, R, extra=None, **k):
    _, w = texto(s, f, 0, 0, alto, color, **k); t, _ = texto(s, f, px, py, alto, color, **k); W, H = w + 2 * px, alto + 2 * py; return W, H, [caja(0, 0, W, H, R, fondo), *(extra(W, H) if extra else []), t]

M = []
def marca(id, nombre, desde, rubro, lema, colores, l): w, h, t = l; M.append({'id': id, 'nombre': nombre, 'desde': desde, 'rubro': rubro, 'lema': lema, 'colores': colores, 'logo': {'w': round(w, 1), 'h': round(h, 1), 'trazos': t}})

marca('foxtrina', 'Foxtrina', 1926, 'Vestidos de baile', 'Art déco, brillo y flecos: para salir de noche y volver de día.', ['#1b1a1f', '#c9a24a', '#f2e6cf'], armar(lambda x, y: [pol([(x + 50 + 50 * math.cos(math.radians(180 + i * 22.5 + d)) * q, y + 50 + 50 * math.sin(math.radians(180 + i * 22.5 + d)) * q) for d, q in ((3, 1), (19.5, 1), (11.25, .22))], '#c9a24a') for i in range(8)], 100, 50, 'FOXTRINA', 'limelight', 26, '#c9a24a'))
marca('ferrolana', 'Ferrolana', 1935, 'Tejidos de lana', 'Pulóveres que se heredan. Pican un poco, abrigan mucho.', ['#7a2e2a', '#efe3cf', '#2f4a3c'], armar(lambda x, y: [disco(x + 30, y + 30, 30, '#7a2e2a'), *[onda(x + 6, y + 14 + i * 11, 48, 3, 3.4, 2, '#efe3cf') for i in range(4)]], 60, 60, 'Ferrolana', 'rozha-one', 34, '#7a2e2a', 'costado', 12))
marca('tornillar', 'Tornillar', 1948, 'Ropa de trabajo', 'Denim grueso, costura doble y bolsillos donde hacen falta.', ['#23304d', '#d9772b', '#f1e7d2'], en_caja('TORNILLAR', 'alfa-slab-one', 28, '#f1e7d2', '#23304d', 18, 14, 4, lambda W, H: [disco(9, 9, 3, '#d9772b'), disco(W - 9, 9, 3, '#d9772b'), disco(9, H - 9, 3, '#d9772b'), disco(W - 9, H - 9, 3, '#d9772b')]))
marca('trotamar', 'Trotamar', 1955, 'Estilo marinero', 'Rayas, lona y sal. Inventada en un puerto sin barcos.', ['#1c3557', '#ffffff', '#c23b3b'], armar(lambda x, y: [aro(x + 32, y + 32, 32, 5, '#1c3557'), estrella(x + 32, y + 32, 25, 4, .28, '#c23b3b'), estrella(x + 32, y + 32, 15, 4, .35, '#1c3557', -45)], 64, 64, 'TROTAMAR', 'josefin-sans', 20, '#1c3557', peso=700, aire=.12))
marca('velorna', 'Velorna', 1958, 'Alta costura', 'Seda, silencio y una modista que no perdona un hilo suelto.', ['#2a1c2b', '#b98a94', '#f6eee8'], solo('Velorna', 'playfair-display', 40, '#2a1c2b', aire=.03))
marca('cardoviento', 'Cardoviento', 1962, 'Campo', 'Bombachas, ponchos y alpargatas para gente de viento en contra.', ['#5b3a21', '#c79b52', '#3d5136'], armar(lambda x, y: [petalos(x + 30, y + 30, 30, 11, 4.4, '#7a4f8c', -90), petalos(x + 30, y + 30, 20, 11, 3.4, '#c79b52', -74), disco(x + 30, y + 30, 7, '#5b3a21')], 60, 60, 'CARDOVIENTO', 'rye', 22, '#5b3a21'))
marca('quintaluz', 'Quintaluz', 1966, 'Camisas y lino', 'Todo se arruga con dignidad.', ['#8a9a5b', '#fff8e7', '#d9a441'], armar(lambda x, y: [estrella(x + 26, y + 26, 26, 12, .62, '#d9a441'), disco(x + 26, y + 26, 11, '#fff8e7')], 52, 52, 'quintaluz', 'poiret-one', 32, '#5f6d38', 'costado', 12, aire=.03))
marca('mirasolita', 'Mirasolita', 1969, 'Bohemio', 'Flecos, flores y pantalones que barren la vereda.', ['#d9772b', '#7a3f1d', '#f0c84b'], armar(lambda x, y: [petalos(x + 32, y + 32, 32, 14, 5.5, '#f0a92b'), disco(x + 32, y + 32, 12, '#7a3f1d')], 64, 64, 'Mirasolita', 'shrikhand', 32, '#d9572b'))
marca('nuvolet', 'Nuvolet', 1971, 'Lencería', 'Encaje liviano para usar abajo, arriba o solo.', ['#e7b9c0', '#5a2c3a', '#fbf3f0'], armar(lambda x, y: [{'d': circ(x + 16, y + 24, 14) + circ(x + 36, y + 17, 17) + circ(x + 56, y + 25, 13) + f'M{r(x + 14)} {r(y + 24)}H{r(x + 57)}V{r(y + 38)}H{r(x + 14)}Z', 'c': '#e7a3b0'}], 72, 38, 'Nuvolet', 'sacramento', 42, '#5a2c3a', sep=2))
marca('lunfarda', 'Lunfarda', 1974, 'Noche', 'Tajo, taco y tango. No abre antes de las once.', ['#8c1c2b', '#141014', '#e8d5b5'], armar(lambda x, y: [{'d': f'M{r(x + 40)} {r(y)}A28 28 0 1 0 {r(x + 40)} {r(y + 56)}A34 34 0 0 1 {r(x + 40)} {r(y)}Z', 'c': '#8c1c2b'}, estrella(x + 42, y + 27, 9, 5, .42, '#8c1c2b')], 52, 56, 'Lunfarda', 'abril-fatface', 38, '#8c1c2b', 'costado', 6))
marca('ruleman', 'Rulemán Rojo', 1977, 'Motos', 'Cuero, tachas y olor a taller.', ['#b3201f', '#17171a', '#d8d2c4'], armar(lambda x, y: [aro(x + 34, y + 34, 34, 6, '#b3201f'), aro(x + 34, y + 34, 15, 5, '#b3201f'), *[disco(x + 34 + 21.5 * math.cos(math.radians(i * 45)), y + 34 + 21.5 * math.sin(math.radians(i * 45)), 5.2, '#17171a') for i in range(8)]], 68, 68, 'RULEMÁN ROJO', 'bowlby-one', 20, '#17171a'))
marca('campeonil', 'Campeonil', 1978, 'Fútbol retro', 'Camisetas pesadas, números cosidos y un solo color por media.', ['#1f7a4d', '#ffffff', '#f2c230'], armar(lambda x, y: [{'d': f'M{r(x)} {r(y)}H{r(x + 56)}V{r(y + 34)}C{r(x + 56)} {r(y + 52)} {r(x + 38)} {r(y + 60)} {r(x + 28)} {r(y + 66)}C{r(x + 18)} {r(y + 60)} {r(x)} {r(y + 52)} {r(x)} {r(y + 34)}Z', 'c': '#1f7a4d'}, pol([(x + 6, y + 8), (x + 50, y + 8), (x + 50, y + 18), (x + 6, y + 18)], '#f2c230'), {'d': circ(x + 28, y + 38, 13), 'c': '#ffffff'}, estrella(x + 28, y + 38, 8, 5, .8, '#1f7a4d')], 56, 66, 'CAMPEONIL', 'alfa-slab-one', 18, '#1f7a4d'))
marca('brumalia', 'Brumalia', 1979, 'Abrigos', 'Tapados largos para ciudades con niebla.', ['#5c6673', '#23272e', '#cfd6dc'], armar(lambda x, y: [disco(x + 30, y + 24, 24, '#9aa7b5'), *[pol([(x + a, y + 22 + i * 9), (x + b, y + 22 + i * 9), (x + b, y + 27 + i * 9), (x + a, y + 27 + i * 9)], '#23272e') for i, (a, b) in enumerate(((10, 60), (0, 48), (14, 56)))]], 60, 48, 'BRUMALIA', 'cinzel', 24, '#23272e', aire=.06))
marca('dracmina', 'Dracmina', 1981, 'Gótico', 'Negro sobre negro, con encaje negro.', ['#111015', '#6b1f3a', '#8f8a99'], armar(lambda x, y: [{'d': f'M{r(x + 45)} {r(y + 34)}C{r(x + 40)} {r(y + 24)} {r(x + 34)} {r(y + 27)} {r(x + 30)} {r(y + 34)}C{r(x + 26)} {r(y + 24)} {r(x + 12)} {r(y + 24)} {r(x)} {r(y + 32)}C{r(x + 6)} {r(y + 14)} {r(x + 20)} {r(y + 6)} {r(x + 36)} {r(y + 8)}L{r(x + 39)} {r(y)}L{r(x + 45)} {r(y + 6)}L{r(x + 51)} {r(y)}L{r(x + 54)} {r(y + 8)}C{r(x + 70)} {r(y + 6)} {r(x + 84)} {r(y + 14)} {r(x + 90)} {r(y + 32)}C{r(x + 78)} {r(y + 24)} {r(x + 64)} {r(y + 24)} {r(x + 60)} {r(y + 34)}C{r(x + 56)} {r(y + 27)} {r(x + 50)} {r(y + 24)} {r(x + 45)} {r(y + 34)}Z', 'c': '#6b1f3a'}], 90, 34, 'Dracmina', 'pirata-one', 40, '#111015', sep=4))
marca('kirafu', 'Kirafú', 1983, 'Deportiva', 'Nailon crujiente, vincha y casete a todo volumen.', ['#e0457b', '#2f6fd0', '#f7d046'], armar(lambda x, y: [pol([(x, y + 40), (x + 22, y), (x + 44, y + 40)], '#e0457b'), pol([(x + 26, y + 40), (x + 48, y), (x + 70, y + 40)], '#f7d046'), pol([(x + 26, y + 40), (x + 35, y + 23.6), (x + 44, y + 40)], '#2f6fd0')], 70, 40, 'KIRAFÚ', 'racing-sans-one', 34, '#2f6fd0', sep=6))
marca('bitonga', 'Bitonga', 1986, 'Arcade', 'Ropa de ocho colores. Insertá una ficha para continuar.', ['#5533cc', '#3ce0a0', '#ff5ca8'], armar(lambda x, y: pixeles(x, y, 5, ['...aaaa...', '.aabbbbaa.', '.abbccbba.', 'abbcaacbba', 'abbcaacbba', 'abbcaacbba', 'abbcaacbba', '.abbccbba.', '.aabbbbaa.', '...aaaa...'], {'a': '#5533cc', 'b': '#3ce0a0', 'c': '#ff5ca8'}), 50, 50, 'BITONGA', 'press-start-2p', 16, '#5533cc'))
marca('zarpazul', 'Zarpazul', 1989, 'Surf', 'Neón, arena en los bolsillos y siesta obligatoria.', ['#1390c9', '#ff7a3d', '#f4f0dc'], armar(lambda x, y: [disco(x + 32, y + 20, 17, '#ff7a3d'), onda(x, y + 32, 64, 4, 6, 2, '#1390c9'), onda(x, y + 42, 64, 4, 6, 2, '#0d5f94')], 64, 49, 'zarpazul', 'pacifico', 36, '#1390c9', sep=2))
marca('chicharra', 'Chicharra Club', 1992, 'Juvenil', 'Jardineros, vinchas y stickers en la mochila.', ['#f2b632', '#3b8f6a', '#e8553d'], en_caja('CHICHARRA CLUB', 'bungee', 20, '#fff7e0', '#e8553d', 16, 13, 10, lambda W, H: [caja(4, 4, W - 8, H - 8, 7, '#3b8f6a')]))
marca('trumbao', 'Trumbao', 1994, 'Skate', 'Talle grande, rodilla raspada, cordones sin atar.', ['#1a1a1a', '#e5e04c', '#f4f4f0'], solo('TRUMBAO', 'caveat-brush', 44, '#1a1a1a', incl=.18))
marca('oxivolt', 'Oxivolt', 1997, 'Rave', 'Reflectivo, hebillas de más y suela imposible.', ['#b6ff2e', '#101418', '#7d4dff'], armar(lambda x, y: [pol([(x + 30, y), (x + 6, y + 30), (x + 22, y + 30), (x + 12, y + 56), (x + 42, y + 22), (x + 25, y + 22)], '#7d4dff')], 46, 56, 'OXIVOLT', 'orbitron', 28, '#101418', 'costado', 6, peso=700))
marca('tilinga', 'Tilinga', 1999, 'Pop dos mil', 'Tiro bajo, brillitos y una carterita donde no entra nada.', ['#ff6fb5', '#8fd3ff', '#ffffff'], armar(lambda x, y: [{'d': f'M{r(x + 28)} {r(y + 48)}C{r(x - 14)} {r(y + 20)} {r(x + 8)} {r(y - 12)} {r(x + 28)} {r(y + 12)}C{r(x + 48)} {r(y - 12)} {r(x + 70)} {r(y + 20)} {r(x + 28)} {r(y + 48)}Z', 'c': '#ff6fb5'}, estrella(x + 44, y + 9, 9, 4, .3, '#8fd3ff')], 56, 48, 'tilinga', 'righteous', 34, '#e0408f'))
marca('cumbrena', 'Cumbreña', 2001, 'Montaña', 'Se sube con frío y se baja con hambre.', ['#2f5d50', '#e07a3f', '#eef1ec'], armar(lambda x, y: [pol([(x, y + 44), (x + 30, y), (x + 44, y + 20), (x + 52, y + 10), (x + 76, y + 44)], '#2f5d50'), pol([(x + 30, y), (x + 40, y + 14.3), (x + 34, y + 18), (x + 29, y + 12), (x + 22, y + 17), (x + 20.5, y + 14)], '#eef1ec'), disco(x + 62, y + 7, 7, '#e07a3f')], 76, 44, 'CUMBREÑA', 'russo-one', 22, '#2f5d50'))
marca('grisalma', 'Grisalma', 2008, 'Minimalista', 'Una prenda, una costura, cero explicaciones.', ['#8b8b88', '#f3f2ef', '#1d1d1f'], armar(lambda x, y: [aro(x + 13, y + 13, 13, 2.6, '#1d1d1f'), disco(x + 13, y + 13, 3, '#1d1d1f')], 26, 26, 'grisalma', 'jost', 24, '#1d1d1f', 'costado', 10, aire=.08))
marca('nubekai', 'Nubekai', 2012, 'Urbano', 'Capas, bolsillos y capuchas para esperar el colectivo con estilo.', ['#20222b', '#ff4d3d', '#d7dbe6'], armar(lambda x, y: [pol([(x + 22, y), (x + 44, y + 22), (x + 22, y + 44), (x, y + 22)], '#20222b'), pol([(x + 22, y + 9), (x + 35, y + 22), (x + 22, y + 22)], '#ff4d3d'), pol([(x + 9, y + 22), (x + 22, y + 22), (x + 22, y + 35)], '#ff4d3d')], 44, 44, 'nubekai', 'dm-mono', 30, '#20222b', 'costado', 12, aire=-.04))
marca('yuyal', 'Yuyal', 2015, 'Sustentable', 'Teñido con yerba, cosido sin apuro.', ['#6f8f4e', '#f1ead9', '#3c4a2a'], armar(lambda x, y: [disco(x + 24, y + 24, 24, '#6f8f4e'), {'d': petalos(x + 24, y + 42, 38, 1, 10, '', -90)['d'], 'c': '#f1ead9'}, pol([(x + 23, y + 14), (x + 25, y + 14), (x + 25.4, y + 48), (x + 22.6, y + 48)], '#3c4a2a')], 48, 48, 'yuyal', 'fredoka', 36, '#3c4a2a', 'costado', 10, peso=700))
assert len(M) == 25 and len({m['id'] for m in M}) == 25
open(SALIDA, 'w').write('[\n' + ',\n'.join('  ' + json.dumps(m, ensure_ascii=False) for m in M) + '\n]\n')
