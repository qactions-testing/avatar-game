import gzip,sys,os,struct,collections
T=sys.argv[1]; per=collections.Counter(); n=collections.Counter(); blob=bytearray(); skipped=collections.Counter(); mx=0
for r,_,fs in os.walk(T):
  for f in sorted(fs):
    if '.target' not in f: continue
    c=os.path.relpath(r,T).split('/')[0]
    if c=='genitals' : skipped['genitales']+=1; continue
    if any(k in f for k in('child','baby')): skipped['infantiles']+=1; continue
    p=os.path.join(r,f); o=gzip.open(p,'rt') if f.endswith('gz') else open(p)
    v=[l.split() for l in o if l.strip() and l[0]!='#']
    v=[(int(a),float(b),float(d),float(e)) for a,b,d,e in v]
    m=max((max(map(abs,x[1:])) for x in v),default=0) or 1; mx=max(mx,m)
    last=0; 
    for i,*_ in v: blob+=struct.pack('<H',i-last); last=i
    for ax in(1,2,3):
      for x in v: blob+=struct.pack('<h',round(x[ax]/m*32767))
    per[c]+=len(v); n[c]+=1
print('omitidos',dict(skipped)); print('targets',sum(n.values()),'deltas',sum(per.values()))
for c in per: print(c,n[c],per[c])
print('crudo MB',len(blob)/1e6,'gzip MB',len(gzip.compress(bytes(blob)))/1e6)
print('denso float32 MB (13380 verts)',sum(n.values())*13380*12/1e6)
