#!/usr/bin/env bash
# Regenera public/f3. Necesita: BLENDER (ejecutable con MPFB), MH_SISTEMA (recursos de MakeHuman) y MH_PAQUETES (paquetes de la comunidad).
set -euo pipefail
cd "$(dirname "$0")/.."
: "${BLENDER:?falta BLENDER}" "${MH_SISTEMA:?falta MH_SISTEMA}" "${MH_PAQUETES:?falta MH_PAQUETES}"
mkdir -p public/f3
python3 herramientas/texturas.py "$MH_SISTEMA" "$MH_PAQUETES" public/f3 & t=$!
"$BLENDER" -b --python-exit-code 1 --python blender/fase3/exportar.py -- "$MH_SISTEMA" "$MH_PAQUETES" public/f3
node --experimental-transform-types --no-warnings herramientas/reducir.ts public/f3 buzo:arriba,chomba:arriba:0.955
wait $t; python3 herramientas/marcas.py public/f3
# Calzado y accesorios: los propios toman medidas de piezas ya convertidas, así que van después
python3 blender/fase12/calzado.py public/f3
python3 blender/fase12/accesorios.py public/f3
node --experimental-transform-types --no-warnings herramientas/aligerar.ts public/f3 borcego:8500,trilby:6000,aviador:6500,oxford:4500,redondos:4500,metalicos:2600,botita:7000,stiletto:5500,sandalia:5000
python3 herramientas/zonas.py public/f3 "$MH_PAQUETES"
# Tatuajes (baja de Openclipart lo que falte en la carpeta de trabajo) y lechos de uña
python3 herramientas/tatuajes.py "${TATUAJES_TRABAJO:-$(mktemp -d)}" public/tatuajes
node --experimental-transform-types --no-warnings herramientas/lecho_unas.ts
# Fondos: la lista que lee el juego y las 35 escenas con su luz ya calculada
python3 herramientas/fondos_json.py
herramientas/fondos.sh public/fondos
# Las miniaturas salen del juego andando: npm run build && npm run preview, y después node herramientas/laminas_escena.cjs
# Ícono para instalar el juego
T=$(mktemp -d); for l in 180 192 512; do node herramientas/rasterizar.cjs $l "$T" recursos/icono.svg; mv "$T/icono.png" public/icono/i$l.png; done; rmdir "$T"
