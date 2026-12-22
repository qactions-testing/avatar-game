#!/usr/bin/env bash
# Arma los fondos en cuatro procesos. BLENDER: el ejecutable. Primer argumento: carpeta de salida. Segundo: ids separados por coma (opcional).
set -euo pipefail
cd "$(dirname "$0")/.."; sal=${1:-public/fondos}; ids=${2:-$(python3 -c "import json;print(','.join(f['id'] for f in json.load(open('contenido/fondos.json'))))")}
mkdir -p "$sal"; echo "$ids" | tr ',' '\n' | awk '{l[NR%4]=l[NR%4] (l[NR%4]?",":"") $0} END{for(i in l)print l[i]}' | xargs -P 4 -I{} "$BLENDER" -b --factory-startup --python-exit-code 1 --python blender/fase14/fondos.py -- "$sal" {} 2>&1 | grep -E "^FONDO|Error|File \"|^    " || true
