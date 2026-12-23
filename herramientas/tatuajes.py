#!/usr/bin/env python3
"""Pasa los dibujos de tatuaje a mapas de tinta. Uso: python3 herramientas/tatuajes.py <carpeta de trabajo> public/tatuajes
Opacidad: cuánta tinta hay. Rojo, verde y azul: qué parte es de las tintas 1, 2 y 3; lo que falta para completar es la línea.
Los de Openclipart se bajan si no están en <trabajo>/oc; los propios los dibuja tatuajes_propios.py."""
import sys, os, json, subprocess, urllib.request, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); T, OUT = sys.argv[1], sys.argv[2]; N = 768; M = 1400
C = json.load(open(f'{AQUI}/../contenido/tatuajes.json')); D = json.load(open(f'{AQUI}/tatuajes.json')); solo = sys.argv[3].split(',') if len(sys.argv) > 3 else None
for c in ('oc', 'propios', 'png'): os.makedirs(f'{T}/{c}', exist_ok=True)
os.makedirs(OUT, exist_ok=True)
def bajar(i):
    a = f'{T}/oc/{i}.svg'
    if not os.path.exists(a): open(a, 'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://openclipart.org/download/{i}', headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())
    return a
subprocess.run([sys.executable, f'{AQUI}/tatuajes_propios.py', f'{T}/propios'], check=True)
usa = sorted({p['de'] for k, r in D.items() for p in r['piezas'] if not solo or k in solo}); arch = [(d, bajar(d[3:]) if d.startswith('oc:') else f'{T}/propios/{d}.svg') for d in usa]
falta = [a for d, a in arch if not d.startswith('oc:') or not os.path.exists(f'{T}/png/{d[3:]}.png')]
if falta: subprocess.run(['node', f'{AQUI}/rasterizar.cjs', str(M), f'{T}/png', *falta], check=True)

def silueta(a):
    """Todo lo que queda dentro del contorno, aunque no tenga tinta."""
    q = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((a.shape[1] // 4, a.shape[0] // 4), Image.BOX).filter(ImageFilter.MaxFilter(5)); g = Image.new('L', (q.width + 4, q.height + 4), 0); g.paste(q, (2, 2)); g = g.point(lambda v: 255 if v > 40 else 0); ImageDraw.floodfill(g, (0, 0), 128); s = np.asarray(g) != 128
    return np.asarray(Image.fromarray((s[2:-2, 2:-2] * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).resize((a.shape[1], a.shape[0]), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))) / 255.
def tinta(p):
    """Cantidad de línea y de cada color, sobre fondo blanco."""
    im = Image.open(f"{T}/png/{p['de'].replace('oc:', '')}.png").convert('RGBA'); a = np.asarray(im).astype(float) / 255; rgb = a[..., :3] * a[..., 3:] + 1 - a[..., 3:]; mx, mn = rgb.max(2), rgb.min(2); lo, hi = p.get('niveles', [.06, .8]); w = np.zeros(rgb.shape[:2] + (4,))
    if 'matices' in p:
        cr = mx - mn; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; d = np.where(cr < 1e-6, 1, cr); h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; k = np.stack([np.abs((h - m + 180) % 360 - 180) for m in p['matices']]).argmin(0)
        c = np.clip(cr * p.get('fuerza', 1.15), 0, 1)
        for i, t in enumerate(p.get('van', range(1, len(p['matices']) + 1))): w[..., t] += c * (k == i)
        w[..., 0] = np.clip((1 - mx - lo * .5) / (hi - lo), 0, 1) * (1 - c * .25)
    else: w[..., p.get('va', 0)] = np.clip((1 - rgb @ [.3, .59, .11] - lo) / (hi - lo), 0, 1) ** p.get('gama', 1)
    if 'corte' in p: x0, y0, x1, y1 = p['corte']; h, a = w.shape[:2]; m = np.zeros((h, a)); m[int(y0 * h):int(y1 * h), int(x0 * a):int(x1 * a)] = 1; w *= m[..., None]
    return w
def nube(rng, h, w, celdas, oct=4):
    s = np.zeros((h, w)); q = 0
    for o in range(oct): c = celdas << o; s += np.asarray(Image.fromarray((rng.random((c, c)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)) / 255. * .5 ** o; q += .5 ** o
    return s / q
def lavado(r, sil, k):
    """Manchas de color por debajo de la línea: dentro de la silueta, o desbordando como una acuarela."""
    rng = np.random.default_rng(k); h, w = sil.shape; y, x = np.mgrid[0:h, 0:w] / max(h, w); o = np.zeros((h, w, 4)); borde = nube(rng, h, w, 5); grano = nube(rng, h, w, 9, 5)
    for t, cx, cy, R, f in r['manchas']:
        d = np.hypot(x - cx, y - cy) / R + (borde - .5) * (1.5 if r.get('libre') else .5); m = np.clip((1 - d) / (.10 if r.get('libre') else .7), 0, 1); orla = np.exp(-((1 - d) / .05) ** 2) * .35 if r.get('libre') else 0
        borde = nube(rng, h, w, 5); o[..., t] = np.maximum(o[..., t], np.clip(m * (.55 + .55 * grano) + orla * m, 0, 1) * f)
    if r.get('libre'):
        for _ in range(r.get('gotas', 40)): t = r['manchas'][rng.integers(len(r['manchas']))]; a = rng.random() * 6.283; q = t[3] * (1.0 + rng.random() * .75); R = .004 + .013 * rng.random() ** 3; o[..., t[0]] = np.maximum(o[..., t[0]], np.clip((R - np.hypot(x - t[1] - q * np.cos(a), y - t[2] - q * np.sin(a))) / .0015, 0, 1) * t[4] * .8)
    else: o *= sil[..., None]
    s = o.sum(2, keepdims=True); return o / np.maximum(1, s)
def encima(bajo, w, tapa=None):
    """La línea va arriba del color; `tapa` borra lo de abajo."""
    if tapa is not None: bajo = bajo * (1 - tapa[..., None])
    a = np.clip(w.sum(2, keepdims=True), 0, 1); return bajo * (1 - a) + w * (a / np.maximum(1e-6, w.sum(2, keepdims=True)))
def armar(k, r):
    L = np.zeros((M, M, 4))
    for i, p in enumerate(r['piezas']):
        w = tinta(p); e = p.get('en'); 
        if e is None and len(r['piezas']) == 1 and not r.get('lavado', {}).get('libre'): e = [.5, .5, 1, 0]
        cx, cy, tam, gi = e or [.5, .5, .7, 0]; s = silueta(w.sum(2)) if p.get('tapa') or ('lavado' in r and i == 0) else np.zeros(w.shape[:2]); q = np.dstack([w, s]); n = tam * M / max(w.shape[:2]); W, H = max(1, round(w.shape[1] * n)), max(1, round(w.shape[0] * n)); hoja = np.zeros((M, M, 5))
        for c in range(5):
            m = Image.fromarray((np.clip(q[..., c], 0, 1) * 255).astype('uint8')).resize((W, H), Image.LANCZOS).rotate(gi, Image.BICUBIC, expand=True); g = Image.new('L', (M, M), 0); g.paste(m, (round(cx * M - m.width / 2), round(cy * M - m.height / 2))); hoja[..., c] = np.asarray(g) / 255.
        if 'lavado' in r and i == 0: L = lavado(r['lavado'], hoja[..., 4], len(k) * 7 + ord(k[0]))
        L = encima(L, hoja[..., :4], hoja[..., 4] if p.get('tapa') else None)
    a = np.clip(L.sum(2), 0, 1); f = np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((N, N), Image.LANCZOS)) / 255.; pes = L[..., 1:] / np.maximum(a, 1e-3)[..., None]
    # El color se estira por fuera del borde: así la compresión no lo ensucia
    P = np.dstack([np.asarray(Image.fromarray((np.clip(pes[..., c] * a, 0, 1) * 255).astype('uint8')).resize((N, N), Image.BOX).filter(ImageFilter.GaussianBlur(.6))) / 255. for c in range(3)]); A = np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((N, N), Image.BOX).filter(ImageFilter.GaussianBlur(.6))) / 255.
    P = np.where(A[..., None] > .02, P / np.maximum(A, .02)[..., None], 0)
    return Image.fromarray((np.clip(np.dstack([P, f]), 0, 1) * 255).round().astype('uint8'), 'RGBA')
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
con = [f for f in C if not f.get('texto')]
def hacer(k): armar(k, D[k]).save(f'{OUT}/{k}.webp', quality=82, alpha_quality=80, method=6, exact=True)
from multiprocessing import Pool
with Pool(4) as p: p.map(hacer, [f['id'] for f in con if f['id'] in D and (not solo or f['id'] in solo)], chunksize=1)
# Lámina para el catálogo, con las tintas de fábrica
Z = 144; COL = 8; lam = Image.new('RGBA', (Z * COL, Z * -(-len(con) // COL)))
for i, f in enumerate(con):
    a = np.asarray(Image.open(f"{OUT}/{f['id']}.webp").convert('RGBA')).astype(float) / 255; ti = [rgb(h) for h in (f['tintas'] + [f['tintas'][0]] * 3)[:4]]; w = a[..., :3]; s = np.maximum(1, w.sum(2, keepdims=True)); w = w / s; c = ti[0] * (1 - w.sum(2, keepdims=True)) + sum(ti[j + 1] * w[..., j:j + 1] for j in range(3))
    al = a[..., 3]; ys, xs = np.nonzero(al > .1); b = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]; m = Image.fromarray((np.dstack([c, al]) * 255).astype('uint8'), 'RGBA').crop(b); m.thumbnail((Z - 10, Z - 10), Image.LANCZOS); lam.paste(m, (i % COL * Z + (Z - m.width) // 2, i // COL * Z + (Z - m.height) // 2))
lam.save(f'{OUT}/lamina.webp', quality=84, method=6); print(len(con), 'dibujos,', sum(os.path.getsize(f'{OUT}/{a}') for a in os.listdir(OUT)) // 1024, 'KB')
