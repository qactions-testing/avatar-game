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
# Lo que se acredita dentro del juego sale de la misma tabla: así no se desfasan
import re
# Las fichas sueltas de la comunidad ya no abren: se enlaza la página del paquete, que nombra pieza, autor y licencia
M=json.load(open(R+'/recursos/makehuman_paquetes.json')); f=[]
PAQ='https://static.makehumancommunity.org/assets/assetpacks/'
t=re.sub(r'\[(`?)([^\]`]+)\1\]\(http://www\.makehumancommunity\.org/node/\d+\)',lambda m: f'[{m[1]}{m[2]}{m[1]}]({PAQ}{M[m[2]]}.html)' if m[2] in M else m[0],o.replace('{{SKETCHFAB}}',s).replace('{{DETALLE}}',d))
open(R+'/ASSETS.md','w').write(t)
for l in open(R+'/recursos/ASSETS_intro.md').read().split('## En uso')[1].split('\n## ')[0].splitlines():
    c=[x.strip() for x in l.strip('|').split(' | ')]
    if len(c)<4 or c[1].startswith('Propi') or c[0] in ('Recurso','---') or set(c[0])<=set('-|'): continue
    u=re.search(r'\]\((http[^)]+)\)',c[0]) or re.search(r'\]\((http[^)]+)\)',c[1]); q=re.search(r'\((?!http)([^()]+)\)\s*$',c[0]); que=q.group(1) if q else re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',c[0])
    n=re.match(r'\[?`([^`]+)`',c[0]); p=n and M.get(n.group(1)); e=f'{PAQ}{p}.html' if p else u.group(1) if u else ''
    f.append(dict(que=que,autor=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',c[1]),licencia=c[2],**({'enlace':e} if e else {})))
open(R+'/contenido/creditos.json','w').write('[\n'+',\n'.join('  '+json.dumps(x,ensure_ascii=False) for x in f)+'\n]\n')
