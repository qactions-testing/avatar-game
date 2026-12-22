"""Texturas en gris de cada pieza. Uso: texturas.py <recursos_sistema> <paquetes_makehuman> <salida>
R = detalle relativo (128 = tono plano), G = zona del segundo color, A = recorte."""
import sys,glob,json,os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
SYS,MH,OUT=sys.argv[1:4]
def lum(im): return np.asarray(im.convert('RGB')).astype(float)@[.3,.59,.11]
def gris(L,c=1.0,ref=None):
    r=ref or np.median(L); return np.clip(128*(np.maximum(L,1)/max(r,1))**c,0,255)
def guardar(R,G,A,n,q=88): Image.fromarray(np.dstack([R,G,R,A]).astype('uint8'),'RGBA').save(f'{OUT}/{n}.webp',quality=q,exact=True)
p=Image.open(f'{SYS}/skins/young_african_female/young_darkskinned_female_diffuse.png').convert('RGB').resize((2048,2048),Image.LANCZOS)
p=p.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(2.5)); G=gris(lum(p))
# Segunda piel: el torso y las piernas quedan de tono plano, sin detalle anatómico
m=Image.new('L',(2048,2048),255); m.paste(0,(0,0,1260,1700)); m=np.asarray(m.filter(ImageFilter.GaussianBlur(12)))/255.
G=128*(1-m)+G*m
# El rapado que trae la foto se borra: el pelo del juego lo dibuja el motor. Se inunda desde el cráneo y se rellena con la piel de alrededor
def suavizar(x,r):
    for _ in 0,1:
        for e in 0,1: c=np.cumsum(np.pad(x.astype(float),[(r+1,r) if k==e else (0,0) for k in (0,1)],mode='edge'),axis=e); n=x.shape[e]; x=(np.take(c,range(2*r+1,2*r+1+n),e)-np.take(c,range(n),e))/(2*r+1)
    return x
chico=np.asarray(Image.fromarray(G.astype('uint8')).resize((512,512),Image.BOX)).astype(float); chico=suavizar(chico,2)<112; chico[:,:300]=False; chico[430:]=False
pelo=np.zeros((512,512),bool); pelo[180,350]=pelo[340,350]=True
while True:
    n=pelo.copy(); n[1:]|=pelo[:-1]; n[:-1]|=pelo[1:]; n[:,1:]|=pelo[:,:-1]; n[:,:-1]|=pelo[:,1:]; n&=chico
    if (n==pelo).all(): break
    pelo=n
w=np.asarray(Image.fromarray((pelo*255).astype('uint8')).resize((2048,2048),Image.BILINEAR).filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(9)))/255.; w=np.clip(w*1.25,0,1)
mano=suavizar((G>158).astype(float),3)>.05; w[1500:]*=~mano[1500:]; libre=((w<.02)&(G<150)&(G>112)).astype(float); relleno=(suavizar(G*libre,60)+128*.02)/(suavizar(libre,60)+.02); G=G*(1-w)+relleno*w
Image.fromarray(G.astype('uint8')).resize((1024,1024),Image.LANCZOS).save(f'{OUT}/piel.webp',quality=88)
def con_alfa(src,n,t,c=1.0):
    im=Image.open(src).convert('RGBA').resize((t,t),Image.LANCZOS); a=np.asarray(im)[...,3]; L=lum(im); g=gris(L,c,np.median(L[a>128])); guardar(g,g*0,a,n)
con_alfa(f'{SYS}/eyelashes/eyelashes02/eyelashes02.png','pestanas',512)
def abrir(n,f,t=1024): return Image.open(glob.glob(f'{MH}/**/{n}/{f}',recursive=True)[0]).convert('RGBA').resize((t,t),Image.LANCZOS)
for n,ruta,f,c in (('remera','joepal_crude_t-shirt_female','CrudeFemaleTshirtDiffuse.png',1),('jean','punkduck_female_tight_jeans','tightjeans.png',.8),('vestido','punkduck_black_cocktail_dress','*.png',.5),('corpino','punkduck_french_lingerie_bra','frenchbra.png',1),('faja','punkduck_shapewear','shapewear.png',.6),('zapatillas','punkduck_comfortable_sneakers','sneakers.png',.6)):
    im=abrir(ruta,f); a=np.asarray(im).astype(float); L=lum(im); op=a[...,3]>128; G=L*0; sat=a[...,:3].max(-1)-a[...,:3].min(-1)
    print(n,'mediana',np.median(L[op]).round(),'opaco',op.mean().round(2),'p5-95',np.percentile(L[op],[5,95]).round())
    if n=='zapatillas': G=np.clip((L-150)/40,0,1)*255; ref=np.median(L[op&(L<150)]); R=np.where(G>128,np.clip(128*L/235,0,255),gris(L,c,ref))
    elif n=='jean':
        G=np.clip((a[...,0]-a[...,2]-25)/40,0,1)*255; R=gris(L,c,np.median(L[op]))
        # El arco del bolsillo trasero se parece a un pespunte registrado: se tapa con denim del mismo bolsillo. El botón queda liso, sin letras
        for x0 in (662,806): R[112:166,x0:x0+94]=np.concatenate([R[160:180,x0:x0+94],R[160:180,x0:x0+94][::-1],R[160:174,x0:x0+94]]); G[112:166,x0:x0+94]=0
        yy,xx=np.mgrid[0:1024,0:1024]; r=np.hypot(xx-971,yy-275); R[r<41]=np.where(r[r<41]<16,215,np.where(r[r<41]<20,150,195))
    else: R=gris(L,c,np.median(L[op]))
    if n in ('vestido','remera'): R=np.where(L>100,R,128) if n=='remera' else L*0+128
    guardar(np.clip(R,0,235),G,np.asarray(im)[...,3],n)
# Moldes de la Fase 8. La tela y el estampado los dibuja el juego: de la textura solo quedan pliegues y costuras propias; G marca vivos, botones y cinto
def suave_(L,r): return np.asarray(Image.fromarray(np.clip(L,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
def moldes():
    for n,ruta,f in (('musculosa','punkduck_spaghetti_strap_tank_top','spaghetti_top.png'),('camisa','elvs_male_shirt_untucked_bd1','shirttietex1.png'),('sweater','mindfront_knitted_sweater_01','Knitted_Sweater_01.png'),('pollera','punkduck_retro_polka_dot_skirt','polkadotskirt.png'),('tapado','punkduck_winter_coat','coat.png')):
        im=abrir(ruta,f); a=np.asarray(im).astype(float); L=lum(im); op=a[...,3]>128; G=L*0; y,x=np.mgrid[0:1024,0:1024]/1024.
        if n=='musculosa': G=((x>.70)&(y>.32)&(y<.43))*255.; R=np.where(G>0,L,gris(suave_(L,2),1.4,np.median(L[op])))
        elif n=='camisa': G=((x>.72)&(y>.30)&(y<.52)|(x>.72)&(y>.85))*255.; R=L*0+128
        elif n=='sweater': R=gris(suave_(L,2.5),.8,np.median(L[(y<.45)&(np.abs(x-.5)<.1)&(y>.1)]))
        elif n=='pollera': R=np.full_like(L,128.); G=((x>.64)&(y>.1)&(y<.55)&(y<.48+.0*x)|(x<.06)&(y>.1)&(y<.5)|(x>.8)&(y>.2)&(y<.55))*255.; m=G>0; R[m]=np.clip(L[m]*.62,40,170)
        else:
            s0=np.where(op,a[...,0]-a[...,2],0); sat=suave_(np.clip(s0,0,60)*4,7)/np.maximum(suave_(op*255.,7)/255,.05)/4; G=np.clip((sat-5)/3,0,1)*255; b=op&(G<20); R=np.where(G>128,gris(suave_(L,2),.5,np.median(L[op&(G>200)])),gris(suave_(L,3),.6,np.median(L[b])))
        print(n,'segundo color',round(float((G>128)[op].mean()),3)); guardar(np.clip(R,0,235),G,np.full_like(L,255.),n)
moldes()
def moldes11():
    # Jean recto: se tapan el parche con dibujo y el pespunte en V de los bolsillos; los botones quedan lisos, sin letras
    im=abrir('punkduck_male_classic_jeans','male-classic-jeans.png',2048); a=np.asarray(im).astype(float); L=lum(im); ref=np.median(L[1200:1500,1400:1500]); y,x=np.mgrid[0:2048,0:2048]/2048.
    for x0 in (1418,1732): h=a[290:350,x0:x0+236]; a[354:454,x0:x0+236]=np.concatenate([h,h[::-1]])[:100]
    L=a[...,:3]@[.3,.59,.11]; G=np.clip((a[...,0]-a[...,2]-12)/30,0,1)*np.clip((L-ref*1.25)/20,0,1)*255; R=gris(L,.7,ref); m=x<.137
    parche=m&(y>.39)&(y<.505); metal=m&(y>=.505)&(y<.68); R[parche]=118; G[parche]=255; r1=np.hypot(x-.082,y-.539)*2048; r2=np.hypot(x-.084,y-.62)*2048
    for r in (r1,r2): k=metal&(r<84); R[k]=np.where(r[k]<34,190,np.where(r[k]<42,130,170))
    R[metal&(x<.036)]=170; G[metal]=255
    im=Image.fromarray(np.dstack([np.clip(R,0,235),G,R,G*0+255]).astype('uint8'),'RGBA').resize((1024,1024),Image.LANCZOS); im.save(f'{OUT}/recto.webp',quality=88,exact=True)
    # Chomba: cuello, tapeta y botones en el segundo color; las UV de la derecha del todo son el ruedo
    y,x=np.mgrid[0:1024,0:1024]/1024.; G=((x>.784)&(x<.888)|(x>.545)&(x<.57)&(y>.43)&(y<.5)|(x>.066)&(x<.166)&(y>.222)&(y<.252))*255.; guardar(G*0+128,G,G*0+255,'chomba')
    guardar(G*0+128,G*0,G*0+255,'buzo')
moldes11()
# Interior de la Fase 9: sin dibujos ni nombres de la textura original; la tela, el estampado y los elásticos los pone el juego
P_=np.full((64,64),128.)
for n in ('corpino_relleno','deportivo','reductor','strapless','triangulo','bombacha','slip','boxer'): guardar(P_,P_*0,P_*0+255,n)
if len(sys.argv)>4: sys.exit()
# Pelo: 4 mechones por columna, hebras al azar que se afinan hacia la punta
rng=np.random.default_rng(3); W,Hh=512,1024; R=np.zeros((Hh,W)); A=np.zeros((Hh,W)); y=np.arange(Hh)/Hh
for k in range(4):
    x0=k*128
    for i in range(150):
        u=rng.uniform(4,124); borde=min(u,128-u)/64; fin=np.clip(.55+.5*borde**.5+rng.uniform(-.25,.1),.3,1.0); w=rng.uniform(1.2,3.4); g=rng.normal(128,34)
        cx=x0+u+(64-u)*.35*y**2+np.sin(y*3+rng.uniform(0,6))*1.5
        for j in range(int(-4),5):
            xi=np.clip((cx+j).astype(int),x0+1,x0+126); on=(abs(j)<=w*(1-.6*(y/fin)**2)/1.0)&(y<fin); f=np.nonzero(on)[0]; R[f,xi[f]]=g*(1-.12*abs(j)/w); A[f,xi[f]]=255
R=np.where(A>0,R,110); guardar(np.clip(R,30,235),R*0,A,'pelo',90)
# Tatuaje propio: rama con flor de línea fina
T=Image.new('L',(1024,1024),0); d=ImageDraw.Draw(T); P=lambda *q:[tuple(v) for v in q]
def hoja(cx,cy,an,l,a):
    t=np.linspace(0,1,40); xs=t*l; h=np.sin(np.pi*t**.8)*a; c,s=np.cos(an),np.sin(an)
    for sg in (1,-1): d.line([(cx+x*c-sg*q*s,cy+x*s+sg*q*c) for x,q in zip(xs,h)],fill=255,width=9)
    d.line([(cx,cy),(cx+.88*l*c,cy+.88*l*s)],fill=255,width=5)
    for q in np.linspace(.2,.75,5):
        for sg in (1,-1):
            hh=np.sin(np.pi*q**.8)*a*.7; d.line([(cx+q*l*c,cy+q*l*s),(cx+(q+.1)*l*c-sg*hh*s,cy+(q+.1)*l*s+sg*hh*c)],fill=255,width=3)
t=np.linspace(0,1,80); tx=512+130*np.sin(t*4.2-1.2); ty=960-t*600; d.line(list(zip(tx,ty)),fill=255,width=10)
for i,(q,sg) in enumerate(((.08,1),(.2,-1),(.34,1),(.48,-1),(.62,1))): j=int(q*79); hoja(tx[j],ty[j],-np.pi/2+sg*1.0,190-12*i,38)
fx,fy=tx[-1],ty[-1]-60
for capa,(n,l,a) in enumerate(((8,215,62),(7,140,44))):
    for i in range(n):
        an=2*np.pi*i/n+capa*.4; c,s=np.cos(an),np.sin(an); u=np.linspace(0,1,40); h=np.sin(np.pi*u**1.5)*a
        pol=[(fx+(24+x*l)*c-q*s,fy+(24+x*l)*s+q*c) for x,q in zip(u,h)]+[(fx+(24+x*l)*c+q*s,fy+(24+x*l)*s-q*c) for x,q in zip(u[::-1],h[::-1])]
        d.polygon(pol,fill=0); d.line(pol+[pol[0]],fill=255,width=8)
        d.line([(fx+34*c,fy+34*s),(fx+(24+.6*l)*c,fy+(24+.6*l)*s)],fill=255,width=4)
d.ellipse([fx-34,fy-34,fx+34,fy+34],fill=0,outline=255,width=8)
for i in range(9): q=2*np.pi*i/9; d.ellipse([fx+18*np.cos(q)-5,fy+18*np.sin(q)-5,fx+18*np.cos(q)+5,fy+18*np.sin(q)+5],fill=255)
A=np.asarray(T.resize((512,512),Image.LANCZOS)); guardar(A*0,A*0,A,'tatuaje_flor',90)
