"""Marcas de piel que se ubican a mano (dibujo propio): marcas.py <salida>"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; rng = np.random.default_rng(5); N = 1024
def guardar(im, n, blur=2.0):
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(blur)).resize((256, 256), Image.LANCZOS)); z = a * 0; Image.fromarray(np.dstack([z, z, z, a]).astype('uint8'), 'RGBA').save(f'{OUT}/tatuaje_{n}.webp', quality=90, exact=True)
def trazo(d, xs, ys, w, v=255):
    for x, y, r in zip(xs, ys, w): d.ellipse((x - r, y - r, x + r, y + r), fill=v)
t = np.linspace(0, 1, 500); quiebre = np.interp(t, np.linspace(0, 1, 14), rng.normal(0, 9, 14))
im = Image.new('L', (N, N), 0); trazo(ImageDraw.Draw(im), 512 + 40 * np.sin(t * 2.6) + quiebre, 90 + t * 840, 5 + 17 * np.sin(np.pi * t) ** .6); guardar(im, 'cicatriz_fina', 4)
im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); trazo(d, 512 + 60 * np.sin(t * 3.0 + .4) + quiebre * 1.4, 120 + t * 780, 14 + 44 * np.sin(np.pi * t) ** .7 + np.interp(t, np.linspace(0, 1, 30), rng.normal(0, 7, 30)), 190)
trazo(d, 512 + 60 * np.sin(t * 3.0 + .4) + quiebre * 1.4 + 8, 140 + t * 740, 4 + 14 * np.sin(np.pi * t), 255); guardar(im, 'cicatriz_ancha', 7)
im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); x = 512 + 26 * np.sin(t * 3) + quiebre * .7; y = 100 + t * 820; trazo(d, x, y, 7 + 9 * np.sin(np.pi * t))
for q in np.linspace(.08, .92, 9):
    j = int(q * 499); l = 78 + rng.uniform(-14, 14); k = rng.uniform(-14, 14); d.line((x[j] - l, y[j] - k, x[j] + l, y[j] + k), fill=230, width=13); [d.ellipse((x[j] + s * l - 13, y[j] + s * k - 13, x[j] + s * l + 13, y[j] + s * k + 13), fill=255) for s in (-1, 1)]
guardar(im, 'cicatriz_puntos', 4)
an = np.linspace(0, 2 * np.pi, 200)
def mancha(r, rug, k): f = np.interp(an, np.linspace(0, 2 * np.pi, k + 1), np.append(q := rng.normal(1, rug, k), q[0])); f = np.convolve(np.r_[f, f, f], np.ones(15) / 15, 'same')[200:400]; return [(512 + r * a * np.cos(b), 512 + r * a * np.sin(b)) for a, b in zip(f, an)]
im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).polygon(mancha(250, .06, 9), fill=255); guardar(im, 'lunar', 22)
im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).polygon(mancha(360, .22, 13), fill=225); guardar(im, 'mancha', 14)
