"""Une las capturas de hoja_cuerpos.cjs en public/f3/cuerpos.webp: python3 herramientas/miniaturas.py <carpeta>"""
import glob, sys
from PIL import Image, ImageChops
L = [Image.open(f).convert('RGB') for f in sorted(glob.glob(sys.argv[1] + '/predefinidos_*.png'))]
assert len(L) == 30
B = [ImageChops.difference(i, Image.new('RGB', i.size, i.getpixel((2, 2)))).convert('L').point(lambda v: 255 * (v > 24)).getbbox() for i in L]
y0, y1 = min(b[1] for b in B) - 6, max(b[3] for b in B) + 6; a = (y1 - y0) // 2
w = Image.new('RGB', (1200, 720))
for k, (i, b) in enumerate(zip(L, B)):
    x = max(0, min(i.width - a, (b[0] + b[2] - a) // 2)); w.paste(i.crop((x, y0, x + a, y1)).resize((120, 240), 3), (k % 10 * 120, k // 10 * 240))
w.save('public/f3/cuerpos.webp', quality=82)
