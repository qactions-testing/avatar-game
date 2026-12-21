import os,sys,json,re,collections,statistics as st
from PIL import Image
R,J,O=sys.argv[1:4]; D={o['nombre']:o for o in json.load(open(J))}; out=[]; mis=[]
norm=lambda s:'CC0' if re.search(r'cc.?0',s,re.I) else 'CC-BY' if re.search(r'cc.?by|attribution',s,re.I) else s
def one(p):
    r=os.path.dirname(p); t=open(p,encoding='utf8',errors='replace').read(); head=t[:3000]
    lic=re.search(r'^#?\s*license[:\s]+(.+)$',head,re.I|re.M); aut=re.search(r'^#?\s*author[:\s]+(.+)$',head,re.I|re.M)
    ob=re.search(r'^obj_file\s+(.+)$',t,re.M); v=f=0
    op=os.path.join(r,ob.group(1).strip()) if ob else ''
    if os.path.exists(op):
        for l in open(op,errors='replace'):
            if l.startswith('v '):v+=1
            elif l.startswith('f '):f+=len(l.split())-3
    tx=[]
    for x in os.listdir(r):
        if x.lower().endswith(('.png','.jpg','.jpeg')):
            try: tx.append(max(Image.open(os.path.join(r,x)).size))
            except Exception: pass
    n=os.path.basename(r)
    return dict(nombre=n,pack=p[len(R)+1:].split('/')[0],lic_arch=norm(lic.group(1)) if lic else '',autor_arch=aut.group(1).strip() if aut else '',verts=v,tris=f,tex=max(tx,default=0),ruta=p)
for d,_,fs in os.walk(R):
    for f in fs:
        if f.endswith('.mhclo'): out.append(one(os.path.join(d,f)))
sin=[]
for o in out:
    c=D.get(o['nombre']) or D.get(os.path.basename(o['ruta'])[:-6])
    if not c: sin.append(o['nombre']); continue
    o.update(tabla=c['licencia'],autor=c['autor'],url=c['url'],cat=c['pack'])
    if o['lic_arch'] and o['lic_arch']!=norm(c['licencia']): mis.append((o['nombre'],o['lic_arch'],c['licencia'],c['pack']))
json.dump(out,open(O,'w'),ensure_ascii=False,indent=0)
print('piezas',len(out),'sin tabla',len(sin),sin[:10]); print('sin licencia en archivo',sum(not o['lic_arch'] for o in out)); print('discrepancias',len(mis)); [print(' ',m) for m in mis[:40]]
g=collections.defaultdict(list)
for o in out: g[re.sub(r'\d+_.*','',o['pack'])].append(o)
for k,v in g.items(): print(k,len(v),'tris mediana',int(st.median(x['tris'] for x in v)),'max',max(x['tris'] for x in v),'| >20k:',sum(x['tris']>20000 for x in v),'| tex mediana',int(st.median(x['tex'] for x in v)),'| tex>=2048:',sum(x['tex']>=2048 for x in v))
