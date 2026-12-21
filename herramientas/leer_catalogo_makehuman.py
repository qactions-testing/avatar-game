import re,os,json,html,collections,sys
P=sys.argv[1]; out=[]
for f in sorted(os.listdir(P)):
    if not f.endswith('.html') or f=='idx.html': continue
    t=open(os.path.join(P,f),encoding='utf8').read(); pk=f[:-5]
    for row in re.split(r'<tr[^>]*>',t)[1:]:
        c=re.findall(r'<td[^>]*>(.*?)</td>',row,re.S)
        if len(c)<5: continue
        cl=lambda s:html.unescape(re.sub('<[^>]+>','',s)).strip()
        im=re.search(r'src="?([^" >]+)',row); lk=re.search(r'href="?(http[^" >]+)',row)
        out.append(dict(pack=pk,tipo=cl(c[0]),nombre=cl(c[2]),autor=cl(c[3]),licencia=cl(c[-1]),img=im and im.group(1),url=lk and lk.group(1)))
json.dump(out,open(sys.argv[2],'w'),indent=0,ensure_ascii=False)
k=collections.defaultdict(collections.Counter)
for o in out:k[o['pack']][o['licencia']]+=1
print(len(out)); [print(a,dict(b)) for a,b in k.items()]
print(out[0])
