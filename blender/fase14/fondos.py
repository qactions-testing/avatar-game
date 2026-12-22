"""blender -b --python blender/fase14/fondos.py -- <salida> [id,id…]   Arma las escenas y calcula su luz."""
import sys, os, json, time, zlib, importlib
A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, A)
from taller import Escena
sal, solo = sys.argv[sys.argv.index('--') + 1], (sys.argv[sys.argv.index('--') + 2:] or [''])[0]; os.makedirs(sal, exist_ok=True); T = {}
for m in ('escenas_a', 'escenas_b', 'escenas_c', 'escenas_d'):
    if os.path.exists(f'{A}/{m}.py'): T.update(importlib.import_module(m).TODAS)
F = json.load(open(f'{A}/../../contenido/fondos.json', encoding='utf8'))
for f in F:
    if f['id'] not in T or (solo and f['id'] not in solo.split(',')): continue
    t = time.time(); s = Escena(zlib.crc32(f['id'].encode())); T[f['id']](s); n, k = s.hornear(f['escena'], f"{sal}/{f['id']}.bin"); print(f"FONDO {f['id']}: {n} vértices, {k} caras, {os.path.getsize(f'{sal}/' + f['id'] + '.bin') // 1024} KB, {time.time() - t:.1f} s", flush=True)
