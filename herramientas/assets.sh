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
