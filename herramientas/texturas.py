"""Texturas en gris de cada pieza. Uso: texturas.py <recursos_sistema> <paquetes_makehuman> <salida>
R = detalle relativo (128 = tono plano), G = zona del segundo color, A = recorte."""
import sys,glob,json,os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
SYS,MH,OUT=sys.argv[1:]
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
    elif n=='jean': G=np.clip((a[...,0]-a[...,2]-25)/40,0,1)*255; R=gris(L,c,np.median(L[op]))
    else: R=gris(L,c,np.median(L[op]))
    if n in ('vestido','remera'): R=np.where(L>100,R,128) if n=='remera' else L*0+128
    guardar(np.clip(R,0,235),G,np.asarray(im)[...,3],n)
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
