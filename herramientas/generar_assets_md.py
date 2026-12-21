"""Regenera ASSETS.md desde recursos/*.json. Uso: python3 herramientas/generar_assets_md.py"""
import json,os,collections
R=os.path.join(os.path.dirname(__file__),'..'); mh=json.load(open(R+'/recursos/makehuman.json')); sk=json.load(open(R+'/recursos/sketchfab_candidatos.json'))
N=dict(dress='Vestidos',shirts='Partes de arriba',pants='Pantalones y shorts',skirts='Polleras',suits='Trajes y enteritos',underwear='Interior, mallas y medias',shoes='Calzado',hair='Pelo',hats='Sombreros y gorras',glasses='Lentes',gloves='Guantes',equipment='Bolsos y objetos')
c=collections.defaultdict(collections.Counter)
for o in mh: c[o['categoria']][o['estado']]+=1; c['T'][o['estado']]+=1
o=open(R+'/recursos/ASSETS_intro.md').read()
t='| Categoría | Aptas | Licencia en duda | Posible marca | Descartadas |\n|---|---|---|---|---|\n'
for k in list(N)+['T']: x=c[k]; t+=f"| {N.get(k,'**Total**')} | {x['apta']} | {x['licencia_en_duda']} | {x['revisar_marca']} | {x['descartada']} |\n"
o=o.replace('{{RESUMEN}}',t)
a='| Pieza | Autor | Licencia | Triángulos | Nota |\n|---|---|---|---|---|\n'; d=''
for k,v in N.items():
    d+=f'\n### {v}\n\n'+a
    for x in mh:
        if x['categoria']==k and x['estado']=='apta': d+=f"| [{x['nombre']}]({x['enlace']}) | {x['autor']} | {x['licencia']} | {x['triangulos']} | {'; '.join(filter(None,['reducir' if x['reducir'] else '',x['motivo']]))} |\n"
s='| Busca cubrir | Modelo | Autor | Licencia | Triángulos |\n|---|---|---|---|---|\n'+''.join(f"| {x['busqueda']} | [{x['nombre'].replace('|','/')}]({x['enlace']}) | {x['autor']} | {x['licencia']} | {x['triangulos']} |\n" for x in sk)
open(R+'/ASSETS.md','w').write(o.replace('{{SKETCHFAB}}',s).replace('{{DETALLE}}',d))
