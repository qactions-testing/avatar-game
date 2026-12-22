"""Texturas del calzado y los accesorios: qué triángulos llevan el segundo color (suela, cristal, visera, cinta) y, si sirve, el detalle fino de la foto original.
Uso: python3 zonas.py <public/f3> <paquetes_makehuman> [id,id]. Las zonas están en contenido/zonas.json como cajas del dibujo (x0, y0, x1, y1; y hacia abajo).
Mismo formato que texturas.py: R = detalle relativo (128 liso), G = segundo color, A = recorte. No se usa ningún dibujo ni texto de las fotos."""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
F3, MH = sys.argv[1:3]; SOLO = sys.argv[3].split(',') if len(sys.argv) > 3 else None; RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
I = json.load(open(f'{F3}/indice.json'))['piezas']; T = 512
for k, z in json.load(open(f'{RAIZ}/contenido/zonas.json')).items():
    if SOLO and k not in SOLO: continue
    c, b = I[k]['campos'], open(f'{F3}/{I[k]["archivo"]}', 'rb').read(); l = lambda n, t: np.frombuffer(b, t, c[n]['largo'], c[n]['desde'])
    uv = l('uv', 'f4').reshape(-1, 2); q = uv[l('tri', 'u2').reshape(-1, 3)]; m = q.mean(1); r = np.zeros(len(q), bool)
    for x0, y0, x1, y1 in z.get('zonas', []): r |= (m[:, 0] >= x0) & (m[:, 0] <= x1) & (m[:, 1] >= y0) & (m[:, 1] <= y1)
    # Los bordes se pintan de más hacia afuera, pero nunca sobre un triángulo de la otra zona
    def pintar(cuales, borde):
        g = Image.new('L', (T * 2, T * 2)); d = ImageDraw.Draw(g)
        for t in q[cuales]: p = [tuple(x * T * 2) for x in t]; d.polygon(p, 255); borde and d.line(p + p[:1], 255, borde)
        return g
    si, no = pintar(r, 9), pintar(~r, 0); G = np.where(np.asarray(no) > 0, 0, np.asarray(si)); G = np.maximum(G, np.asarray(pintar(r, 0)));
    # Lo vacío toma la zona vecina: a lo lejos la textura promedia y se vería el borde de cada cara
    nn = np.asarray(no) > 0
    for _ in range(6): G = np.where(nn, G, np.asarray(Image.fromarray(G.astype('uint8')).filter(ImageFilter.MaxFilter(9))))
    G = Image.fromarray(G.astype('uint8')).resize((T, T), Image.BOX)
    R = np.full((T, T), 128.)
    if 'detalle' in z:
        d, f, fuerza = z['detalle']; L = Image.open(glob.glob(f'{MH}/**/{d}/{f}', recursive=True)[0]).convert('L').resize((T, T), Image.LANCZOS); s = lambda x: np.asarray(L.filter(ImageFilter.GaussianBlur(x))).astype(float) + 6; R = np.clip(128 * (s(.7) / s(12)) ** fuerza, 70, 190)
    Image.fromarray(np.dstack([R, G, R, np.full((T, T), 255)]).astype('uint8'), 'RGBA').save(f'{F3}/{k}.webp', quality=86, exact=True); print(k, 'segundo color', round(float(r.mean()), 2))
